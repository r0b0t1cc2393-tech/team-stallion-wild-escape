#!/usr/bin/env node
/* Wild Escape daily actual-data update.
   Fetches only public no-key APIs (GBIF, Open-Meteo, NASA POWER) plus an
   optional Groq briefing when GROQ_API_KEY is set in the environment.
   Partial failures keep the last actual values from data/daily/latest.json
   (marked stale with their original fetched_at) — nothing is invented.
   Run: npm run update:daily   (or: node scripts/update-daily-data.mjs) */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'data', 'daily', 'latest.json');
const TIMEOUT_MS = 15000;
const nowIso = () => new Date().toISOString();
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function fetchJson(url, options = {}, timeoutMs = TIMEOUT_MS) {
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        ...options,
        signal: ctrl.signal,
        headers: { 'User-Agent': 'WildEscape/3.0 (Team Stallion hackathon; daily data update)', ...(options.headers || {}) }
      });
      const text = await res.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch { /* non-JSON body */ }
      if (!res.ok) {
        const e = new Error('HTTP ' + res.status);
        e.status = res.status;
        throw e;
      }
      if (data == null) throw new Error('empty or non-JSON response');
      return data;
    } catch (e) {
      lastErr = e;
      const retryable = e.name === 'AbortError' || e instanceof TypeError ||
        e.status === 429 || (e.status >= 500 && e.status < 600);
      if (!retryable || attempt === 1) break;
      await sleep(1200);
    } finally { clearTimeout(timer); }
  }
  throw lastErr;
}
const errText = e => (e && e.name === 'AbortError' ? 'timeout after ' + TIMEOUT_MS + 'ms'
  : String((e && e.message) || e).slice(0, 160));

/* Simple CSV reads: only the leading comma-free columns are needed
   (species/scientific_name and habitat/region/lat/lon have no commas). */
function readSpecies() {
  const lines = readFileSync(join(ROOT, 'data', 'species_profiles.csv'), 'utf8').trim().split(/\r?\n/).slice(1);
  return lines.filter(Boolean).map(line => {
    const [species, scientificName] = line.split(',').map(s => s.trim());
    return { species, scientificName };
  }).filter(s => s.species && s.scientificName);
}
function readHabitats() {
  const lines = readFileSync(join(ROOT, 'data', 'nepal_habitats.csv'), 'utf8').trim().split(/\r?\n/).slice(1);
  return lines.filter(Boolean).map(line => {
    const [habitat, region, lat, lon] = line.split(',').map(s => s.trim());
    return { habitat, region, lat: Number(lat), lon: Number(lon) };
  }).filter(h => h.habitat && Number.isFinite(h.lat) && Number.isFinite(h.lon));
}
function readPrevious() {
  try {
    if (!existsSync(OUT)) return null;
    const d = JSON.parse(readFileSync(OUT, 'utf8'));
    return d && typeof d === 'object' ? d : null;
  } catch { return null; }
}

/* ---------------- GBIF occurrence counts (Nepal, per species) ---------------- */
async function fetchGbif(speciesList, prevByScientific, fetchedAt) {
  const results = await Promise.allSettled(speciesList.map(async s => {
    /* Query at species (binomial) level so counts match the bundled GBIF
       summary: the tiger profile name is the subspecies Panthera tigris
       tigris, whose GBIF count excludes species-level tiger records. */
    const queryName = s.scientificName.split(/\s+/).slice(0, 2).join(' ');
    const url = 'https://api.gbif.org/v1/occurrence/search?country=NP&scientificName=' +
      encodeURIComponent(queryName) + '&limit=0';
    const d = await fetchJson(url);
    if (!Number.isInteger(d.count) || d.count < 0) throw new Error('GBIF response missing count');
    return {
      species: s.species, scientific_name: s.scientificName, gbif_query_name: queryName,
      occurrence_count: d.count, source_url: url, fetched_at: fetchedAt, stale: false
    };
  }));
  let ok = 0;
  const species = results.map((r, i) => {
    if (r.status === 'fulfilled') { ok++; return r.value; }
    const prev = prevByScientific.get(speciesList[i].scientificName);
    if (prev && Number.isInteger(prev.occurrence_count)) return { ...prev, stale: true };
    return {
      species: speciesList[i].species, scientific_name: speciesList[i].scientificName,
      occurrence_count: null, source_url: null, fetched_at: null, stale: true,
      error: errText(r.reason)
    };
  });
  const known = species.filter(s => Number.isInteger(s.occurrence_count));
  return {
    ok, total: speciesList.length,
    block: {
      country: 'NP',
      note: 'GBIF occurrence records in Nepal (observer records, not population size)',
      total_records: known.length ? known.reduce((a, s) => a + s.occurrence_count, 0) : null,
      species
    }
  };
}

