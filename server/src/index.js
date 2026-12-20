/* Wild Escape server: Express API + React build. Detector AI: grounded ecological score from actual data + external AI API analysis (generic, no provider/model revealed).
   Primary database: Supabase (Postgres) via SUPABASE_URL + keys in
   server/.env. Without Supabase the server serves the same real bundled
   data files and reports db:"not-configured" / "unreachable" honestly.
   The assistant answers only from configured AI API keys — no offline mode.
   (MongoDB/Mongoose code in models.js/seed.js is legacy, not required.) */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { loadAll, ROOT } = require('./data');
const createDetector = require('./detector');
const assistant = require('./assistant');
const supabase = require('./supabase');
const { autoSeed, loadBoardPins } = require('./seed-data');
const { loadLatestDaily } = require('./daily-data');

const DATA = loadAll();
let detector = createDetector(DATA);
let dbStatus = supabase.isConfigured() ? 'unreachable' : 'not-configured';
let dbDetail = supabase.isConfigured() ? 'Supabase configured; first check pending' : 'Supabase keys not pasted yet (SETUP_KEYS.bat once; URL prefilled); serving bundled real data files';
let autoSeedStatus = 'pending';
let dbCounts = null;
let liveSpecies = DATA.species, liveHabitats = DATA.habitats, liveDatasets = DATA.datasets;

async function refreshSupabase() {
  const r = await supabase.loadData();
  dbStatus = r.status; dbDetail = r.detail;
  dbCounts = r.status === 'supabase' ? r.counts : null;
  if (r.status === 'supabase') {
    if (r.species.length) liveSpecies = r.species;
    if (r.habitats.length) liveHabitats = r.habitats;
    if (r.datasets.length) liveDatasets = r.datasets;
    if (r.species.length && r.habitats.length) {
      detector = createDetector({ ...DATA, species: liveSpecies, habitats: liveHabitats });
    }
  }
  return r;
}

/* Lazy one-time init (auto-seed + first Supabase refresh). Local/Render:
   awaited before listen. Netlify Functions: first /api request triggers it
   with a timeout race so cold start never hangs the function; seeding
   continues in the background and later requests see seeded data. */
let initPromise = null;
function ensureInit(timeoutMs) {
  if (!initPromise) {
    initPromise = (async () => {
      try { const r = await autoSeed(); autoSeedStatus = r.status; } catch (e) { autoSeedStatus = 'error'; console.log('[Supabase] Auto-seed error: ' + e.message); }
      await refreshSupabase().catch(() => {});
    })();
  }
  if (!timeoutMs) return initPromise;
  return Promise.race([initPromise, new Promise(r => setTimeout(r, timeoutMs))]);
}

function makeRateLimit(maxPerMinute, message) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now(), key = req.ip;
    const recent = (hits.get(key) || []).filter(t => now - t < 60000);
    if (recent.length >= maxPerMinute) return res.status(429).json({ error: message });
    recent.push(now); hits.set(key, recent); next();
  };
}
const chatRateLimit = makeRateLimit(30, 'Too many chat requests, wait a minute.');
const providerCheckRateLimit = makeRateLimit(5, 'Too many checks, wait a minute.');
async function chatHandler(req, res) {
  const body = req.body || {};
  let attachments;
  try { attachments = assistant.validateAttachments(body.attachments); }
  catch (e) { return res.status(400).json({ error: e.message, code: e.code || 'INVALID_ATTACHMENT' }); }
  const q = String(body.question || '').slice(0, 2000);
  if (!q.trim() && !attachments.length) {
    return res.status(400).json({ error: 'Question or at least one attachment required' });
  }
  try {
    const out = await assistant.ask(q, String(body.context || '').slice(0, 1000), body.history, attachments);
    supabase.saveChat({ question: q, provider: out.provider, attachments }).catch(() => {});
    return res.json({ answer: out.answer, offline: false, sources: out.sources || [] });
  } catch (e) {
    if (e.code === 'INVALID_ATTACHMENT') return res.status(400).json({ error: e.message, code: e.code });
    return res.status(503).json({ error: 'Assistant unavailable right now. Please try again in a moment.', code: 'ASSISTANT_UNAVAILABLE' });
  }
}
const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'no-referrer-when-downgrade',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data: https://*.tile.openstreetmap.org https://*.supabase.co; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; frame-src https://www.google.com"
  });
  next();
});
/* Same-origin in production (Express serves the React build) needs no CORS;
   localhost dev origins + optional PUBLIC_URL (hosting origin) are allowed. */