/* ---------------- Open-Meteo current + 3-day forecast (13 habitats) ---------------- */
const OM_PARAMS = 'current=temperature_2m,relative_humidity_2m,precipitation,weather_code' +
  '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max' +
  '&forecast_days=3&timezone=Asia%2FKathmandu';
function omEntry(h, d, url, fetchedAt) {
  const cur = d && d.current, daily = d && d.daily;
  if (!cur || num(cur.temperature_2m) == null || !daily || !Array.isArray(daily.time)) {
    throw new Error('Open-Meteo response missing current/daily data');
  }
  return {
    habitat: h.habitat, region: h.region, lat: h.lat, lon: h.lon,
    current: {
      time: cur.time || null,
      temperature_c: num(cur.temperature_2m),
      relative_humidity_pct: num(cur.relative_humidity_2m),
      precipitation_mm: num(cur.precipitation),
      weather_code: Number.isInteger(cur.weather_code) ? cur.weather_code : null
    },
    forecast: daily.time.map((date, i) => ({
      date,
      temp_max_c: num(daily.temperature_2m_max && daily.temperature_2m_max[i]),
      temp_min_c: num(daily.temperature_2m_min && daily.temperature_2m_min[i]),
      precipitation_mm: num(daily.precipitation_sum && daily.precipitation_sum[i]),
      precipitation_probability_max_pct: num(daily.precipitation_probability_max && daily.precipitation_probability_max[i])
    })),
    source_url: url, fetched_at: fetchedAt, stale: false
  };
}
async function fetchClimate(habitats, prevByHabitat, fetchedAt) {
  const fresh = new Map();
  const multiUrl = 'https://api.open-meteo.com/v1/forecast?latitude=' +
    habitats.map(h => h.lat).join(',') + '&longitude=' + habitats.map(h => h.lon).join(',') + '&' + OM_PARAMS;
  try {
    const d = await fetchJson(multiUrl);
    const arr = Array.isArray(d) ? d : [d];
    habitats.forEach((h, i) => {
      try { fresh.set(h.habitat, omEntry(h, arr[i], multiUrl, fetchedAt)); } catch { /* per-habitat fallback below */ }
    });
  } catch { /* fall through to per-habitat requests */ }
  const missing = habitats.filter(h => !fresh.has(h.habitat));
  if (missing.length) {
    const settled = await Promise.allSettled(missing.map(async h => {
      const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + h.lat + '&longitude=' + h.lon + '&' + OM_PARAMS;
      return omEntry(h, await fetchJson(url), url, fetchedAt);
    }));
    settled.forEach((r, i) => { if (r.status === 'fulfilled') fresh.set(missing[i].habitat, r.value); });
  }
  const list = habitats.map(h => {
    if (fresh.has(h.habitat)) return fresh.get(h.habitat);
    const prev = prevByHabitat.get(h.habitat);
    if (prev && prev.current) return { ...prev, stale: true };
    return {
      habitat: h.habitat, region: h.region, lat: h.lat, lon: h.lon,
      current: null, forecast: [], source_url: null, fetched_at: null, stale: true,
      error: 'Open-Meteo fetch failed and no previous value exists'
    };
  });
  return {
    ok: fresh.size, total: habitats.length,
    block: { timezone: 'Asia/Kathmandu', note: 'Open-Meteo current conditions + 3-day forecast at each habitat profile point', habitats: list }
  };
}

/* ---------------- NASA POWER recent daily (Nepal centre point) ---------------- */
async function fetchNasaPower(prev, fetchedAt) {
  const day = offset => {
    const d = new Date(Date.now() - offset * 86400000);
    return d.toISOString().slice(0, 10).replace(/-/g, '');
  };
  /* POWER daily data lags a few days; ask for a window ending 3 days ago. */
  const url = 'https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M,PRECTOTCORR' +
    '&community=AG&longitude=84.09&latitude=28.39&start=' + day(10) + '&end=' + day(3) + '&format=JSON';
  try {
    const d = await fetchJson(url, {}, 30000);
    const params = d && d.properties && d.properties.parameter;
    const t2m = (params && params.T2M) || {};
    const precip = (params && params.PRECTOTCORR) || {};
    const dates = Object.keys(t2m).filter(k => num(t2m[k]) != null && t2m[k] > -900).sort();
    if (!dates.length) throw new Error('NASA POWER returned no valid T2M values');
    const latest = dates[dates.length - 1];
    const elev = d && d.geometry && Array.isArray(d.geometry.coordinates) ? num(d.geometry.coordinates[2]) : null;
    return {
      ok: true,
      block: {
        /* POWER grid cell for this point sits at ~3,516 m, so its
           temperature is a high-elevation value, not a Nepal average. */
        point: { label: 'Nepal centre grid cell', lat: 28.39, lon: 84.09, grid_elevation_m: elev },
        latest_date: latest.replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3'),
        temperature_c: num(t2m[latest]),
        precipitation_mm_day: num(precip[latest]) != null && precip[latest] > -900 ? num(precip[latest]) : null,
        source_url: url, fetched_at: fetchedAt, stale: false
      }
    };
  } catch (e) {
    return { ok: false, error: errText(e), block: prev && prev.temperature_c != null ? { ...prev, stale: true } : null };
  }
}

/* ---------------- deterministic summary (values only, no AI) ---------------- */
function buildSummary(gbif, climate, nasa) {
  const parts = [];
  const known = gbif.species.filter(s => Number.isInteger(s.occurrence_count));
  if (known.length) {
    parts.push('GBIF Nepal occurrence records: ' +
      known.map(s => s.species + ' ' + s.occurrence_count.toLocaleString('en-US')).join(', ') +
      ' (total ' + gbif.total_records.toLocaleString('en-US') + '; records, not population).');
  }
  const withTemp = climate.habitats.filter(h => h.current && h.current.temperature_c != null);
  if (withTemp.length) {
    const sorted = [...withTemp].sort((a, b) => b.current.temperature_c - a.current.temperature_c);
    const warm = sorted[0], cold = sorted[sorted.length - 1];
    parts.push('Open-Meteo current temperature across ' + withTemp.length + ' habitats: warmest ' +
      warm.habitat + ' ' + warm.current.temperature_c + '°C, coldest ' + cold.habitat + ' ' +
      cold.current.temperature_c + '°C.');
    const wet = climate.habitats
      .map(h => ({ h, mm: h.forecast && h.forecast[0] ? h.forecast[0].precipitation_mm : null }))
      .filter(x => x.mm != null).sort((a, b) => b.mm - a.mm)[0];
    if (wet && wet.mm > 0) parts.push('Highest forecast precipitation today: ' + wet.h.habitat + ' ' + wet.mm + ' mm.');
    else if (wet) parts.push('Forecast precipitation today is 0 mm at all ' + withTemp.length + ' habitat points.');
  }
  if (nasa && nasa.temperature_c != null) {
    parts.push('NASA POWER Nepal centre grid cell' +
      (nasa.point && nasa.point.grid_elevation_m != null ? ' (' + Math.round(nasa.point.grid_elevation_m) + ' m)' : '') +
      ' ' + nasa.latest_date + ': ' + nasa.temperature_c + '°C' +
      (nasa.precipitation_mm_day != null ? ', precipitation ' + nasa.precipitation_mm_day + ' mm/day' : '') + '.');
  }
  const staleCount = gbif.species.filter(s => s.stale).length + climate.habitats.filter(h => h.stale).length +
    (nasa && nasa.stale ? 1 : 0);
  if (staleCount) parts.push(staleCount + ' value(s) are last-known from a previous run (marked stale).');
  return parts.length ? parts.join(' ') : null;
}

/* ---------------- optional Groq briefing (fetched values only) ---------------- */
async function fetchBriefing(payload) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return { status: 'not-configured', briefing: null };
  const model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
  try {
    const d = await fetchJson('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({
        model, max_completion_tokens: 400,
        messages: [
          { role: 'system', content: 'You write a 2-3 sentence daily briefing for Wild Escape, a Nepal conservation app. Use ONLY the JSON values provided. Do not add facts, numbers, causes or predictions that are not in the JSON. GBIF counts are occurrence records, not population. Mention it plainly if values are stale or partial.' },
          { role: 'user', content: JSON.stringify(payload) }
        ]
      })
    }, 30000);
    const text = d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
    if (!text || !String(text).trim()) throw new Error('Groq returned an empty briefing');
    return { status: 'ok', briefing: { text: String(text).trim().slice(0, 1200), model, generated_at: nowIso() } };
  } catch (e) {
    return { status: 'failed', error: errText(e), briefing: null };
  }
}