const corsOrigins = [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/];
if (process.env.PUBLIC_URL) corsOrigins.push(process.env.PUBLIC_URL.replace(/\/$/, ''));
if (process.env.RENDER_EXTERNAL_URL) corsOrigins.push(process.env.RENDER_EXTERNAL_URL.replace(/\/$/, ''));
if (process.env.URL) corsOrigins.push(process.env.URL.replace(/\/$/, '')); /* Netlify site URL */
if (process.env.DEPLOY_PRIME_URL) corsOrigins.push(process.env.DEPLOY_PRIME_URL.replace(/\/$/, ''));
if (process.env.VERCEL_URL) corsOrigins.push('https://' + process.env.VERCEL_URL); /* Vercel deployment URL */
if (process.env.VERCEL_PROJECT_PRODUCTION_URL) corsOrigins.push('https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL);
app.use(cors({ origin: corsOrigins }));
app.use('/api', (req, res, next) => { ensureInit(8000).then(() => next(), () => next()); });
/* /api/chat accepts base64 image/video attachments, so it gets its own
   80mb JSON parser and is registered BEFORE the global 64kb parser —
   every other route stays capped at 64kb. */
app.post('/api/chat', express.json({ limit: '80mb' }), chatRateLimit, chatHandler);
app.use((err, req, res, next) => {
  if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
    return res.status(400).json({ error: 'Malformed JSON body' });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body too large (chat max 80mb; image <=10MB, video <=50MB, text <=1MB, max 4 files)' });
  }
  return next(err);
});
app.use(express.json({ limit: '64kb' }));
app.use((err, req, res, next) => {
  if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
    return res.status(400).json({ error: 'Malformed JSON body' });
  }
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body too large (max 64kb)' });
  }
  return next(err);
});

const scenarioOf = b => ({
  tempRise: b.temp_rise != null ? b.temp_rise : b.tempRise,
  rainChange: b.rain_change != null ? b.rain_change : b.rainChange,
  forestLoss: b.forest_loss != null ? b.forest_loss : b.forestLoss,
  fire: b.fire, flood: b.flood, encroachment: b.encroachment
});
function predictPayload(body) {
  body = body || {};
  const explicit = ['temp_rise','tempRise','rain_change','rainChange','forest_loss','forestLoss','fire','flood','encroachment']
    .some(k => body[k] != null);
  const auto = (body.auto_scenario === true || body.autoScenario === true || !explicit)
    ? detector.autoScenario(body.species, body.habitat) : null;
  const scenario = auto ? auto.scenario : scenarioOf(body);
  const r = detector.predict(body.species, body.habitat, scenario);
  const alternatives = detector.alternatives(body.species, body.habitat, scenario, 6);
  return {
    species: r.species, scientific_name: r.scientificName, habitat: r.habitat, region: r.region,
    status: r.status, risk_score: r.riskScore, riskScore: r.riskScore,
    future_temp_c: r.futureTempC, future_rain_mm: r.futureRainMm, future_forest_pct: r.futureForestPct,
    current: { temp_c: r.current.tempC, rain_mm: r.current.rainMm, forest_pct: r.current.forestPct },
    stress_breakdown: r.stressBreakdown, reasons: r.reasons, ranger_actions: r.actions,
    explanation: r.explanation, known_habitat: r.knownHabitat, occurrence: r.occurrence || null, occurrence_warning: r.occurrence ? (r.occurrence.category==='potential_not_confirmed' ? 'Potential habitat only — not confirmed presence.' : null) : 'Distribution information not sufficiently verified for this species in this habitat; not a confirmed resident population.', scenario: r.scenario,
    scenario_source: auto ? 'ai_auto_filled' : 'explicit_api_input',
    auto_scenario: auto,
    alternatives: alternatives.map(a => ({ ...a, match_pct: a.matchPct, risk_score: a.riskScore, known_habitat: a.knownHabitat, occurrence_category: a.occurrenceCategory }))
  };
}

function actualDataFor(out) {
  const sp = liveSpecies.find(x => x.name === out.species) || {};
  const hb = liveHabitats.find(x => x.name === out.habitat) || {};
  const daily = loadLatestDaily();
  const sr = sp.research || {}, hr = hb.research || {};
  return {
    species: { name: out.species, scientific_name: out.scientific_name,
      iucn_status: sp.iucnStatus || null, iucn_assessment: sr.iucnAssessment || null,
      nepal_population: sr.nepalPopulation || null, global_population: sr.globalPopulation || null,
      distribution: sr.nepalDistribution || null, threats: sr.threats || sp.mainThreats || null,
      climate_sensitivity: sr.climateSensitivity || null,
      gbif_nepal_records: sp.gbifNepalRecords != null ? sp.gbifNepalRecords : null,
      source: 'IUCN Red List / DNPWC / WWF-NTNC researched profiles, accessed 2026-12-20; GBIF records are not population' },
    habitat: { name: out.habitat, region: out.region,
      category: hr.category || null, established: hr.established || null,
      area_km2: hr.areaKm2 || hb.areaKm2 || null, elevation_range: hr.elevationRange || null,
      districts: hr.districts || null, key_species: hr.keySpecies || null,
      threats: hr.threats || null, management: hr.management || null,
      current_temp_c: out.current.temp_c, current_rain_mm: out.current.rain_mm,
      current_forest_pct: out.current.forest_pct,
      source: 'DNPWC / UNESCO / NTNC protected-area profiles, accessed 2026-12-20' },
    daily: daily && daily.fetched_at ? { fetched_at: daily.fetched_at, status: daily.status,
      summary: daily.summary, source: 'GBIF + Open-Meteo + NASA POWER daily update' } : null,
    evidence: [
      { label: 'Nepal tree-cover loss', value: '52,133 ha', period: '2001-2024', source: 'Global Forest Watch' },
      { label: 'Temperature anomaly', value: '+0.87°C', period: '2024', source: 'Our World in Data' },
      { label: 'Forest share', value: '43.71%', period: '2025', source: 'FAO' }
    ]
  };
}
const aiAnalysisCache = new Map();
async function predictPayloadWithAi(body) {
  const out = predictPayload(body || {});
  out.actual_data = actualDataFor(out);
  if (out.auto_scenario && out.actual_data.daily) {
    out.auto_scenario = { ...out.auto_scenario,
      daily_basis: 'Daily actual data fetched ' + out.actual_data.daily.fetched_at + ' (' + out.actual_data.daily.source + '): ' + out.actual_data.daily.summary };
  }
  if (body && body.include_ai_analysis === false) {
    out.ai_analysis = null;
    out.ai_analysis_status = 'not_requested';
    return out;
  }
  const cacheKey = JSON.stringify([out.species, out.habitat, out.scenario, out.risk_score,
    out.alternatives.slice(0, 3).map(a => [a.habitat, a.matchPct])]);
  const cached = aiAnalysisCache.get(cacheKey);
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
    out.ai_analysis = cached.value; out.ai_analysis_status = 'ready'; return out;
  }
  try {
    const grounded = {
      species: out.species, scientific_name: out.scientific_name, habitat: out.habitat, region: out.region,
      status: out.status, risk_score: out.risk_score, scenario: out.scenario, scenario_source: out.scenario_source, auto_scenario: out.auto_scenario,
      current: out.current,
      projected_future: { temp_c: out.future_temp_c, rain_mm: out.future_rain_mm, forest_pct: out.future_forest_pct },
      stress_breakdown: out.stress_breakdown, reasons: out.reasons,
      ranger_actions: out.ranger_actions, explanation: out.explanation,
      alternatives: out.alternatives.slice(0, 4).map(a => ({
        habitat: a.habitat, region: a.region, match_pct: a.matchPct,
        risk_score: a.riskScore, status: a.status, known_habitat: a.knownHabitat
      })),
      actual_data: out.actual_data,
      honesty: 'Climate scenario projection based on actual researched data; not observed future. Match % is suitability ranking, not survival probability.'
    };
    out.ai_analysis = await assistant.analyzeDetector(grounded);
    out.ai_analysis_status = 'ready';
    aiAnalysisCache.set(cacheKey, { at: Date.now(), value: out.ai_analysis });
  } catch (e) {
    out.ai_analysis = null;
    out.ai_analysis_status = 'unavailable';
    out.ai_analysis_message = 'AI analysis unavailable right now. The ecological risk score above is still shown; no AI explanation was invented.';
  }
  return out;
}