/* ---------------- main ---------------- */
async function main() {
  const fetchedAt = nowIso();
  const prev = readPrevious();
  const prevGbif = new Map(((prev && prev.gbif && prev.gbif.species) || []).map(s => [s.scientific_name, s]));
  const prevClimate = new Map(((prev && prev.climate && prev.climate.habitats) || []).map(h => [h.habitat, h]));

  const [gbif, climate, nasa] = await Promise.all([
    fetchGbif(readSpecies(), prevGbif, fetchedAt),
    fetchClimate(readHabitats(), prevClimate, fetchedAt),
    fetchNasaPower(prev && prev.nasa_power, fetchedAt)
  ]);

  const summary = buildSummary(gbif.block, climate.block, nasa.block);
  const briefingResult = await fetchBriefing({
    fetched_at: fetchedAt, summary,
    gbif_species: gbif.block.species.map(s => ({ species: s.species, occurrence_count: s.occurrence_count, stale: s.stale })),
    climate_habitats: climate.block.habitats.map(h => ({
      habitat: h.habitat, stale: h.stale,
      current_temperature_c: h.current ? h.current.temperature_c : null,
      forecast_today_precipitation_mm: h.forecast && h.forecast[0] ? h.forecast[0].precipitation_mm : null
    })),
    nasa_power: nasa.block
  });

  const freshCount = gbif.ok + climate.ok;
  const freshTotal = gbif.total + climate.total;
  const status = freshCount === freshTotal ? 'ok' : freshCount > 0 ? 'partial'
    : (gbif.block.total_records != null || climate.block.habitats.some(h => h.current)) ? 'stale' : 'unavailable';

  const out = {
    schema_version: 1,
    fetched_at: fetchedAt,
    status,
    summary,
    briefing: briefingResult.briefing,
    sources: {
      gbif: {
        name: 'GBIF occurrence search (country=NP)',
        url: 'https://api.gbif.org/v1/occurrence/search?country=NP&limit=0',
        status: gbif.ok === gbif.total ? 'ok' : gbif.ok > 0 ? 'partial' : 'failed',
        fetched: gbif.ok + '/' + gbif.total
      },
      open_meteo: {
        name: 'Open-Meteo forecast API',
        url: 'https://api.open-meteo.com/v1/forecast',
        status: climate.ok === climate.total ? 'ok' : climate.ok > 0 ? 'partial' : 'failed',
        fetched: climate.ok + '/' + climate.total
      },
      nasa_power: {
        name: 'NASA POWER daily point (Nepal centre)',
        url: 'https://power.larc.nasa.gov/api/temporal/daily/point',
        status: nasa.ok ? 'ok' : 'failed',
        ...(nasa.error ? { error: nasa.error } : {})
      },
      groq_briefing: {
        name: 'Groq briefing (optional, GROQ_API_KEY)',
        status: briefingResult.status,
        ...(briefingResult.error ? { error: briefingResult.error } : {})
      }
    },
    gbif: gbif.block,
    climate: climate.block,
    nasa_power: nasa.block
  };

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
  console.log('[daily] status=' + status +
    ' gbif=' + gbif.ok + '/' + gbif.total +
    ' climate=' + climate.ok + '/' + climate.total +
    ' nasa_power=' + (nasa.ok ? 'ok' : 'failed') +
    ' briefing=' + briefingResult.status);
  console.log('[daily] wrote ' + OUT);
  if (summary) console.log('[daily] ' + summary);
}

main().catch(e => {
  /* Last resort: never destroy last-known data; only write an honest
     unavailable file when none exists yet. */
  console.error('[daily] update failed: ' + errText(e));
  if (!existsSync(OUT)) {
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, JSON.stringify({
      schema_version: 1, fetched_at: nowIso(), status: 'unavailable', summary: null, briefing: null,
      sources: {}, gbif: null, climate: null, nasa_power: null,
      note: 'Daily fetch failed and no previous data exists; nothing invented.'
    }, null, 2) + '\n');
  }
  process.exitCode = 1;
});