app.get('/api/health', async (req, res) => {
  if (supabase.isConfigured()) await refreshSupabase();
  res.json({
    status: 'ok', version: '3.0.0',
    detector_ready: true, assistant_ready: assistant.configured().length > 0,
    datasets: { species: liveSpecies.length, habitats: liveHabitats.length, districts: 75, provinces: 7, gbif_points: 1142 }
  });
});
app.get('/api/health/providers', providerCheckRateLimit, async (req, res) => {
  const checks = await assistant.testProviders();
  res.json({ assistant_ready: checks.some(c => c.working === true), checked_at: new Date().toISOString() });
});

const PHOTO_FILES = ['habitat-annapurna.webp', 'habitat-banke.webp', 'habitat-bardia.webp', 'habitat-chitwan.webp', 'habitat-kanchenjunga.webp', 'habitat-koshi-tappu.webp', 'habitat-langtang.webp', 'habitat-makalu-barun.webp', 'habitat-manaslu.webp', 'habitat-parsa.webp', 'habitat-sagarmatha.webp', 'habitat-shey-phoksundo.webp', 'habitat-shuklaphanta.webp', 'hero-pokhara-himalaya.webp', 'species-asian-elephant.webp', 'species-bengal-tiger.webp', 'species-gharial.webp', 'species-red-panda.webp', 'species-rhino.webp', 'species-snow-leopard.webp'];
app.get('/api/photos', (req, res) => {
  const base = supabase.supabaseUrl().replace(/\/$/, '');
  res.json({
    photos: PHOTO_FILES.map(file => ({ file,
      url: base + '/storage/v1/object/public/wild-escape-photos/' + file,
      local: '/assets/' + file })) });
});
app.get('/api/stats', (req, res) => res.json(DATA.stats));
app.get('/api/occurrence', (req, res) => res.json(DATA.occurrence || []));
app.get('/api/species', (req, res) => res.json(liveSpecies));
app.get('/api/habitats', (req, res) => res.json(liveHabitats));
app.get('/api/datasets', (req, res) => res.json(liveDatasets));
/* Daily actual data: GBIF counts + Open-Meteo habitat climate + NASA POWER,
   refreshed by scripts/update-daily-data.mjs (GitHub Action, daily).
   Honest unavailable payload when the bundled file is absent. */
app.get('/api/data/latest', (req, res) => res.json(loadLatestDaily()));

const findByName = (list, name) => list.find(x => x.name.toLowerCase() === String(name || '').trim().toLowerCase());
app.get('/api/species/:name', (req, res) => {
  const hit = findByName(liveSpecies, decodeURIComponent(req.params.name));
  if (!hit) return res.status(404).json({ error: 'Species not found', species: liveSpecies.map(x => x.name) });
  res.json(hit);
});
app.get('/api/habitats/:name', (req, res) => {
  const hit = findByName(liveHabitats, decodeURIComponent(req.params.name));
  if (!hit) return res.status(404).json({ error: 'Habitat not found', habitats: liveHabitats.map(x => x.name) });
  res.json(hit);
});
/* Board: Supabase pins when configured, else bundled pins labelled fallback. */
app.get('/api/board', async (req, res) => {
  try {
    const pins = await supabase.listBoardPins();
    if (pins && pins.length) return res.json({ pins });
    return res.json({ pins: loadBoardPins() });
  } catch (e) { return res.json({ pins: loadBoardPins() }); }
});
app.post('/api/board', async (req, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim().slice(0, 160);
  const category = String(b.category || '').trim().slice(0, 40);
  const subject = String(b.subject || '').trim().slice(0, 120);
  const height = Math.min(600, Math.max(200, Number(b.height) || 360));
  if (!title || !category || !subject) return res.status(400).json({ error: 'title, category and subject are required' });
  if (!supabase.hasServiceRole()) return res.status(503).json({ error: 'Board saving is unavailable right now. Nothing was saved.', code: 'BOARD_UNAVAILABLE' });
  const pin = { id: 'pin-user-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), title, category, subject, height };
  try { await supabase.addBoardPin(pin); return res.status(201).json({ pin }); }
  catch (e) { return res.status(502).json({ error: 'Board saving failed. Please try again.' }); }
});
app.get('/api/predictions', async (req, res) => {
  try {
    const rows = await supabase.listPredictions(req.query.limit);
    if (rows) return res.json({ predictions: rows });
    return res.json({ predictions: [] });
  } catch (e) { return res.json({ predictions: [] }); }
});
app.post('/api/predictions', async (req, res) => {
  try {
    const out = await predictPayloadWithAi(req.body || {});
    const saved = await supabase.savePrediction(out).catch(() => false);
    res.json({ ...out, saved });
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.get('/api/chat/history', async (req, res) => {
  try {
    const rows = await supabase.listChatHistory(req.query.limit);
    if (rows) return res.json({ messages: rows.map(({ provider, ...m }) => m) });
    return res.json({ messages: [] });
  } catch (e) { return res.json({ messages: [] }); }
});
app.get('/api/charts/forest-loss', (req, res) => res.json({ source: 'Global Forest Watch via Our World in Data', unit: 'hectares', series: DATA.treeCoverLoss }));
app.get('/api/charts/temperature', (req, res) => res.json({ source: 'Our World in Data', unit: '°C anomaly', series: DATA.temperatureAnomaly }));
app.get('/api/charts/climate', (req, res) => res.json({ source: 'FAO via Our World in Data', forest_share: DATA.forestShare, temperature_anomaly: DATA.temperatureAnomaly }));
const MAP_FILES = { country: 'nepal_country_boundary.geojson', provinces: 'nepal_provinces.geojson', districts: 'nepal_districts.geojson', occurrences: 'nepal_species_occurrence_points.geojson' };
app.get('/api/map/:layer', (req, res) => {
  const file = MAP_FILES[req.params.layer];
  if (!file) return res.status(404).json({ error: 'Unknown map layer' });
  const p = path.join(ROOT, 'data/external/maps', file);
  if (!fs.existsSync(p)) return res.status(404).json({ error: 'Map data unavailable' });
  res.type('application/geo+json').send(fs.readFileSync(p, 'utf8'));
});
app.post('/api/predict', async (req, res) => {
  try {
    const out = await predictPayloadWithAi(req.body || {});
    out.saved = await supabase.savePrediction(out).catch(() => false);
    res.json(out);
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.post('/api/compare', async (req, res) => {
  try {
    const { species, habitat, scenarios } = req.body || {};
    if (scenarios != null && (!Array.isArray(scenarios) || scenarios.some(x => !x || typeof x !== 'object' || !x.scenario || typeof x.scenario !== 'object'))) {
      return res.status(400).json({ error: 'scenarios must be an array of {label, scenario} objects' });
    }
    const auto = detector.autoScenario(species, habitat);
    const list = (scenarios && scenarios.length ? scenarios : [
      { label: 'Current baseline', scenario: { tempRise: 0, rainChange: 0, forestLoss: 0, fire: 0, flood: 0, encroachment: 0 } },
      { label: 'AI auto-filled scenario', scenario: auto.scenario }
    ]).map(s => ({ label: s.label, scenario: scenarioOf({ ...s.scenario, temp_rise: s.scenario.temp_rise }) }));
    const comparisons = detector.compareScenarios(species, habitat, list);
    const out = { species, habitat, comparisons, auto_scenario: auto, scenario_source: scenarios && scenarios.length ? 'explicit_api_input' : 'ai_auto_filled' };
    if (req.body && req.body.include_ai_analysis === true) {
      const demo = list[list.length - 1];
      const pred = await predictPayloadWithAi({ species, habitat, auto_scenario: true });
      out.ai_analysis = pred.ai_analysis; out.ai_analysis_status = pred.ai_analysis_status;
      if (pred.ai_analysis_message) out.ai_analysis_message = pred.ai_analysis_message;
    }
    res.json(out);
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.post('/api/report', async (req, res) => {
  try {
    const out = await predictPayloadWithAi(req.body || {});
    const format = (req.body && req.body.format) || 'text';
    if (!['text', 'json', 'csv'].includes(format)) {
      return res.status(400).json({ error: 'format must be text, json or csv' });
    }
    if (format === 'json') return res.json(out);
    if (format === 'csv') {
      const rows = [['rank', 'habitat', 'region', 'match_pct', 'risk_score', 'status'],
        ...out.alternatives.map((a, i) => [i + 1, a.habitat, a.region, a.matchPct, a.riskScore, a.status])];
      return res.type('text/csv').set('Content-Disposition', 'attachment; filename="wild-escape-alternatives.csv"').send(rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n'));
    }
    const s = out.scenario;
    res.type('text/plain').set('Content-Disposition', 'attachment; filename="wild-escape-ranger-handout.txt"').send([
      'WILD ESCAPE — RANGER HANDOUT', 'Team Stallion · Nepal Conservation Intelligence', 'Generated: ' + new Date().toISOString().slice(0, 10), '',
      `Species: ${out.species} (${out.scientific_name})`, `Habitat: ${out.habitat}, ${out.region}`,
      `Status: ${out.status} · Risk score: ${out.risk_score}/100 (climate scenario projection based on actual data; not an observed future)`,
      `AI auto-filled scenario (Projection; basis Observed/Derived actual data): +${s.tempRise}°C, rainfall ${s.rainChange}%, forest loss ${s.forestLoss}%, fire ${s.fire}%, flood ${s.flood}%, encroachment ${s.encroachment}%`,
      ...(out.auto_scenario ? out.auto_scenario.rows.map(r => `- ${r.pressure}: ${r.display} [${r.data_type}; basis ${r.basis_type}] ${r.source_basis}`) : []),
      `Projected future climate (not observed): ${out.future_temp_c}°C, ${out.future_rain_mm} mm rainfall, ${out.future_forest_pct}% forest cover`, '',
      out.explanation, '',
      ...(out.ai_analysis ? ['AI MODEL ANALYSIS (external AI API, grounded in supplied detector values)', out.ai_analysis.summary, 'Key drivers:', ...out.ai_analysis.drivers.map(d => '- ' + d), 'Alternative refuge rationale: ' + out.ai_analysis.alternative_rationale, 'Uncertainty: ' + out.ai_analysis.uncertainty, ''] : ['AI analysis unavailable right now; no AI explanation was invented.', '']),
      'Top alternative refuges:',
      ...out.alternatives.slice(0, 4).map((a, i) => `${i + 1}. ${a.habitat} — ${a.matchPct}% match, ${a.status} (risk ${a.riskScore}/100)`),
      '', 'Ranger actions:', ...out.ranger_actions.map(a => '- ' + a), '',
      'Evidence: Nepal tree-cover loss 52,133 ha 2001–2024 (GFW); GBIF 1,142 occurrence points (records, not population).',
      'Match % is a prototype suitability ranking, not survival probability. Decision support only — not an official alert.'
    ].join('\n'));
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route' }));

const clientDist = path.join(ROOT, 'client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/assets/') || /\.[a-z0-9]+$/i.test(req.path)) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
  app.use((req, res) => res.status(404).json({ error: 'Not found' }));
} else {
  app.get('/', (req, res) => res.type('html').send('<h1>Wild Escape API</h1><p>React build not found. Run <code>npm run build</code> then restart, or <code>npm run dev</code>.</p><p><a href="/api/health">/api/health</a></p>'));
}
const PORT = process.env.PORT || 5000;
if (require.main === module) {
  (async () => {
    await ensureInit();
    app.listen(PORT, '0.0.0.0', () => console.log(`Wild Escape server http://0.0.0.0:${PORT} (db: ${dbStatus}, auto-seed: ${autoSeedStatus}, providers: ${assistant.configured().join(', ') || 'none configured'})`));
  })();
}
module.exports = app;
module.exports.ensureInit = ensureInit;
