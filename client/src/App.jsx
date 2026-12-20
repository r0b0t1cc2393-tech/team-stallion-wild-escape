import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import Chart from 'chart.js/auto';
import OFFLINE from './offline-data.json';
import DISTRICTS_SIMPLIFIED from './nepal-districts-simplified.json';
import createDetector from './detector.js';

const detector = createDetector(OFFLINE);
const PHOTO_BASE = 'https://qimzttezwjptoxrjznjj.supabase.co/storage/v1/object/public/wild-escape-photos/';
const photoSrc = local => PHOTO_BASE + String(local).split('/').pop();
const SPECIES_IMG_LOCAL = {
  'Red Panda': 'assets/species-red-panda.webp', 'Bengal Tiger': 'assets/species-bengal-tiger.webp',
  'Greater One-horned Rhino': 'assets/species-rhino.webp', 'Asian Elephant': 'assets/species-asian-elephant.webp',
  'Snow Leopard': 'assets/species-snow-leopard.webp', 'Gharial': 'assets/species-gharial.webp'
};
const HABITAT_IMG_LOCAL = {
  'Langtang National Park': 'assets/habitat-langtang.webp', 'Makalu Barun National Park': 'assets/habitat-makalu-barun.webp',
  'Sagarmatha National Park': 'assets/habitat-sagarmatha.webp', 'Kanchenjunga Conservation Area': 'assets/habitat-kanchenjunga.webp',
  'Annapurna Conservation Area': 'assets/habitat-annapurna.webp', 'Chitwan National Park': 'assets/habitat-chitwan.webp',
  'Bardia National Park': 'assets/habitat-bardia.webp', 'Shuklaphanta National Park': 'assets/habitat-shuklaphanta.webp',
  'Parsa National Park': 'assets/habitat-parsa.webp', 'Banke National Park': 'assets/habitat-banke.webp',
  'Koshi Tappu Wildlife Reserve': 'assets/habitat-koshi-tappu.webp', 'Manaslu Conservation Area': 'assets/habitat-manaslu.webp',
  'Shey Phoksundo National Park': 'assets/habitat-shey-phoksundo.webp'
};
const SPECIES_IMG = Object.fromEntries(Object.entries(SPECIES_IMG_LOCAL).map(([k,v])=>[k,photoSrc(v)]));
const HABITAT_IMG = Object.fromEntries(Object.entries(HABITAT_IMG_LOCAL).map(([k,v])=>[k,photoSrc(v)]));
const FALLBACK_IMGS = Object.values(HABITAT_IMG);
const habImg = (name, i = 0) => HABITAT_IMG[name] || FALLBACK_IMGS[i % FALLBACK_IMGS.length];
const fmt = n => Number(n).toLocaleString('en-US');
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const statusClass = s => 'status status-' + s.toLowerCase();
const OCC_LABEL = { confirmed_resident:'Confirmed resident / established population', confirmed_occurrence:'Confirmed occurrence / documented sighting', corridor_surrounding:'Wildlife corridor / surrounding habitat', historical:'Historical record', potential_not_confirmed:'Potential habitat (not confirmed)' };
const occFor = (species,habitat) => (OFFLINE.occurrence||[]).find(o=>o.species===species&&o.habitat===habitat);
function OccurrenceGroups({ records, linkKey }) {
  if (!records || !records.length) return <p style={{color:'var(--muted)'}}>Distribution information not sufficiently verified.</p>;
  return <>{Object.keys(OCC_LABEL).filter(c=>records.some(r=>r.category===c)).map(c=>(
    <div key={c} style={{marginTop:14}}><h4>{OCC_LABEL[c]}</h4>
      <div className="tag-list" style={{marginTop:8}}>{records.filter(r=>r.category===c).map(r=>(
        <span key={r.species+r.habitat} className="chip" title={r.note+' Source: '+r.source_name+' ('+r.verification_date+')'}>
          <a href={'#/'+(linkKey==='species'?'species/':'habitats/')+slug(r[linkKey])}>{r[linkKey]}</a>{' · '}<a href={r.source_url} target="_blank" rel="noreferrer">source</a>
        </span>))}</div></div>))}</>;
}
const stressColor = v => v >= 70 ? 'var(--critical)' : v >= 45 ? 'var(--warning)' : 'var(--safe)';

const ICONS = {
  home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  detector: '<path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/>',
  compass: '<circle cx="12" cy="12" r="10"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
  paw: '<circle cx="6" cy="9" r="2"/><circle cx="11" cy="5.5" r="2"/><circle cx="16.5" cy="7" r="2"/><path d="M12 12c3.2 0 6 2.6 6 5.2 0 1.9-1.5 3-3.4 2.6-1.6-.4-3.6-.4-5.2 0C7.5 20.2 6 19.1 6 17.2 6 14.6 8.8 12 12 12z"/>',
  trees: '<path d="M12 2 7 9h3l-4 6h5v7h2v-7h5l-4-6h3z"/>',
  board: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  chat: '<path d="M21 12a8 8 0 0 1-8 8H4l2.3-2.9A8 8 0 1 1 21 12z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/>',
  flask: '<path d="M10 2v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 8V2"/><path d="M8.5 2h7M7 15h10"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  bookmark: '<path d="M6 3h12v18l-6-4.5L6 21z"/>',
  send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  download: '<path d="M12 3v12M6.5 10.5 12 16l5.5-5.5"/><path d="M4 21h16"/>',
  print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  shield: '<path d="M12 2 4 5v6c0 5 3.4 8.7 8 11 4.6-2.3 8-6 8-11V5z"/><path d="m9 12 2 2 4-4"/>',
  mountain: '<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  paperclip: '<path d="m21.4 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  video: '<path d="m16 10 6-3v10l-6-3"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  type: '<path d="M4 7V5h16v2M12 5v14M9 19h6"/>'
};
const Icon = ({ name, size = 19 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: ICONS[name] || '' }} />
);

function Dropdown({ value, options, onChange, label }) {
  const [open,setOpen]=useState(false), [hi,setHi]=useState(0), ref=useRef(null);
  useEffect(()=>{ const close=e=>{ if(ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown',close); return ()=>document.removeEventListener('mousedown',close); },[]);
  const pick=v=>{ onChange(v); setOpen(false); };
  const key=e=>{ if(e.key==='Escape') setOpen(false);
    else if(e.key==='ArrowDown'){e.preventDefault(); setOpen(true); setHi(h=>Math.min(options.length-1,h+1));}
    else if(e.key==='ArrowUp'){e.preventDefault(); setHi(h=>Math.max(0,h-1));}
    else if(e.key==='Enter'&&open){e.preventDefault(); pick(options[hi]);} };
  return <div className={'dropdown'+(open?' open':'')} ref={ref}>
    <button type="button" className="dropdown-btn" aria-haspopup="listbox" aria-expanded={open} aria-label={label}
      onClick={()=>{setHi(Math.max(0,options.indexOf(value))); setOpen(o=>!o);}} onKeyDown={key}>
      <span>{value}</span><svg className="dropdown-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="m6 9 6 6 6-6"/></svg>
    </button>
    {open && <ul className="dropdown-menu" role="listbox" aria-label={label}>
      {options.map((o,i)=><li key={o} role="option" aria-selected={o===value}
        className={'dropdown-option'+(o===value?' selected':'')+(i===hi?' hi':'')}
        onMouseEnter={()=>setHi(i)} onClick={()=>pick(o)}>
        <span>{o}</span>{o===value && <span className="dropdown-check">✓</span>}</li>)}
    </ul>}
  </div>;
}

const NAV = [
  ['home', 'Home', 'home'], ['detector', 'Detector', 'detector'], ['alternatives', 'Alternatives', 'compass'],
  ['map', 'Map', 'map'], ['species', 'Species', 'paw'], ['habitats', 'Habitats', 'trees'],
  ['board', 'Discovery Board', 'board'], ['assistant', 'Assistant', 'chat'],
  ['methodology', 'Methodology', 'flask'], ['report', 'Report', 'file']
];
function store(key, fallback) {
  try { const v = localStorage.getItem('wild-escape:' + key); return v ? JSON.parse(v) : fallback; }
  catch (e) { return fallback; }
}
function save(key, value) { try { localStorage.setItem('wild-escape:' + key, JSON.stringify(value)); } catch (e) {} }
async function api(path, options) {
  const res = await fetch(path, options);
  if (!res.ok) throw new Error('API ' + res.status);
  return res;
}

function normalizeResult(d) {
  if (!d) return null;
  return {
    species: d.species, habitat: d.habitat, region: d.region, status: d.status,
    riskScore: d.risk_score != null ? d.risk_score : d.riskScore,
    futureTempC: d.future_temp_c != null ? d.future_temp_c : d.futureTempC,
    futureRainMm: d.future_rain_mm != null ? d.future_rain_mm : d.futureRainMm,
    futureForestPct: d.future_forest_pct != null ? d.future_forest_pct : d.futureForestPct,
    current: d.current ? {
      tempC: d.current.temp_c != null ? d.current.temp_c : d.current.tempC,
      rainMm: d.current.rain_mm != null ? d.current.rain_mm : d.current.rainMm,
      forestPct: d.current.forest_pct != null ? d.current.forest_pct : d.current.forestPct
    } : null,
    stressBreakdown: d.stress_breakdown || d.stressBreakdown || [],
    reasons: d.reasons || [], actions: d.ranger_actions || d.actions || [],
    explanation: d.explanation || '', aiAnalysis: d.ai_analysis || null,
    aiAnalysisStatus: d.ai_analysis_status || (d.ai_analysis ? 'ready' : 'unavailable'),
    aiAnalysisMessage: d.ai_analysis_message || '', actualData: d.actual_data || null,
    scenario: d.scenario || null, autoScenario: d.auto_scenario || null, scenarioSource: d.scenario_source || null
  };
}
const normalizeAlt = a => ({
  habitat: a.habitat, region: a.region, matchPct: a.match_pct != null ? a.match_pct : a.matchPct,
  riskScore: a.risk_score != null ? a.risk_score : a.riskScore, status: a.status,
  knownHabitat: a.known_habitat != null ? a.known_habitat : a.knownHabitat, occurrenceCategory: a.occurrence_category || a.occurrenceCategory || null,
  elevationM: a.elevation_m != null ? a.elevation_m : a.elevationM,
  areaKm2: a.area_km2 != null ? a.area_km2 : a.areaKm2,
  lat: a.lat, lon: a.lon, explanation: a.explanation || ''
});
async function runPredict(state, withAi) {
  try {
    const res = await api('/api/predict', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ species: state.species, habitat: state.habitat, auto_scenario: true, include_ai_analysis: withAi !== false })
    });
    const d = await res.json();
    return { result: normalizeResult(d), alternatives: (d.alternatives || []).map(normalizeAlt), scenario: d.scenario, source: d.ai_analysis ? 'Detector AI model via external API' : 'AI auto-filled scenario · ecological detector score' };
  } catch (e) {
    const auto = detector.autoScenario(state.species, state.habitat);
    const r = detector.predict(state.species, state.habitat, auto.scenario);
    r.auto_scenario = auto; r.scenario_source = 'ai_auto_filled';
    return { result: normalizeResult(r), alternatives: detector.alternatives(state.species, state.habitat, auto.scenario, 6).map(normalizeAlt), scenario: auto.scenario, source: 'AI auto-filled scenario (AI analysis unavailable)' };
  }
}
function AutoScenarioTable({ auto }) {
  if (!auto || !auto.rows) return null;
  return (<div className="auto-scenario">
    <div className="table-wrap"><table className="data auto-table">
      <thead><tr><th>Pressure</th><th>AI-filled value</th><th>Data type</th><th>Source / basis</th></tr></thead>
      <tbody>{auto.rows.map(row => (
        <tr key={row.key}><td><strong>{row.pressure}</strong></td><td><span className="auto-value">{row.display}</span></td>
        <td><span className="chip chip-source">{row.data_type}</span><small className="basis-type">Basis: {row.basis_type}</small></td>
        <td className="basis-cell">{row.source_basis}</td></tr>))}
      </tbody></table></div>
    <p className="auto-method">{auto.method}{auto.daily_basis ? ' ' + auto.daily_basis : ''}</p>
  </div>);
}
function SectionHead({ num, title, sub, action }) {
  return (
    <div className="section-head">
      <div>
        {num && <div className="num-label">{num}</div>}
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {action}
    </div>
  );
}
function RiskRing({ score, status }) {
  const r = 64, c = 2 * Math.PI * r;
  const color = status === 'CRITICAL' ? 'var(--critical)' : status === 'WARNING' ? 'var(--warning)' : 'var(--safe)';
  return (
    <div className="ring" role="img" aria-label={'Risk score ' + score + ' of 100, ' + status}>
      <svg width="148" height="148">
        <circle className="ring-bg" cx="74" cy="74" r={r} fill="none" strokeWidth="13" />
        <circle className="ring-fg" cx="74" cy="74" r={r} fill="none" stroke={color} strokeWidth="13"
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} />
      </svg>
      <div className="ring-center"><span className="score">{score}</span><small>/ 100 RISK</small></div>
    </div>
  );
}
function StressBars({ items }) {
  return (
    <div className="stress">
      {items.map(it => (
        <div className="stress-row" key={it.key || it.factor}>
          <div className="stress-top"><strong>{it.factor}</strong><span>{Math.round(it.stress)} · weight {it.weight}</span></div>
          <div className="stress-bar"><div className="stress-fill" style={{ width: Math.min(100, it.stress) + '%', background: stressColor(it.stress) }} /></div>
          {it.explanation && <small>{it.explanation}</small>}
        </div>
      ))}
    </div>
  );
}
function ChartBox({ id, type, data, options }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || !window.Chart && !Chart) return;
    const chart = new Chart(ref.current, { type, data, options });
    return () => chart.destroy();
  }, [JSON.stringify(data)]);
  return <div className="chart-box"><canvas ref={ref} id={id} aria-label="Data chart" /></div>;
}
const chartOpts = (unit) => {
  const dark = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark';
  const tick = dark ? '#9DB2C0' : '#5B6771';
  return {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => ' ' + fmt(c.parsed.y) + ' ' + unit } } },
    scales: {
      x: { grid: { display: false }, ticks: { color: tick, maxTicksLimit: 8, font: { family: 'Inter', size: 11 } } },
      y: { grid: { color: dark ? 'rgba(157,178,192,.16)' : 'rgba(104,115,125,.14)' }, ticks: { color: tick, font: { family: 'Inter', size: 11 } } }
    }
  };
};

/* Daily actual data (GBIF + Open-Meteo + NASA POWER), refreshed daily by
   scripts/update-daily-data.mjs and served at /api/data/latest. */
function DailyData() {
  const [daily, setDaily] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    api('/api/data/latest').then(r => r.json())
      .then(d => { if (live) setDaily(d); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, []);
  const species = (daily && daily.gbif && daily.gbif.species) || [];
  const habitats = ((daily && daily.climate && daily.climate.habitats) || [])
    .filter(h => h.current && h.current.temperature_c != null);
  const sorted = [...habitats].sort((a, b) => b.current.temperature_c - a.current.temperature_c);
  const updated = daily && daily.fetched_at
    ? new Date(daily.fetched_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : null;
  return (
    <section className="card panel" aria-label="Daily actual data" style={{ margin: '22px 0' }}>
      <div className="panel-head">
        <h3>Daily actual data</h3>
        <span className="chip chip-source">
          {updated ? 'Last updated ' + updated + ' · ' + daily.status : 'GBIF · Open-Meteo · NASA POWER'}
        </span>
      </div>
      {failed || (daily && !daily.fetched_at) ? (
        <p style={{ color: 'var(--muted)' }}>Daily data is unavailable in this deployment right now — nothing is invented to fill the gap. Bundled dataset figures elsewhere on this page still apply.</p>
      ) : !daily ? (
        <p style={{ color: 'var(--muted)' }}>Loading latest GBIF counts and habitat climate…</p>
      ) : (
        <>
          {daily.briefing && daily.briefing.text && <p>{daily.briefing.text}</p>}
          {daily.summary && <p style={{ color: 'var(--muted)' }}>{daily.summary}</p>}
          <div className="spec-grid" style={{ marginTop: 14 }}>
            {species.filter(s => s.occurrence_count != null).map(s => (
              <div className="spec" key={s.scientific_name}>
                <small>GBIF Nepal records · {s.species}{s.stale ? ' (last known)' : ''}</small>
                <strong>{fmt(s.occurrence_count)}</strong>
              </div>
            ))}
            {sorted.length > 0 && (
              <div className="spec"><small>Warmest habitat now · {sorted[0].habitat}</small>
                <strong>{sorted[0].current.temperature_c}°C</strong></div>
            )}
            {sorted.length > 1 && (
              <div className="spec"><small>Coldest habitat now · {sorted[sorted.length - 1].habitat}</small>
                <strong>{sorted[sorted.length - 1].current.temperature_c}°C</strong></div>
            )}
          </div>
          <p style={{ color: 'var(--muted)', marginTop: 12 }}>
            Refreshed daily from public APIs (GBIF occurrence search, Open-Meteo, NASA POWER).
            GBIF counts are occurrence records, not population size.
          </p>
        </>
      )}
    </section>
  );
}

function Home({ state, setState, go, stats }) {
  const r = state.result, alt = state.alternatives[0];
  const featured = ['Langtang National Park', 'Makalu Barun National Park', 'Chitwan National Park']
    .map(n => OFFLINE.habitats.find(h => h.name === n)).filter(Boolean);
  return (
    <div className="fade-in">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">Nepal Conservation Intelligence</div>
          <h1>Explore Nepal's <em>Living Wilderness</em></h1>
          <p className="lede">Wild Escape combines curated protected-area profiles, GBIF biodiversity records and climate stress modelling to detect vulnerable habitats — and discover climate-resilient refuges across Nepal.</p>
          <div className="card insight-card">
            <div className="insight-top">
              <span className="chip chip-source">Derived Indicator · GFW &amp; curated profiles</span>
              
            </div>
            <h3>Eastern &amp; Central Montane Shift</h3>
            <p>Choose a species and habitat, then run Detector AI — it auto-fills the climate pressures from actual data and shows the result only when you ask.</p>
            <a href="#/detector">Open Detector AI <Icon name="arrow" size={15} /></a>
          </div>
          <div className="hero-actions">
            <a className="btn btn-primary" href="#/detector">Run Habitat Detector</a>
            <a className="btn btn-ghost" href="#/map">Open Nepal Map</a>
          </div>
        </div>
        <div>
          <div className="hero-photo">
            <img src={habImg('Langtang National Park')} alt="Langtang National Park Himalayan valley" />
            <span className="hero-chip left">Rasuwa &amp; Nuwakot · Central Himalaya</span>
            <span className="hero-chip right">6°C mean · 1,800 mm/yr · 3,200 m</span>
            <div className="hero-caption">
              <div><span className="hand">Protect the wild</span><h2>Langtang National Park</h2></div>
              <a className="btn" href="#/habitats/langtang-national-park">Explore Habitat</a>
            </div>
          </div>
          <div className="hero-thumbs">
            {[['Makalu Barun National Park', 'Eastern Himalaya'], ['Sagarmatha National Park', 'High Alpine'], ['Chitwan National Park', 'Terai Floodplain']].map(([n, s], i) => (
              <a className="hero-thumb" key={n} href={'#/habitats/' + slug(n)}>
                <img src={habImg(n, i)} alt={n} />
                <span><strong>{n.replace(' National Park', '')}</strong><small>{s}</small></span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="stat-band" aria-label="Evidence statistics">
        {[
          ['Observed · Global Forest Watch', fmt(stats.tree_cover_loss_ha_2001_2024) + ' ha', 'Nepal tree-cover loss 2001–2024; peak 2009 at 5,028 ha'],
          ['Curated · IUCN & DNPWC', '6', 'Focal Nepal species with thermal & canopy thresholds'],
          ['Curated · Protected Areas', '13', 'Nepal habitat profiles across Terai to High Himalaya'],
          ['Observed · GBIF Occurrences', fmt(stats.species_points), 'Historical occurrence points (records, not population size)']
        ].map(([src, big, p]) => (
          <div className="card stat-card" key={src}><span className="chip chip-source">{src}</span><div className="big">{big}</div><p>{p}</p></div>
        ))}
      </section>

      <DailyData />

      <SectionHead num="01 · Quick Detector" title="Launch a climate scenario projection" sub="Pick only a species and habitat. Detector AI automatically fills the future pressures from actual researched data — a projected outcome, not an observed future." />
      <div className="quick-grid">
        <div className="card quick-card">
          <div className="panel-head"><h3>Quick Detector Launch</h3><span className="chip chip-source">AI auto-filled · actual data</span></div>
          <div className="field-grid">
            <label className="field">Species
              <Dropdown label="Species" value={state.species} options={OFFLINE.species.map(s=>s.name)} onChange={v=>setState({species:v})} /></label>
            <label className="field">Habitat
              <Dropdown label="Habitat" value={state.habitat} options={OFFLINE.habitats.map(h=>h.name)} onChange={v=>setState({habitat:v})} /></label>
            <div className="field auto-note"><span>Climate scenario</span><strong>AI fills it automatically</strong><small>No sliders or presets to manage.</small></div>
          </div>
          <a className="btn btn-primary" href="#/detector" style={{ width: '100%' }}><Icon name="detector" /> Run Detector</a>
        </div>
        <div className="card quick-card">
          <div className="panel-head"><h3>Detector result</h3><span className="chip chip-source">Only after you run it</span></div>
          {r ? (
            <div className="demo-result">
              <span className="score">{r.riskScore}</span>
              <div>
                <span className={statusClass(r.status)}>{r.status}</span>
                <p>{state.species} in {state.habitat}. {alt && <>Top refuge: <strong>{alt.habitat}</strong>, {alt.matchPct}% match ({alt.status}).</>}</p>
                <a href="#/alternatives">See ranked alternatives</a>
              </div>
            </div>
          ) : <div className="empty-state"><h3>No prediction yet</h3><p>Nothing is shown by default. Pick a species and habitat, then run Detector AI to see a result.</p></div>}
        </div>
      </div>

      <SectionHead num="02 · Featured Habitats" title="From Terai floodplain to high Himalaya" sub="Thirteen curated Nepal habitat profiles with elevation, climate, forest cover and threat scores."
        action={<a className="btn btn-ghost btn-sm" href="#/habitats">All 13 habitats</a>} />
      <div className="habitat-mosaic">
        {featured.map((h, i) => (
          <a className={'hab-card' + (i === 0 ? ' tall' : '')} key={h.name} href={'#/habitats/' + slug(h.name)}>
            <img src={habImg(h.name, i)} alt={h.name} />
            <span className="chip">{h.region}</span>
            <div className="hab-card-body"><h3>{h.name}</h3>
              <p>{fmt(h.elevationM)} m · {h.meanTempC}°C mean · {fmt(h.rainfallMm)} mm rain · {h.forestCoverPct}% forest</p></div>
          </a>
        ))}
      </div>

      <SectionHead num="03 · Focal Species" title="Six species, one climate question" sub="GBIF Nepal occurrence records shown honestly — records are evidence of presence, not population size."
        action={<a className="btn btn-ghost btn-sm" href="#/species">Species explorer</a>} />
      <div className="species-strip">
        {OFFLINE.species.map(s => (
          <a className="species-mini" key={s.name} href={'#/species/' + slug(s.name)}>
            <img src={SPECIES_IMG[s.name]} alt={s.name} />
            <div><strong>{s.name}</strong><small>{s.scientificName}</small><br />
              <span className={'iucn' + (s.iucnStatus === 'Vulnerable' ? ' vu' : '')}>{s.iucnStatus}</span>
              <small style={{ display: 'block', marginTop: 7, fontStyle: 'normal' }}>{fmt(s.gbifNepalRecords)} GBIF records</small></div>
          </a>
        ))}
      </div>

      <SectionHead num="04 · Evidence" title="What the real data says" sub="Observed series from Global Forest Watch and Our World in Data — no invented statistics." />
      <div className="chart-grid">
        <div className="card panel">
          <div className="panel-head"><div><h3>Tree-cover loss, Nepal</h3><p>52,133 ha lost 2001–2024 · agriculture 23,320 ha · wildfire 4,845 ha</p></div><span className="chip chip-source">Observed · GFW</span></div>
          <ChartBox id="forestChart" type="bar" options={chartOpts('ha')}
            data={{ labels: OFFLINE.treeCoverLoss.map(d => d.year), datasets: [{ data: OFFLINE.treeCoverLoss.map(d => d.hectares), backgroundColor: OFFLINE.treeCoverLoss.map(d => d.year === 2009 ? '#C94C4C' : '#426B50'), borderRadius: 5 }] }} />
        </div>
        <div className="card panel">
          <div className="panel-head"><div><h3>Temperature anomaly</h3><p>−0.02°C in 2001 → +0.87°C in 2024 → +0.96°C in 2025</p></div><span className="chip chip-source">Observed · OWID</span></div>
          <ChartBox id="tempChart" type="line" options={chartOpts('°C')}
            data={{ labels: OFFLINE.temperatureAnomaly.map(d => d.year), datasets: [{ data: OFFLINE.temperatureAnomaly.map(d => d.anomalyC), borderColor: '#C94C4C', backgroundColor: 'rgba(201,76,76,.14)', fill: true, tension: .35, pointRadius: 2.5 }] }} />
        </div>
      </div>

      <SectionHead num="05 · How It Works" title="Understand. Discover. Protect." />
      <div className="steps">
        {[['01', 'Detect the risk', 'Choose species + habitat only. Detector AI automatically fills the climate pressures from actual data, scores seven ecological stresses, then an external AI model validates and explains the grounded result.'],
          ['02', 'Discover the refuge', 'Alternative Finder ranks safer Nepal habitats under the same AI auto-filled scenario and compares them side by side on the real Nepal map.'],
          ['03', 'Protect the wild', 'Ranger actions, a multimodal bilingual Assistant (image, video, text) and a printable handout turn the scenario projection into a field-ready plan.']]
          .map(([n, t, p]) => <div className="card step" key={n}><div className="step-num">{n}</div><h3>{t}</h3><p>{p}</p></div>)}
      </div>
      <div className="story-band">
        <div className="card story">
          <span className="eyebrow">Why it matters</span>
          <h3>Habitat moves uphill. Species cannot always follow.</h3>
          <p>Warming compresses cool bamboo forest in Langtang while eastern refuges like Makalu Barun stay suitable longer. Wild Escape makes that shift visible before it becomes irreversible.</p>
          <a className="btn" style={{ background: '#fff', color: '#103A5C' }} href="#/alternatives">Find the refuge</a>
        </div>
        <div className="card panel">
          <span className="eyebrow">Honest by design</span>
          <h3 style={{ margin: '10px 0' }}>Observed, derived, projection — labelled.</h3>
          <p style={{ color: 'var(--muted)', margin: 0 }}>GBIF records are not population. Match % is not survival probability. Pending datasets (WDPA, ICIMOD, WorldClim) are marked unavailable, never invented.</p>
          <p style={{ marginTop: 14 }}><a href="#/methodology">Read methodology &amp; datasets</a></p>
        </div>
      </div>
    </div>
  );
}

function Detector({ state, setState, analyze, busy, toast }) {
  const r = state.result, alt = state.alternatives[0];
  const autoPreview = (r && r.autoScenario) || detector.autoScenario(state.species, state.habitat);
  return (
    <div className="fade-in">
      <div className="page-head">
        <div className="eyebrow">Detector AI model via external API · Climate scenario projection based on actual data</div>
        <h1>Habitat Detector</h1>
        <p className="lede">Seven ecological stresses and hard limits compute the grounded risk score from actual data; an external AI model then analyses that exact result — drivers, refuge rationale, ranger actions and uncertainty.</p>
      </div>
      <div className="detector-grid">
        <div>
          <section className="card detector-step">
            <div className="num-label">01 · Species</div><h2>Choose the species</h2>
            <p className="sub">Prototype climate tolerances from curated IUCN/DNPWC profiles.</p>
            <div className="pick-grid">
              {OFFLINE.species.map(s => (
                <button type="button" key={s.name} className={'pick' + (state.species === s.name ? ' selected' : '')}
                  onClick={() => setState({ species: s.name })} aria-pressed={state.species === s.name}>
                  <img src={SPECIES_IMG[s.name]} alt={s.name} />
                  <span className="check"><Icon name="check" size={14} /></span>
                  <div><strong>{s.name}</strong><small>{s.iucnStatus} · {fmt(s.gbifNepalRecords)} GBIF records</small></div>
                </button>
              ))}
            </div>
          </section>
          <section className="card detector-step">
            <div className="num-label">02 · Habitat</div><h2>Choose the habitat</h2>
            <p className="sub">Thirteen Nepal protected-area profiles, Terai to high Himalaya.</p>
            <div className="hab-pick-grid">
              {OFFLINE.habitats.map(h => (
                <button type="button" key={h.name} className={'hab-pick' + (state.habitat === h.name ? ' selected' : '')}
                  onClick={() => setState({ habitat: h.name })} aria-pressed={state.habitat === h.name}>
                  <strong>{h.name}</strong><small>{h.region} · {fmt(h.elevationM)} m</small>
                </button>
              ))}
            </div>
          </section>
          {(()=>{ const occ=occFor(state.species,state.habitat); return occ
            ? <div className="callout" style={{marginBottom:16}}><strong>{OCC_LABEL[occ.category]}:</strong> {state.species} in {state.habitat}. {occ.note} <a href={occ.source_url} target="_blank" rel="noreferrer">Evidence source</a> (verified {occ.verification_date}).{occ.category==='potential_not_confirmed'?' This is NOT confirmed presence.':''}</div>
            : <div className="callout" style={{marginBottom:16,borderColor:'var(--critical)'}}><strong>Not documented:</strong> Distribution information not sufficiently verified for {state.species} in {state.habitat}. This combination is not a confirmed resident population — result is a hypothetical climate-suitability projection only.</div>; })()}
          <section className="card detector-step">
            <div className="num-label">03 · AI Auto-Filled Scenario</div><h2>AI fills the pressures for you</h2>
            <p className="sub">No custom sliders to manage. Detector AI automatically fills each future pressure from actual species, habitat, occurrence and national evidence data. Every value is a <strong>Projection</strong>; its basis is labelled Observed or Derived. Projected — not an observed future or forecast.</p>
            <AutoScenarioTable auto={autoPreview} />
            <button type="button" className="btn btn-primary" style={{ width: '100%', marginTop: 22, padding: 15 }}
              disabled={busy} onClick={() => analyze(true)}>
              <Icon name="detector" /> {busy ? 'AI filling scenario + analysing…' : 'Analyze with Detector AI'}
            </button>
          </section>
        </div>
        <aside className="card result-panel" aria-live="polite">
          <div className="panel-head"><h3>Risk verdict</h3><span className="chip chip-source">AI auto-filled projection</span></div>
          {r ? (<>
            <div className="ring-wrap">
              <RiskRing score={r.riskScore} status={r.status} />
              <div>
                <span className={statusClass(r.status)}>{r.status}</span>
                <div className="result-title">{state.species} in {state.habitat.replace(' National Park', ' NP')}</div>
                <p className="result-explain">{r.explanation}</p>
              </div>
            </div>
            {r.current && (
              <div className="climate-compare">
                <div className="climate-box"><h4>Current climate</h4>
                  <div className="row"><span>Temperature</span><strong>{r.current.tempC}°C</strong></div>
                  <div className="row"><span>Rainfall</span><strong>{fmt(r.current.rainMm)} mm</strong></div>
                  <div className="row"><span>Forest cover</span><strong>{r.current.forestPct}%</strong></div></div>
                <div className="climate-box future"><h4>Projected future scenario</h4>
                  <div className="row"><span>Temperature</span><strong>{r.futureTempC}°C</strong></div>
                  <div className="row"><span>Rainfall</span><strong>{fmt(r.futureRainMm)} mm</strong></div>
                  <div className="row"><span>Forest cover</span><strong>{r.futureForestPct}%</strong></div></div>
              </div>
            )}
            <h3 style={{ fontSize: 19, marginBottom: 12 }}>Stress breakdown</h3>
            <StressBars items={r.stressBreakdown} />
            <div className="ai-analysis">
              <div className="panel-head"><h3 style={{ fontSize: 19, margin: 0 }}>AI model analysis</h3><span className="chip chip-source">External AI API</span></div>
              {busy ? <p className="ai-loading">AI model validating the auto-filled scenario and analysing the grounded detector result…</p>
              : r.aiAnalysis ? (<>
                <p>{r.aiAnalysis.summary}</p>
                <h4>Key drivers</h4>
                <ul className="action-list">{(r.aiAnalysis.drivers || []).map(d => <li key={d}><Icon name="shield" size={18} /><span>{d}</span></li>)}</ul>
                <h4>Alternative refuge rationale</h4><p>{r.aiAnalysis.alternative_rationale}</p>
                <h4>AI ranger actions</h4>
                <ul className="action-list">{(r.aiAnalysis.ranger_actions || []).map(d => <li key={d}><Icon name="check" size={18} /><span>{d}</span></li>)}</ul>
                <p className="ai-uncertainty"><strong>Uncertainty:</strong> {r.aiAnalysis.uncertainty}</p>
                {r.actualData && (<div className="actual-data">
                  <h4>Actual data used by Detector AI</h4>
                  <div className="row"><span>Species status</span><strong>{r.actualData.species.iucn_assessment || r.actualData.species.iucn_status || '—'}</strong></div>
                  <div className="row"><span>Nepal population</span><strong>{r.actualData.species.nepal_population || 'No reliable census'}</strong></div>
                  <div className="row"><span>Habitat</span><strong>{[r.actualData.habitat.category, r.actualData.habitat.area_km2 ? fmt(r.actualData.habitat.area_km2) + ' km²' : '', r.actualData.habitat.established ? 'est. ' + r.actualData.habitat.established : ''].filter(Boolean).join(' · ') || r.actualData.habitat.name}</strong></div>
                  {r.actualData.daily && <div className="row"><span>Daily actual data</span><strong>{String(r.actualData.daily.fetched_at).slice(0, 10)} · {r.actualData.daily.source}</strong></div>}
                  <small>{r.actualData.species.source}. {r.actualData.habitat.source}.</small>
                </div>)}
              </>) : <p className="ai-unavailable">{r.aiAnalysisMessage || 'AI analysis unavailable right now. The ecological risk score is still shown; no AI explanation was invented. Press Analyze with Detector AI to retry.'}</p>}
            </div>
            <h3 style={{ fontSize: 19, margin: '20px 0 4px' }}>Ranger actions</h3>
            <ul className="action-list">
              {r.actions.map(a => <li key={a}><Icon name="shield" size={18} /><span>{a}</span></li>)}
            </ul>
            {alt && (
              <div className="alt-highlight">
                <img src={habImg(alt.habitat)} alt={alt.habitat} />
                <div><small>Top alternative refuge</small><strong>{alt.habitat}</strong><small>{alt.status} · risk {alt.riskScore}/100</small></div>
                <span className="match">{alt.matchPct}%</span>
              </div>
            )}
            <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
              <a className="btn btn-navy btn-sm" href="#/alternatives">All alternatives</a>
              <a className="btn btn-ghost btn-sm" href="#/report">Ranger report</a>
              <a className="btn btn-ghost btn-sm" href="#/assistant">Ask Assistant</a>
            </div>
            <p style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 14 }}>Source: {state.resultSource}. Match % is a prototype suitability ranking, not survival probability.</p>
          </>) : <div className="empty-state"><h3>No prediction yet</h3><p>Select a species and habitat, then press Analyze with Detector AI. No result, top refuge or prediction context is shown by default.</p></div>}
        </aside>
      </div>
    </div>
  );
}

function Alternatives({ state, setState, go }) {
  const alts = state.alternatives.slice(0, 4);
  const current = state.result;
  if (!current) return (<div className="fade-in"><div className="page-head"><div className="eyebrow">Alternative Finder</div><h1>Discover the Refuge</h1></div><div className="empty-state"><h3>No prediction yet</h3><p>Run Detector AI first — alternative refuges are shown only after you ask for a prediction.</p><p><a className="btn btn-primary" href="#/detector">Open Detector</a></p></div></div>);
  return (
    <div className="fade-in">
      <div className="page-head">
        <div className="eyebrow">Alternative Finder · Same scenario</div>
        <h1>Discover the Refuge</h1>
        <p className="lede">Documented/corridor/potential habitats only (labelled by evidence) for {state.species} under the identical AI auto-filled climate scenario that makes {state.habitat} {current ? current.status + ' (' + current.riskScore + '/100)' : 'stressed'}.</p>
      </div>
      {alts.some(a => a.status === 'CRITICAL') && (
        <div className="callout" style={{ marginBottom: 18 }}><strong>Read honestly:</strong> only refuges marked SAFE are safe under this scenario — lower-ranked habitats can still be CRITICAL, shown red so the ranking never oversells them.</div>
      )}
      <div className="alt-grid">
        {alts.map((a, i) => (
          <article className="card alt-card" key={a.habitat}>
            <img src={habImg(a.habitat, i)} alt={a.habitat} />
            <div className="alt-card-body">
              <span className="alt-rank">Refuge #{i + 1} · {a.region}</span>
              <h3>{a.habitat}</h3>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="match-big" style={{ color: a.status === 'SAFE' ? 'var(--safe)' : a.status === 'WARNING' ? 'var(--warning)' : 'var(--critical)' }}>{a.matchPct}% <small>match</small></span>
                <span className={statusClass(a.status)}>{a.status}</span>
              </div>
              <p>{a.explanation}</p>
              <div className="meta-row">
                <span className="chip">{fmt(a.elevationM)} m</span>
                <span className="chip">{fmt(a.areaKm2)} km²</span>
                {a.occurrenceCategory && <span className="chip">{OCC_LABEL[a.occurrenceCategory]}</span>}
              </div>
              <div style={{ display: 'flex', gap: 9, marginTop: 8 }}>
                <button type="button" className="btn btn-navy btn-sm" onClick={() => { setState({ habitat: a.habitat }); go('map'); }}>View on Map</button>
                <a className="btn btn-ghost btn-sm" href={'#/habitats/' + slug(a.habitat)}>Profile</a>
              </div>
            </div>
          </article>
        ))}
      </div>
      <SectionHead num="Comparison" title="Side by side, same AI auto-filled projection" sub="Risk and match computed from the same grounded ecological inputs for every habitat; Detector AI model analysis is on the Detector page." />
      <div className="card table-wrap">
        <table className="data">
          <thead><tr><th>Habitat</th><th>Region</th><th>Match</th><th>Risk</th><th>Status</th><th>Elevation</th><th>Area</th><th>Occurrence evidence</th></tr></thead>
          <tbody>
            {state.alternatives.map(a => (
              <tr key={a.habitat}>
                <td><strong>{a.habitat}</strong></td><td>{a.region}</td>
                <td><strong>{a.matchPct}%</strong></td><td>{a.riskScore}/100</td>
                <td><span className={statusClass(a.status)}>{a.status}</span></td>
                <td>{fmt(a.elevationM)} m</td><td>{fmt(a.areaKm2)} km²</td>
                <td>{a.occurrenceCategory ? OCC_LABEL[a.occurrenceCategory] : 'Not sufficiently verified'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="callout"><strong>Honest caveat:</strong> match % is a prototype suitability ranking (risk + known-habitat evidence + elevation fit), not a probability that the species survives or migrates there. Corridors, prey, bamboo and human conflict decide real outcomes.</div>
    </div>
  );
}

function MapPage({ state, setState }) {
  const [tab, setTab] = useState('data');
  const [layers, setLayers] = useState({ districts: true, provinces: false, gbif: true, risk: true });
  const [query, setQuery] = useState('');
  const mapRef = useRef(null), leafletRef = useRef(null), layerRefs = useRef({});
  const selected = OFFLINE.habitats.find(h => h.name === state.habitat) || OFFLINE.habitats[0];
  const risks = useMemo(() => {
    const out = {};
    if (!state.result) return out;
    OFFLINE.habitats.forEach(h => { try { out[h.name] = detector.predict(state.species, h.name, state.scenario); } catch (e) {} });
    return out;
  }, [state.species, JSON.stringify(state.scenario), !!state.result]);

  useEffect(() => {
    if (tab !== 'data' || !mapRef.current || leafletRef.current) return;
    const map = L.map(mapRef.current, { scrollWheelZoom: true });
    if (mapRef.current.clientWidth < 640) map.fitBounds([[26.3, 80.0], [30.5, 88.3]], { padding: [8, 8] });
    else map.setView([28.2, 84.1], 7);
    leafletRef.current = map;
    const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors · Boundaries: geoBoundaries · Occurrences: GBIF', maxZoom: 12, errorTileUrl: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22256%22 height=%22256%22%3E%3Crect width=%22256%22 height=%22256%22 fill=%22%23E8EFEA%22/%3E%3C/svg%3E'
    });
    tiles.on('tileerror', () => setTileMsg('Basemap tiles need internet — boundaries, GBIF points and risk markers still work without it.'));
    tiles.addTo(map);
    const addGeo = async (layer, style) => {
      try {
        const res = await api('/api/map/' + layer);
        const gj = await res.json();
        const l = L.geoJSON(gj, { style, pointToLayer: (f, latlng) => L.circleMarker(latlng, { radius: 2.6, color: '#1B6FA8', weight: .8, fillColor: '#7FC3E8', fillOpacity: .75 }) });
        layerRefs.current[layer] = l;
        const on = layer === 'occurrences' ? layers.gbif : layers[layer];
        if (on) {
          l.addTo(map);
          if (layer === 'occurrences' && layerRefs.current.gbifLocal && map.hasLayer(layerRefs.current.gbifLocal)) {
            map.removeLayer(layerRefs.current.gbifLocal);
          }
        }
      } catch (e) {
        if (layer === 'districts') {
          const l = L.geoJSON(DISTRICTS_SIMPLIFIED, { style });
          layerRefs.current[layer] = l;
          if (layers[layer]) l.addTo(map);
        }
      }
    };
    addGeo('districts', { color: '#82977A', weight: .7, fillColor: '#426B50', fillOpacity: .05 });
    addGeo('provinces', { color: '#103A5C', weight: 1.4, fillOpacity: 0 });
    addGeo('occurrences', {});
    const riskLayer = L.layerGroup();
    OFFLINE.habitats.filter(h=>occFor(state.species,h.name)).forEach(h => {
      const r = risks[h.name];
      const color = !r ? '#68737D' : r.status === 'CRITICAL' ? '#C94C4C' : r.status === 'WARNING' ? '#D99A32' : '#347A58';
      L.circleMarker([h.lat, h.lon], { radius: h.name === state.habitat ? 13 : 10, color: '#fff', weight: 2.5, fillColor: color, fillOpacity: .95 })
        .bindPopup('<strong>' + h.name + '</strong><br>' + h.region + ' · ' + fmt(h.elevationM) + ' m<br>' +
          (r ? state.species + ': <strong>' + r.status + ' ' + r.riskScore + '/100</strong> (projected scenario)' : ''))
        .on('click', () => setState({ habitat: h.name }))
        .bindTooltip(h.name.replace(' National Park', ' NP'), { permanent: h.name === state.habitat, direction: 'top', offset: [0, -12], className: 'map-selected-label' })
        .addTo(riskLayer);
    });
    layerRefs.current.risk = riskLayer;
    if (layers.risk) riskLayer.addTo(map);
    const pts = L.layerGroup(OFFLINE.speciesPoints.map(p =>
      L.circleMarker([p[0], p[1]], { radius: 2.4, color: '#1B6FA8', weight: .6, fillColor: '#7FC3E8', fillOpacity: .7 })));
    layerRefs.current.gbifLocal = pts;
    if (layers.gbif && !layerRefs.current.occurrences) pts.addTo(map);
    return () => { map.remove(); leafletRef.current = null; layerRefs.current = {}; };
  }, [tab]);

  useEffect(() => {
    const map = leafletRef.current; if (!map) return;
    Object.entries({ districts: 'districts', provinces: 'provinces', risk: 'risk' }).forEach(([key, ref]) => {
      const l = layerRefs.current[ref]; if (!l) return;
      if (layers[key] && !map.hasLayer(l)) l.addTo(map);
      if (!layers[key] && map.hasLayer(l)) map.removeLayer(l);
    });
    const occ = layerRefs.current.occurrences, local = layerRefs.current.gbifLocal;
    if (layers.gbif) { if (occ && !map.hasLayer(occ)) occ.addTo(map); else if (!occ && local && !map.hasLayer(local)) local.addTo(map); }
    else { if (occ && map.hasLayer(occ)) map.removeLayer(occ); if (local && map.hasLayer(local)) map.removeLayer(local); }
  }, [layers]);

  const [searchMsg, setSearchMsg] = useState('');
  const [tileMsg, setTileMsg] = useState('');
  const searchHabitat = () => {
    const hit = OFFLINE.habitats.find(h => h.name.toLowerCase().includes(query.trim().toLowerCase()));
    if (hit && query.trim()) {
      setSearchMsg('');
      setState({ habitat: hit.name });
      if (leafletRef.current) leafletRef.current.flyTo([hit.lat, hit.lon], 9);
    } else {
      setSearchMsg('No habitat matches "' + query + '" — try Langtang, Chitwan or Makalu.');
    }
  };
  const r = risks[selected.name];
  const googleSrc = 'https://www.google.com/maps?q=' + encodeURIComponent(selected.name + ', Nepal') +
    '&ll=' + selected.lat + ',' + selected.lon + '&z=10&output=embed';
  return (
    <div className="fade-in">
      <div className="page-head">
        <div className="eyebrow">Interactive Nepal Map · Real boundaries</div>
        <h1>Nepal, mapped honestly</h1>
        <p className="lede">Real geoBoundaries outline, 75 districts, 7 provinces, 1,142 GBIF occurrence points and habitat risk markers for {state.species}. Google Maps adds roads and terrain context.</p>
      </div>
      <div className="map-layout">
        <div className="card map-card">
          <div className="map-toolbar">
            <div className="seg" role="tablist" aria-label="Map type">
              <button type="button" className={tab === 'data' ? 'active' : ''} onClick={() => setTab('data')}>Data Map</button>
              <button type="button" className={tab === 'google' ? 'active' : ''} onClick={() => setTab('google')}>Google Maps</button>
            </div>
            {tab === 'data' && [['districts', '75 Districts'], ['provinces', 'Provinces'], ['gbif', 'GBIF points'], ['risk', 'Risk markers']].map(([k, label]) => (
              <button type="button" key={k} className={'layer-chip' + (layers[k] ? ' on' : '')}
                onClick={() => setLayers({ ...layers, [k]: !layers[k] })} aria-pressed={layers[k]}>{label}</button>
            ))}
            <span style={{ flex: 1 }} />
            <input type="search" placeholder="Search habitat…" value={query} style={{ width: 190, padding: '8px 13px', borderRadius: 999 }}
              onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && searchHabitat()} aria-label="Search habitat" />
            <button type="button" className="btn btn-ghost btn-sm" onClick={searchHabitat}>Find</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { const m = leafletRef.current; if (!m) return; if (m.getSize().x < 640) m.fitBounds([[26.3, 80.0], [30.5, 88.3]], { padding: [8, 8] }); else m.setView([28.2, 84.1], 7); }}>Reset view</button>
          </div>
          {searchMsg && <p role="status" style={{ margin: '0 16px 10px', color: 'var(--critical)', fontWeight: 600, fontSize: 13.5 }}>{searchMsg}</p>}
          {tab === 'data'
            ? <div id="leafletMap" ref={mapRef} role="application" aria-label="Interactive map of Nepal" />
            : (window.__WE_PREVIEW__
              ? <div className="map-placeholder"><div><h3 style={{ fontFamily: 'var(--serif)', fontWeight: 400, fontSize: 24 }}>Google Maps — {selected.name}</h3>
                  <p>Live Google embed loads in the full app.<br />Data Map tab works fully here.</p></div></div>
              : <iframe className="google-frame" title={'Google Maps — ' + selected.name} loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade" allowFullScreen src={googleSrc} />)}
          <div className="legend">
            <span><i style={{ background: '#347A58' }} />SAFE habitat</span>
            <span><i style={{ background: '#D99A32' }} />WARNING</span>
            <span><i style={{ background: '#C94C4C' }} />CRITICAL</span>
            <span><i style={{ background: '#7FC3E8' }} />GBIF occurrence record</span>
            <span>Risk = climate scenario projection based on actual data for {state.species} (projected, not observed)</span>
            {tileMsg && <span role="status">{tileMsg}</span>}
            {tab === 'google' && <a href={'https://www.google.com/maps/search/' + encodeURIComponent(selected.name + ', Nepal')} target="_blank" rel="noreferrer">Open in Google Maps</a>}
          </div>
        </div>
        <aside className="card map-side">
          <span className="chip chip-source">{selected.region}</span>
          <img src={habImg(selected.name)} alt={selected.name} style={{ marginTop: 13 }} />
          <h3>{selected.name}</h3>
          {r && <p style={{ margin: '4px 0 12px' }}><span className={statusClass(r.status)}>{r.status} · {r.riskScore}/100</span></p>}
          <div className="kv"><span>Elevation</span><strong>{fmt(selected.elevationM)} m</strong></div>
          <div className="kv"><span>Mean temperature</span><strong>{selected.meanTempC}°C</strong></div>
          <div className="kv"><span>Rainfall</span><strong>{fmt(selected.rainfallMm)} mm/yr</strong></div>
          <div className="kv"><span>Forest cover</span><strong>{selected.forestCoverPct}%</strong></div>
          <div className="kv"><span>Area</span><strong>{fmt(selected.areaKm2)} km²</strong></div>
          <div className="kv"><span>Coordinates</span><strong>{selected.lat}, {selected.lon}</strong></div>
          <div style={{ display: 'flex', gap: 9, marginTop: 16, flexWrap: 'wrap' }}>
            <a className="btn btn-primary btn-sm" href="#/detector">Run Detector here</a>
            <a className="btn btn-ghost btn-sm" href={'#/habitats/' + slug(selected.name)}>Full profile</a>
          </div>
          <p style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 14 }}>GBIF points are historical occurrence records, not live animal locations. Google tab is context only; Wild Escape layers live on the Data Map.</p>
        </aside>
      </div>
    </div>
  );
}

function SpeciesExplorer({ state, setState, go }) {
  const [q, setQ] = useState(''), [filter, setFilter] = useState('All');
  const list = OFFLINE.species.filter(s =>
    (filter === 'All' || s.iucnStatus === filter) &&
    (s.name + s.scientificName).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="fade-in">
      <div className="page-head"><div className="eyebrow">Species Explorer · IUCN &amp; GBIF</div>
        <h1>Six focal species</h1>
        <p className="lede">Researched IUCN status, Nepal censuses, diet, threats and real GBIF record counts — prototype tolerances labelled separately.</p></div>
      <div className="toolbar">
        <div className="grow"><input type="search" placeholder="Search species…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search species" /></div>
        <Dropdown label="Filter by IUCN status" value={filter} options={['All','Critically Endangered','Endangered','Vulnerable']} onChange={setFilter} />
      </div>
      {list.length ? <div className="explorer-grid">
        {list.map(s => (
          <article className="card explorer-card" key={s.name}>
            <img src={SPECIES_IMG[s.name]} alt={s.name} />
            <div className="explorer-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3>{s.name}</h3><span className={'iucn' + (s.iucnStatus === 'Vulnerable' ? ' vu' : '')}>{s.iucnStatus}</span>
              </div>
              <span className="sci">{s.scientificName}</span>
              <p>{s.description}</p>
              <div className="meta-row">
                <span className="chip">{fmt(s.gbifNepalRecords)} GBIF records</span>
                <span className="chip">{fmt(s.elevMinM)}–{fmt(s.elevMaxM)} m</span>
                <span className="chip">{s.tempMinC}–{s.tempMaxC}°C</span>
              </div>
              <div style={{ display: 'flex', gap: 9 }}>
                <a className="btn btn-navy btn-sm" href={'#/species/' + slug(s.name)}>Profile</a>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setState({ species: s.name }); go('detector'); }}>Run Detector</button>
              </div>
            </div>
          </article>
        ))}
      </div> : <div className="empty-state"><h3>No species match</h3><p>Try a different search or IUCN filter.</p></div>}
    </div>
  );
}
function SpeciesDetail({ name, state, setState, go }) {
  const s = OFFLINE.species.find(x => slug(x.name) === name);
  if (!s) return (<div className="fade-in"><div className="empty-state"><h3>Species not found</h3>
    <p>No focal species matches "{name}".</p><p><a href="#/species">Back to Species Explorer</a></p></div></div>);
  return (
    <div className="fade-in">
      <div className="detail-hero">
        <img src={SPECIES_IMG[s.name]} alt={s.name} />
        <div className="detail-hero-body">
          <span className={'iucn' + (s.iucnStatus === 'Vulnerable' ? ' vu' : '')}>{s.iucnStatus} · IUCN</span>
          <h1>{s.name}</h1>
          <p><em>{s.scientificName}</em> — {s.description}</p>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card panel">
          <h3>Climate tolerance profile</h3>
          <p style={{ color: 'var(--muted)' }}>Prototype model inputs, labelled honestly — not official measurements.</p>
          <div className="spec-grid">
            {[['Temperature range', s.tempMinC + '–' + s.tempMaxC + '°C'], ['Elevation range', fmt(s.elevMinM) + '–' + fmt(s.elevMaxM) + ' m'],
              ['Minimum rainfall', fmt(s.rainMinMm) + ' mm/yr'], ['Minimum forest', s.forestMinPct + '%'],
              ['Water need', s.waterNeed + '/100'], ['Heat sensitivity', s.heatSensitivity + '×'],
              ['GBIF Nepal records', fmt(s.gbifNepalRecords)], ['Known habitats', s.knownHabitats.length]]
              .map(([k, v]) => <div className="spec" key={k}><small>{k}</small><strong>{v}</strong></div>)}
          </div>
          <h3 style={{ marginTop: 22 }}>Main threats</h3><p style={{ color: 'var(--muted)' }}>{s.mainThreats}</p>
          <h3>Conservation action</h3><p style={{ color: 'var(--muted)' }}>{s.conservationAction}</p>
          {s.research && <>
            <h3 style={{ marginTop: 22 }}>Researched facts <span className="chip chip-source">IUCN · DNPWC · WWF</span></h3>
            <div className="spec-grid" style={{ marginTop: 12 }}>
              {[['IUCN assessment', s.research.iucnAssessment], ['Nepal population', s.research.nepalPopulation],
                ['Global population', s.research.globalPopulation], ['Nepal distribution', s.research.nepalDistribution],
                ['Elevation (researched)', s.research.elevationNote], ['Habitat type', s.research.habitatType],
                ['Diet', s.research.diet], ['Size / weight', s.research.sizeWeight], ['Lifespan (wild)', s.research.lifespan],
                ['Climate sensitivity', s.research.climateSensitivity]]
                .map(([k, v]) => <div className="spec" key={k}><small>{k}</small><strong style={{ fontSize: 13.5, lineHeight: 1.45 }}>{v}</strong></div>)}
            </div>
            <p style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 12 }}>Sources (accessed 2026-12-20): {s.research.sources.map(u => <span key={u}><a href={u} target="_blank" rel="noreferrer">{new URL(u).hostname}</a>{' · '}</span>)}full citations in docs/DATA_SOURCES.md. Detector tolerances above remain prototype model inputs, separate from these observed facts.</p>
          </>}
        </div>
        <aside className="card panel">
          <h3>Verified distribution</h3>
          <p style={{color:'var(--muted)',fontSize:12.5}}>Only locations with reliable scientific/official records. Potential/historical/corridor shown separately — never as confirmed presence.</p>
          <OccurrenceGroups records={(OFFLINE.occurrence||[]).filter(o=>o.species===s.name)} linkKey="habitat" />
          <button type="button" className="btn btn-primary" style={{ width: '100%' }}
            onClick={() => { setState({ species: s.name }); go('detector'); }}>Run Detector for {s.name}</button>
          <p style={{ color: 'var(--muted)', fontSize: 12.5 }}>GBIF records are historical occurrence evidence, not population size.</p>
        </aside>
      </div>
    </div>
  );
}
function HabitatExplorer({ state, setState, go }) {
  const [q, setQ] = useState(''), [region, setRegion] = useState('All regions');
  const regions = ['All regions', ...new Set(OFFLINE.habitats.map(h => h.region))];
  const list = OFFLINE.habitats.filter(h =>
    (region === 'All regions' || h.region === region) && h.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="fade-in">
      <div className="page-head"><div className="eyebrow">Habitat Explorer · 13 profiles</div>
        <h1>Nepal's protected habitats</h1>
        <p className="lede">Official category, area, established year, elevation range, key species and management — DNPWC/UNESCO/NTNC sourced.</p></div>
      <div className="toolbar">
        <div className="grow"><input type="search" placeholder="Search habitats…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search habitats" /></div>
        <Dropdown label="Filter by region" value={region} options={regions} onChange={setRegion} />
      </div>
      {list.length ? <div className="explorer-grid">
        {list.map((h, i) => (
          <article className="card explorer-card" key={h.name}>
            <img src={habImg(h.name, i)} alt={h.name} />
            <div className="explorer-body">
              <span className="chip chip-source" style={{ alignSelf: 'flex-start' }}>{h.region}</span>
              <h3>{h.name}</h3>
              <div className="meta-row">
                <span className="chip">{fmt(h.elevationM)} m</span><span className="chip">{h.meanTempC}°C</span>
                <span className="chip">{fmt(h.rainfallMm)} mm</span><span className="chip">{h.forestCoverPct}% forest</span>
                <span className="chip">{fmt(h.areaKm2)} km²</span>
              </div>
              <div style={{ display: 'flex', gap: 9, marginTop: 'auto' }}>
                <a className="btn btn-navy btn-sm" href={'#/habitats/' + slug(h.name)}>Profile</a>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setState({ habitat: h.name }); go('detector'); }}>Run Detector</button>
              </div>
            </div>
          </article>
        ))}
      </div> : <div className="empty-state"><h3>No habitats match</h3><p>Try another region or search.</p></div>}
    </div>
  );
}
function HabitatDetail({ name, state, setState, go }) {
  const h = OFFLINE.habitats.find(x => slug(x.name) === name);
  if (!h) return (<div className="fade-in"><div className="empty-state"><h3>Habitat not found</h3>
    <p>No protected habitat matches "{name}".</p><p><a href="#/habitats">Back to Habitat Explorer</a></p></div></div>);
  const speciesHere = OFFLINE.species.filter(s => s.knownHabitats.includes(h.name));
  let risk = null;
  if (state.result && state.habitat === h.name) { try { risk = detector.predict(state.species, h.name, state.scenario); } catch (e) {} }
  return (
    <div className="fade-in">
      <div className="detail-hero">
        <img src={habImg(h.name)} alt={h.name} />
        <div className="detail-hero-body">
          <span className="chip" style={{ background: 'rgba(255,255,255,.94)', color: '#103A5C', border: 'none' }}>{h.region}</span>
          <h1>{h.name}</h1>
          <p>{fmt(h.elevationM)} m · {h.meanTempC}°C mean · {fmt(h.rainfallMm)} mm rainfall · {h.forestCoverPct}% forest cover · {fmt(h.areaKm2)} km²</p>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card panel">
          <h3>Habitat profile</h3>
          <div className="spec-grid" style={{ marginTop: 14 }}>
            {[['Elevation', fmt(h.elevationM) + ' m'], ['Mean temperature', h.meanTempC + '°C'],
              ['Rainfall', fmt(h.rainfallMm) + ' mm/yr'], ['Forest cover', h.forestCoverPct + '%'],
              ['Water score', h.waterScore + '/100'], ['Area', fmt(h.areaKm2) + ' km²'],
              ['Fire risk (prototype)', h.fireRisk + '/100'], ['Flood risk (prototype)', h.floodRisk + '/100'],
              ['Encroachment (prototype)', h.encroachment + '/100'], ['Coordinates', h.lat + ', ' + h.lon]]
              .map(([k, v]) => <div className="spec" key={k}><small>{k}</small><strong>{v}</strong></div>)}
          </div>
          <h3 style={{ marginTop: 22 }}>Documented focal species here</h3>
          <p style={{color:'var(--muted)',fontSize:12.5}}>Only animals with reliable records in this protected area, grouped by evidence category.</p>
          <OccurrenceGroups records={(OFFLINE.occurrence||[]).filter(o=>o.habitat===h.name)} linkKey="species" />
          {h.research && <>
            <h3 style={{ marginTop: 22 }}>Researched profile <span className="chip chip-source">DNPWC · UNESCO · NTNC</span></h3>
            <div className="spec-grid" style={{ marginTop: 12 }}>
              {[['Category', h.research.category], ['Established', h.research.established], ['Area (official)', h.research.areaNote],
                ['Elevation range', h.research.elevationRange], ['Districts', h.research.districts], ['Key species', h.research.keySpecies],
                ['Main threats', h.research.threats], ['Management', h.research.management], ['Climate note', h.research.climateNote]]
                .map(([k, v]) => <div className="spec" key={k}><small>{k}</small><strong style={{ fontSize: 13.5, lineHeight: 1.45 }}>{v}</strong></div>)}
            </div>
            <p style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 12 }}>Sources (accessed 2026-12-20): {h.research.sources.map(u => <span key={u}><a href={u} target="_blank" rel="noreferrer">{new URL(u).hostname}</a>{' · '}</span>)}full citations in docs/DATA_SOURCES.md. Temperature/rainfall/forest scores above are prototype model inputs; no authoritative park-wide climate normal is claimed.</p>
          </>}
        </div>
        <aside className="card panel">
          <h3>Detector result</h3>
          {risk ? <><p style={{ margin: '12px 0' }}><span className={statusClass(risk.status)}>{risk.status} · {risk.riskScore}/100</span></p><p style={{ color: 'var(--muted)' }}>{state.species} under +{state.scenario.tempRise}°C, {state.scenario.rainChange}% rain, {state.scenario.forestLoss}% forest loss (AI auto-filled projected scenario, not an observed future).</p></> : <p style={{ color: 'var(--muted)' }}>No prediction shown by default. Run Detector AI to see a result here.</p>}
          <button type="button" className="btn btn-primary" style={{ width: '100%', marginBottom: 10 }}
            onClick={() => { setState({ habitat: h.name }); go('detector'); }}>Run Detector here</button>
          <button type="button" className="btn btn-ghost" style={{ width: '100%' }}
            onClick={() => { setState({ habitat: h.name }); go('map'); }}>View on Nepal Map</button>
        </aside>
      </div>
    </div>
  );
}

const BOARD_PINS = [
  ['Langtang bamboo corridors under heat stress', 'Climate', 'Langtang National Park', 420], ['Makalu Barun: the eastern refuge', 'Refuge', 'Makalu Barun National Park', 380],
  ['Red panda sign survey, spring', 'Species', 'Red Panda', 300], ['Chitwan floodplain grassland', 'Habitat', 'Chitwan National Park', 460],
  ['Sagarmatha warming +0.22°C/decade', 'Climate', 'Sagarmatha National Park', 340], ['Tiger corridors of the Terai', 'Species', 'Bengal Tiger', 400],
  ['Kanchenjunga cloud forest', 'Habitat', 'Kanchenjunga Conservation Area', 440], ['Rhino recovery in Bardia', 'Species', 'Greater One-horned Rhino', 320],
  ['Annapurna rain shadow shift', 'Climate', 'Annapurna Conservation Area', 360], ['Snow leopard above 3,000 m', 'Species', 'Snow Leopard', 480],
  ['Gharial riverbanks of Chitwan', 'Species', 'Gharial', 310], ['Elephant migration routes', 'Species', 'Asian Elephant', 390],
  ['52,133 ha: reading tree-cover loss', 'Data', 'Langtang National Park', 330], ['GBIF points are not population', 'Data', 'Sagarmatha National Park', 300],
  ['Fire season patrol planning', 'Ranger', 'Bardia National Park', 350], ['Flood-ready ranger handouts', 'Ranger', 'Chitwan National Park', 370],
  ['Shuklaphanta grassland mosaic', 'Habitat', 'Shuklaphanta National Park', 410], ['Elevation squeeze explained', 'Climate', 'Makalu Barun National Park', 340],
  ['Bamboo flowering and panda food', 'Species', 'Red Panda', 430], ['Monsoon −30%: what breaks first', 'Climate', 'Kanchenjunga Conservation Area', 360],
  ['75 districts, one map', 'Data', 'Annapurna Conservation Area', 320], ['Corridor protection checklist', 'Ranger', 'Langtang National Park', 380],
  ['Match % vs risk score', 'Data', 'Makalu Barun National Park', 300], ['Eastern montane shift story', 'Refuge', 'Kanchenjunga Conservation Area', 450],
  ['Protect the wild: field notes', 'Ranger', 'Sagarmatha National Park', 400]
].map(([title, category, subject, height], i) => ({
  id: 'pin-' + i, title, category, height,
  img: SPECIES_IMG[subject] || habImg(subject, i),
  text: [
    'Field note: what the Detector scenario means on the ground here.',
    'Why this place matters for climate-resilient habitat planning.',
    'Evidence, honestly labelled — observed, derived or projection.',
    'A ranger-ready idea from the Wild Escape intelligence board.',
    'Corridors, elevation and monsoon shifts — the story in one pin.'
  ][i % 5] + ' (' + subject + ')'
}));
function Board({ state, setState, toast }) {
  const [q, setQ] = useState(''), [cat, setCat] = useState('All');
  const cats = ['All', 'Climate', 'Species', 'Habitat', 'Refuge', 'Data', 'Ranger', 'Saved'];
  const list = BOARD_PINS.filter(p =>
    (cat === 'All' || (cat === 'Saved' ? state.saved.includes(p.id) : p.category === cat)) &&
    p.title.toLowerCase().includes(q.toLowerCase()));
  const toggle = p => {
    const saved = state.saved.includes(p.id) ? state.saved.filter(id => id !== p.id) : [...state.saved, p.id];
    setState({ saved }); save('saved', saved);
    toast(state.saved.includes(p.id) ? 'Removed from saved' : 'Saved to your board');
  };
  return (
    <div className="fade-in">
      <div className="page-head"><div className="eyebrow">Discovery Board · {state.saved.length} saved</div>
        <h1>Field discoveries</h1>
        <p className="lede">Climate signals, species notes, refuges and ranger ideas — save the ones that matter for your pitch.</p></div>
      <div className="toolbar">
        <div className="grow"><input type="search" placeholder="Search discoveries…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search discoveries" /></div>
        {cats.map(c => <button type="button" key={c} className={'preset' + (cat === c ? ' active' : '')} onClick={() => setCat(c)}>{c}</button>)}
      </div>
      {list.length ? <div className="board">
        {list.map(p => (
          <article className="pin" key={p.id}>
            <img src={p.img} alt={p.title} style={{ height: p.height * 0.62 }} loading="lazy" />
            <div className="pin-body">
              <span className="chip chip-source">{p.category}</span>
              <h3 style={{ marginTop: 9 }}>{p.title}</h3><p>{p.text}</p>
              <div className="pin-foot">
                <small style={{ color: 'var(--muted)', fontWeight: 700 }}>Team Stallion</small>
                <button type="button" className={'save-btn' + (state.saved.includes(p.id) ? ' saved' : '')} onClick={() => toggle(p)}>
                  <Icon name="bookmark" size={14} /> {state.saved.includes(p.id) ? 'Saved' : 'Save'}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div> : <div className="empty-state"><h3>Nothing here yet</h3><p>{cat === 'Saved' ? 'Save a discovery and it will appear here.' : 'Try another search or category.'}</p></div>}
    </div>
  );
}

/* ---------- Assistant: multimodal. No local/canned answers. ---------- */
const ATTACH_MAX = 4;
const ATTACH_LIMITS = { image: 10 * 1024 * 1024, video: 50 * 1024 * 1024, text: 1 * 1024 * 1024 };
const ATTACH_LIMIT_LABEL = { image: '10 MB', video: '50 MB', text: '1 MB' };
const TEXT_EXTS = ['txt', 'md', 'csv', 'json'];
const fmtBytes = n => n >= 1024 * 1024 ? (n / 1024 / 1024).toFixed(1) + ' MB'
  : n >= 1024 ? Math.round(n / 1024) + ' KB' : n + ' B';
function attachmentKind(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  if (TEXT_EXTS.includes(ext) || file.type.startsWith('text/') || file.type === 'application/json') return 'text';
  return null;
}
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(new Error('Could not read file'));
    r.readAsDataURL(blob);
  });
}
async function compressImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i); i.onerror = reject; i.src = url;
    });
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob) throw new Error('Compression failed');
    return blob;
  } finally { URL.revokeObjectURL(url); }
}
async function fileToAttachment(file, kind) {
  let blob = file, name = file.name, mime = file.type || (kind === 'text' ? 'text/plain' : 'application/octet-stream');
  if (kind === 'image' && file.size > 2 * 1024 * 1024) {
    try {
      const small = await compressImage(file);
      if (small.size < file.size) {
        blob = small; mime = 'image/jpeg';
        name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
      }
    } catch (e) { /* keep original; it already passed the 10 MB limit */ }
  }
  return {
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 8),
    name, mime, kind, size: blob.size,
    previewUrl: kind === 'text' ? null : URL.createObjectURL(blob),
    dataBase64: await blobToBase64(blob)
  };
}
function AttachmentPreview({ a, onRemove }) {
  return (
    <div className={'attach-chip attach-' + a.kind}>
      {a.kind === 'image' && <img src={a.previewUrl} alt={a.name} />}
      {a.kind === 'video' && <video src={a.previewUrl} controls muted preload="metadata" aria-label={a.name} />}
      {a.kind === 'text' && <span className="attach-file-icon"><Icon name="file" size={20} /></span>}
      <span className="attach-meta"><strong title={a.name}>{a.name}</strong>
        <small>{a.kind} · {fmtBytes(a.size)}</small></span>
      {onRemove && (
        <button type="button" className="attach-remove" aria-label={'Remove ' + a.name} onClick={() => onRemove(a)}>
          <Icon name="x" size={14} />
        </button>
      )}
    </div>
  );
}
/* ---- Assistant markdown: parsed to React elements, never raw HTML ----
   Raw <br> becomes a line break; other HTML tags are stripped (paired
   strong/em/code/li/heading tags become their markdown equivalents) and
   all remaining text is rendered as React text nodes, so it is escaped.
   Links render only for http/https URLs, with rel="noopener noreferrer". */
const MD_BR = '\u0001';
function mdDecodeEntities(s) {
  return String(s).replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos|nbsp);/g, (m, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
    }
    return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }[e] || m;
  });
}
function mdPreprocess(src) {
  let s = String(src == null ? '' : src).replace(/\r\n?/g, '\n');
  s = s.replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<a\s[^>]*href\s*=\s*["'](https?:\/\/[^"'\s<>]+)["'][^>]*>([\s\S]*?)<\/a\s*>/gi,
    (m, url, label) => '[' + label.replace(/[[\]]/g, '') + '](' + url + ')');
  s = s.replace(/<(https?:\/\/[^>\s]+)>/gi, '$1');
  s = s.replace(/<br\s*\/?>/gi, MD_BR);
  s = s.replace(/<hr\s*\/?>/gi, '\n\n---\n\n');
  s = s.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi,
    (m, level, t) => '\n\n' + '#'.repeat(Number(level)) + ' ' + t.trim() + '\n\n');
  s = s.replace(/<\/tr\s*>/gi, '\n').replace(/<t[dh]\b[^>]*>/gi, ' | ').replace(/<\/t[dh]\s*>/gi, '');
  s = s.replace(/<li\b[^>]*>([\s\S]*?)<\/li\s*>/gi, '\n- $1');
  s = s.replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi, '**$2**');
  s = s.replace(/<(em|i)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi, '*$2*');
  s = s.replace(/<code\b[^>]*>([\s\S]*?)<\/code\s*>/gi, '`$1`');
  s = s.replace(/<(s|del)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi, '~~$2~~');
  s = s.replace(/<\/?(p|div|section|article|blockquote|ul|ol|table|thead|tbody|tr)\b[^>]*>/gi, '\n\n');
  s = s.replace(/<\/?[a-zA-Z][^>]*>/g, '');
  return s;
}
function mdSafeUrl(url) {
  try {
    const u = new URL(String(url || '').trim());
    return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : null;
  } catch (e) { return null; }
}
function mdParseLink(s, i) {
  let depth = 0, j = i;
  for (; j < s.length; j++) {
    if (s[j] === '\\') { j++; continue; }
    if (s[j] === '[') depth++;
    else if (s[j] === ']' && --depth === 0) break;
  }
  if (j >= s.length || s[j + 1] !== '(') return null;
  let pdepth = 0, k = j + 1;
  for (; k < s.length; k++) {
    if (s[k] === '\\') { k++; continue; }
    if (s[k] === '(') pdepth++;
    else if (s[k] === ')' && --pdepth === 0) break;
  }
  if (k >= s.length) return null;
  const inside = s.slice(j + 2, k).trim();
  const m = inside.match(/^<?([^\s<>]+)>?(?:\s+["'(][\s\S]*)?$/);
  if (!m) return null;
  return { label: s.slice(i + 1, j), url: m[1], end: k + 1 };
}
function mdFindClosing(s, from, delim) {
  let idx = s.indexOf(delim, from);
  while (idx !== -1) {
    const before = s[idx - 1], after = s[idx + delim.length] || '';
    const escaped = before === '\\';
    const flanking = before && !/\s/.test(before);
    const singleStarPartOfDouble = delim === '*' && (before === '*' || after === '*');
    const singleUnderPartOfDouble = delim === '_' && (before === '_' || after === '_');
    const underInsideWord = delim.includes('_') && /[A-Za-z0-9]/.test(after);
    if (!escaped && flanking && !singleStarPartOfDouble && !singleUnderPartOfDouble && !underInsideWord) return idx;
    idx = s.indexOf(delim, idx + 1);
  }
  return -1;
}
function renderInline(text, key) {
  const s = String(text == null ? '' : text);
  const out = [];
  let buf = '', i = 0, n = 0;
  const nextKey = () => key + '-' + (n++);
  const flush = () => { if (buf) { out.push(mdDecodeEntities(buf)); buf = ''; } };
  const push = node => { flush(); out.push(node); };
  while (i < s.length) {
    const ch = s[i];
    if (ch === MD_BR) { push(<br key={nextKey()} />); i++; continue; }
    if (ch === '\\' && i + 1 < s.length && '\\`*_[]()#+-.!|~<>'.includes(s[i + 1])) {
      buf += s[i + 1]; i += 2; continue;
    }
    if (ch === '`') {
      const run = s.slice(i).match(/^`+/)[0];
      const end = s.indexOf(run, i + run.length);
      if (end > i) {
        const code = s.slice(i + run.length, end).split(MD_BR).join('\n');
        push(<code className="md-code" key={nextKey()}>{mdDecodeEntities(code)}</code>);
        i = end + run.length; continue;
      }
    }
    if (ch === '!' && s[i + 1] === '[') {
      const link = mdParseLink(s, i + 1);
      if (link) {
        const safe = mdSafeUrl(link.url), nodeKey = nextKey();
        push(safe
          ? <a className="md-link" key={nodeKey} href={safe} target="_blank" rel="noopener noreferrer">{renderInline(link.label, nodeKey + 'x')}</a>
          : <span key={nodeKey}>{renderInline(link.label, nodeKey + 'x')}</span>);
        i = link.end; continue;
      }
    }
    if (ch === '[') {
      const link = mdParseLink(s, i);
      if (link) {
        const safe = mdSafeUrl(link.url);
        if (safe) {
          const nodeKey = nextKey();
          push(<a className="md-link" key={nodeKey} href={safe} target="_blank" rel="noopener noreferrer">{renderInline(link.label, nodeKey + 'x')}</a>);
        } else buf += link.label;
        i = link.end; continue;
      }
    }
    if ((s.startsWith('http://', i) || s.startsWith('https://', i)) &&
        (i === 0 || /[\s(]/.test(s[i - 1]))) {
      const m = s.slice(i).match(/^https?:\/\/[^\s<>()[\]{}"']+/);
      if (m) {
        const url = m[0].replace(/[.,;:!?]+$/, '');
        const safe = mdSafeUrl(url);
        if (safe) {
          push(<a className="md-link" key={nextKey()} href={safe} target="_blank" rel="noopener noreferrer">{url}</a>);
          i += url.length; continue;
        }
      }
    }
    const delim = ['***', '___', '**', '__', '~~', '*', '_'].find(d => s.startsWith(d, i));
    if (delim) {
      const prevOk = !delim.includes('_') || i === 0 || !/[A-Za-z0-9]/.test(s[i - 1]);
      const nextCh = s[i + delim.length] || '';
      if (prevOk && nextCh && !/\s/.test(nextCh)) {
        const end = mdFindClosing(s, i + delim.length, delim);
        if (end > i + delim.length) {
          const nodeKey = nextKey();
          const inner = renderInline(s.slice(i + delim.length, end), nodeKey + 'x');
          push(delim.length === 3
            ? <strong className="md-strong" key={nodeKey}><em>{inner}</em></strong>
            : (delim === '**' || delim === '__')
              ? <strong className="md-strong" key={nodeKey}>{inner}</strong>
              : delim === '~~'
                ? <del key={nodeKey}>{inner}</del>
                : <em key={nodeKey}>{inner}</em>);
          i = end + delim.length; continue;
        }
      }
    }
    buf += ch; i++;
  }
  flush();
  return out;
}
const MD_LIST_RE = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
const MD_HEADING_RE = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const MD_FENCE_RE = /^\s*(```+|~~~+)\s*([\w+-]*)\s*$/;
const MD_HR_RE = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;
const MD_QUOTE_RE = /^\s{0,3}>\s?(.*)$/;
const mdIsBlank = line => !String(line).trim();
function mdSplitRow(line) {
  let s = String(line).trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const cells = [];
  let cur = '', inCode = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '\\' && s[i + 1] === '|') { cur += '\\|'; i++; continue; }
    if (ch === '`') inCode = !inCode;
    if (ch === '|' && !inCode) { cells.push(cur); cur = ''; continue; }
    cur += ch;
  }
  cells.push(cur);
  return cells.map(c => c.trim());
}
function mdTableAlign(line) {
  if (!String(line).includes('-')) return null;
  const cells = mdSplitRow(line);
  if (!cells.length || !cells.every(c => /^:?-{1,}:?$/.test(c.replace(/\s/g, '')))) return null;
  return cells.map(c => {
    const t = c.replace(/\s/g, '');
    return t.startsWith(':') && t.endsWith(':') ? 'center' : t.endsWith(':') ? 'right' : 'left';
  });
}
function mdLooksTableRow(line) {
  const t = String(line).trim();
  return t.includes('|') && !mdTableAlign(t) && mdSplitRow(t).length >= 2;
}
function mdRenderTable(header, rows, aligns, key) {
  const cols = header.length;
  const cell = (text, idx, rowKey) => renderInline(text == null ? '' : text, rowKey + 'c' + idx);
  return (
    <div className="md-table-wrap" key={key} tabIndex={0} role="region" aria-label="Table, scroll sideways for more columns">
      <table className="md-table">
        <thead><tr>{header.map((h, idx) => (
          <th key={idx} scope="col" style={{ textAlign: (aligns && aligns[idx]) || 'left' }}>{cell(h, idx, key + 'h')}</th>
        ))}</tr></thead>
        <tbody>{rows.map((row, r) => (
          <tr key={r}>{Array.from({ length: cols }, (_, idx) => (
            <td key={idx} style={{ textAlign: (aligns && aligns[idx]) || 'left' }}>{cell(row[idx], idx, key + 'r' + r)}</td>
          ))}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}
function mdParseList(lines, start, key, depth) {
  const first = lines[start].match(MD_LIST_RE);
  const baseIndent = first[1].length;
  const ordered = /\d/.test(first[2]);
  const startNum = ordered ? parseInt(first[2], 10) : null;
  const items = [];
  let i = start;
  while (i < lines.length) {
    const m = lines[i].match(MD_LIST_RE);
    if (m && m[1].length === baseIndent && (/\d/.test(m[2]) === ordered)) {
      items.push({ text: m[3], children: [] }); i++; continue;
    }
    if (mdIsBlank(lines[i])) {
      let j = i + 1;
      while (j < lines.length && mdIsBlank(lines[j])) j++;
      const nm = j < lines.length ? lines[j].match(MD_LIST_RE) : null;
      if (nm && nm[1].length >= baseIndent && items.length) { i = j; continue; }
      break;
    }
    const indent = lines[i].match(/^\s*/)[0].length;
    if (items.length && indent > baseIndent) {
      items[items.length - 1].children.push(lines[i].slice(Math.min(indent, baseIndent + 2)));
      i++; continue;
    }
    break;
  }
  const Tag = ordered ? 'ol' : 'ul';
  const node = (
    <Tag className={'md-list ' + (ordered ? 'md-ol' : 'md-ul')} key={key}
      start={ordered && startNum !== 1 ? startNum : undefined}>
      {items.map((item, idx) => {
        const task = item.text.match(/^\[([ xX])\]\s+(.*)$/);
        const text = task ? task[2] : item.text;
        return (
          <li className="md-li" key={idx}>
            {task && <input type="checkbox" className="md-task" checked={task[1].toLowerCase() === 'x'}
              readOnly disabled aria-label={task[1].toLowerCase() === 'x' ? 'Done' : 'Not done'} />}
            {renderInline(text, key + 'i' + idx)}
            {item.children.length > 0 && renderMarkdownBlocks(item.children.join('\n'), key + 'c' + idx, depth + 1)}
          </li>
        );
      })}
    </Tag>
  );
  return { node, next: i };
}
function mdStartsBlock(lines, j) {
  const line = lines[j];
  if (MD_HEADING_RE.test(line) || MD_FENCE_RE.test(line) || MD_HR_RE.test(line) ||
      MD_QUOTE_RE.test(line) || MD_LIST_RE.test(line)) return true;
  return mdLooksTableRow(line) && j + 1 < lines.length && !!mdTableAlign(lines[j + 1]);
}
function renderMarkdownBlocks(src, key, depth) {
  const lines = String(src == null ? '' : src).split('\n');
  if (depth > 6) return [<p className="md-p" key={key}>{renderInline(lines.join(' '), key)}</p>];
  const blocks = [];
  let i = 0, n = 0;
  const nextKey = () => key + 'b' + (n++);
  while (i < lines.length) {
    const line = lines[i];
    if (mdIsBlank(line)) { i++; continue; }
    const fence = line.match(MD_FENCE_RE);
    if (fence) {
      const marker = fence[1][0], lang = fence[2];
      const body = [];
      i++;
      while (i < lines.length && !new RegExp('^\\s*' + (marker === '`' ? '```+' : '~~~+') + '\\s*$').test(lines[i])) {
        body.push(lines[i]); i++;
      }
      if (i < lines.length) i++;
      const nodeKey = nextKey();
      blocks.push(
        <div className="md-codeblock" key={nodeKey}>
          {lang && <span className="md-code-lang">{lang}</span>}
          <pre className="md-pre"><code>{mdDecodeEntities(body.join('\n').split(MD_BR).join('\n'))}</code></pre>
        </div>
      );
      continue;
    }
    const heading = line.match(MD_HEADING_RE);
    if (heading) {
      const level = Math.min(6, heading[1].length + 2);
      const Tag = 'h' + level, nodeKey = nextKey();
      blocks.push(<Tag className={'md-h md-h' + heading[1].length} key={nodeKey}>{renderInline(heading[2], nodeKey)}</Tag>);
      i++; continue;
    }
    if (i + 1 < lines.length && /^=+\s*$/.test(lines[i + 1]) && !line.includes('|')) {
      const nodeKey = nextKey();
      blocks.push(<h3 className="md-h md-h1" key={nodeKey}>{renderInline(line.trim(), nodeKey)}</h3>);
      i += 2; continue;
    }
    if (MD_HR_RE.test(line)) { blocks.push(<hr className="md-hr" key={nextKey()} />); i++; continue; }
    if (MD_QUOTE_RE.test(line)) {
      const quoted = [];
      while (i < lines.length && MD_QUOTE_RE.test(lines[i])) {
        quoted.push(lines[i].match(MD_QUOTE_RE)[1]); i++;
      }
      const nodeKey = nextKey();
      blocks.push(
        <blockquote className="md-blockquote" key={nodeKey}>
          {renderMarkdownBlocks(quoted.join('\n'), nodeKey, depth + 1)}
        </blockquote>
      );
      continue;
    }
    if (mdLooksTableRow(line) && i + 1 < lines.length && mdTableAlign(lines[i + 1])) {
      const header = mdSplitRow(line);
      const aligns = mdTableAlign(lines[i + 1]);
      const rows = [];
      i += 2;
      while (i < lines.length && !mdIsBlank(lines[i]) && lines[i].includes('|') &&
             !MD_HEADING_RE.test(lines[i]) && !(MD_LIST_RE.test(lines[i]) && !lines[i].trim().startsWith('|'))) {
        rows.push(mdSplitRow(lines[i])); i++;
      }
      blocks.push(mdRenderTable(header, rows, aligns, nextKey()));
      continue;
    }
    if (MD_LIST_RE.test(line)) {
      const parsed = mdParseList(lines, i, nextKey(), depth);
      blocks.push(parsed.node);
      i = parsed.next;
      continue;
    }
    if (mdLooksTableRow(line) && i + 1 < lines.length && mdLooksTableRow(lines[i + 1]) &&
        mdSplitRow(line).length === mdSplitRow(lines[i + 1]).length) {
      const header = mdSplitRow(line);
      const rows = [];
      i++;
      while (i < lines.length && mdLooksTableRow(lines[i]) && mdSplitRow(lines[i]).length === header.length) {
        rows.push(mdSplitRow(lines[i])); i++;
      }
      blocks.push(mdRenderTable(header, rows, null, nextKey()));
      continue;
    }
    const para = [line.replace(/\\\s*$/, '')];
    i++;
    while (i < lines.length && !mdIsBlank(lines[i]) && !mdStartsBlock(lines, i)) {
      para.push(lines[i].replace(/\\\s*$/, '')); i++;
    }
    const nodeKey = nextKey();
    blocks.push(
      <p className="md-p" key={nodeKey}>
        {para.map((l, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && <br />}
            {renderInline(l.trim(), nodeKey + 'l' + idx)}
          </React.Fragment>
        ))}
      </p>
    );
  }
  return blocks;
}
function MarkdownMessage({ text }) {
  return <div className="md">{renderMarkdownBlocks(mdPreprocess(text), 'm', 0)}</div>;
}

function Assistant({ state, toast }) {
  const [messages, setMessages] = useState([
    { role: 'bot', text: 'Namaste! I am the Wild Escape Assistant. Ask about species, habitats, forest loss or alternatives — or attach an image, video or text file. English, Roman Nepali or Devanagari.', greeting: true }
  ]);
  const [input, setInput] = useState(''), [busy, setBusy] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [attachError, setAttachError] = useState('');
  const [attachBusy, setAttachBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const scrollRef = useRef(null), fileRef = useRef(null), dragDepth = useRef(0);
  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [messages, busy]);


  const context = state.result
    ? state.species + ' in ' + state.habitat + ': ' + state.result.status + ' ' + state.result.riskScore + '/100. AI auto-filled scenario +' +
      state.scenario.tempRise + 'C, rain ' + state.scenario.rainChange + '%, forest loss ' + state.scenario.forestLoss + '%.' +
      (state.alternatives[0] ? ' Top alternative ' + state.alternatives[0].habitat + ' ' + state.alternatives[0].matchPct + '% ' + state.alternatives[0].status + '.' : '')
    : '';

  const addFiles = async fileList => {
    const files = [...(fileList || [])];
    if (!files.length) return;
    const errors = [];
    const room = ATTACH_MAX - attachments.length;
    if (room <= 0) errors.push('Maximum ' + ATTACH_MAX + ' attachments — remove one first.');
    const accepted = [];
    for (const file of files.slice(0, Math.max(0, room))) {
      const kind = attachmentKind(file);
      if (!kind) { errors.push('"' + file.name + '" is not supported — attach an image, a video, or a .txt/.md/.csv/.json text file.'); continue; }
      if (file.size > ATTACH_LIMITS[kind]) { errors.push('"' + file.name + '" is ' + fmtBytes(file.size) + ' — ' + kind + ' limit is ' + ATTACH_LIMIT_LABEL[kind] + '.'); continue; }
      accepted.push([file, kind]);
    }
    if (files.length > room && room > 0) errors.push('Only ' + room + ' more attachment' + (room === 1 ? '' : 's') + ' allowed (max ' + ATTACH_MAX + ') — extra files were skipped.');
    if (accepted.length) {
      setAttachBusy(true);
      try {
        const made = [];
        for (const [file, kind] of accepted) made.push(await fileToAttachment(file, kind));
        setAttachments(a => [...a, ...made].slice(0, ATTACH_MAX));
      } catch (e) { errors.push('Could not read that file — please try again.'); }
      setAttachBusy(false);
    }
    setAttachError(errors.join(' '));
    if (errors.length && toast) toast(errors[0]);
  };
  const removeAttachment = a => {
    if (a.previewUrl) URL.revokeObjectURL(a.previewUrl);
    setAttachments(list => list.filter(x => x.id !== a.id));
    setAttachError('');
  };

  const ask = async text => {
    const q = (text != null ? text : input).trim();
    if (busy || attachBusy || (!q && !attachments.length)) return;
    const sent = attachments;
    setInput(''); setAttachments([]); setAttachError(''); setBusy(true);
    const history = messages
      .filter(m => !m.greeting && (m.role === 'user' || m.role === 'bot'))
      .map(m => ({ role: m.role === 'bot' ? 'assistant' : 'user', content: m.text }));
    setMessages(m => [...m, { role: 'user', text: q, attachments: sent }]);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q, context, history,
          attachments: sent.map(a => ({ name: a.name, mime: a.mime, dataBase64: a.dataBase64 }))
        })
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.answer) {
        const err = new Error(d.error || ('HTTP ' + res.status));
        err.code = d.code || '';
        throw err;
      }
      setMessages(m => [...m, { role: 'bot', text: d.answer }]);
    } catch (e) {
      const lead = 'The Assistant is unavailable right now. Please try again in a moment.';
      setMessages(m => [...m, {
        role: 'error',
        text: lead + ' No answer was generated.',
        meta: 'Assistant unavailable'
      }]);
    }
    setBusy(false);
  };
  const suggestions = ['Why is this habitat critical?', 'red panda kina critical cha?', 'नेपालमा कति जङ्गल हरायो?',
    'Which alternative is best?', 'How does the model work?', 'What data sources do you use?'];
  return (
    <div className="fade-in">
      <div className="page-head"><div className="eyebrow">Assistant AI · Multimodal · Bilingual</div>
        <h1>Ask the wild</h1>
        <p className="lede">Answers are grounded in Wild Escape data. Prediction context is attached only after you run Detector AI. Attach an image, video or text file, in English, Roman Nepali or Devanagari.</p></div>
      <div className="assistant-grid">
        <div className={'card chat-card' + (dragging ? ' dragging' : '')}
          onDragEnter={e => { e.preventDefault(); dragDepth.current++; setDragging(true); }}
          onDragOver={e => e.preventDefault()}
          onDragLeave={() => { dragDepth.current--; if (dragDepth.current <= 0) { dragDepth.current = 0; setDragging(false); } }}
          onDrop={e => { e.preventDefault(); dragDepth.current = 0; setDragging(false); addFiles(e.dataTransfer.files); }}>
          {dragging && (
            <div className="drop-overlay" aria-hidden="true">
              <Icon name="paperclip" size={30} />
              <strong>Drop to attach</strong>
              <span>Image ≤10 MB · Video ≤50 MB · Text (.txt/.md/.csv/.json) ≤1 MB · max {ATTACH_MAX}</span>
            </div>
          )}
          <div className="chat-head"><h3>Wild Escape Assistant</h3></div>
          <div className="chat-scroll" ref={scrollRef}>
            {messages.map((m, i) => (
              <div className={'msg ' + m.role} key={i}>
                {m.role === 'error' && <span className="msg-error-head"><Icon name="alert" size={16} /> Assistant unavailable</span>}
                {m.text ? <MarkdownMessage text={m.text} />
                  : (m.attachments && m.attachments.length
                    ? <em className="msg-default-prompt">Analyze this attachment for Nepal conservation context</em> : '')}
                {m.attachments && m.attachments.length > 0 && (
                  <div className="msg-attachments">
                    {m.attachments.map(a => <AttachmentPreview key={a.id} a={a} />)}
                  </div>
                )}
                {m.meta && <span className="msg-meta">{m.meta}</span>}
              </div>
            ))}
            {busy && <div className="msg bot">Thinking…</div>}
          </div>
          <div className="suggest-row">
            {suggestions.map(s => <button type="button" className="suggest" key={s} disabled={busy} onClick={() => ask(s)}>{s}</button>)}
          </div>
          {attachments.length > 0 && (
            <div className="attach-tray" aria-label="Attachments ready to send">
              {attachments.map(a => <AttachmentPreview key={a.id} a={a} onRemove={removeAttachment} />)}
            </div>
          )}
          {attachError && <p className="attach-error" role="alert">{attachError}</p>}
          <form className="chat-input" onSubmit={e => { e.preventDefault(); ask(); }}>
            <input ref={fileRef} type="file" multiple hidden
              accept="image/*,video/*,.txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json"
              aria-label="Attach image, video or text file"
              onChange={e => { addFiles(e.target.files); e.target.value = ''; }} />
            <button type="button" className="attach-btn" disabled={busy || attachBusy || attachments.length >= ATTACH_MAX}
              title="Attach image, video or text file" aria-label="Attach image, video or text file"
              onClick={() => fileRef.current && fileRef.current.click()}>
              <Icon name="paperclip" size={19} />
            </button>
            <input type="text" value={input} onChange={e => setInput(e.target.value)}
              onPaste={e => {
                const files = [...(e.clipboardData ? e.clipboardData.files : [])];
                if (files.length) { e.preventDefault(); addFiles(files); }
              }}
              placeholder={attachments.length
                ? 'Add a question, or send to analyze the attachment…'
                : 'Ask in English, Roman Nepali or नेपाली… or attach a file'}
              aria-label="Ask the assistant" />
            <button type="submit" className="btn btn-primary"
              disabled={busy || attachBusy || (!input.trim() && !attachments.length)}>
              <Icon name="send" size={16} /> {busy ? 'Sending…' : 'Send'}
            </button>
          </form>
          <p className="attach-limits">
            {attachBusy ? 'Preparing attachment…' :
              'Attach image ≤10 MB · video ≤50 MB · text .txt/.md/.csv/.json ≤1 MB · max ' + ATTACH_MAX + ' files — drag & drop, paste, or tap the clip. Large images are resized to 1600px before sending.'}
          </p>
        </div>
        <aside className="card context-panel">
          <h3>Prediction context</h3>
          {state.result ? (<>
            <p style={{ margin: '13px 0' }}><span className={statusClass(state.result.status)}>{state.result.status} · {state.result.riskScore}/100</span></p>
            <div className="kv"><span>Species</span><strong>{state.species}</strong></div>
            <div className="kv"><span>Habitat</span><strong>{state.habitat}</strong></div>
            <div className="kv"><span>AI auto-filled scenario</span><strong>+{state.scenario.tempRise}°C · {state.scenario.rainChange}% rain</strong></div>
            {state.alternatives[0] && <div className="kv"><span>Top refuge</span><strong>{state.alternatives[0].habitat} {state.alternatives[0].matchPct}%</strong></div>}
          </>) : <p style={{ color: 'var(--muted)' }}>No prediction context by default. Ask a question, or run Detector AI first to attach a result.</p>}

        </aside>
      </div>
    </div>
  );
}

const DATASETS_UI = [
  ['Nepal tree-cover loss', 'Global Forest Watch via OWID', '2001–2024', 'Observed', '52,133 ha total; agriculture 23,320 ha; wildfire 4,845 ha; peak 2009. Tree-cover loss ≠ deforestation.'],
  ['Forest area share', 'FAO via OWID', '1990–2025', 'Observed', '40.10% of land in 1990 → 43.71% in 2025.'],
  ['Species occurrences', 'GBIF', 'Historical', 'Observed', '1,142 mapped points (sample of 1,789 records; tiger/rhino/gharial capped at 300 mapped each). Records, not population.'],
  ['Habitat climate', 'NASA POWER', '1981–2025', 'Observed', 'Monthly points for seven habitats; Sagarmatha +0.22°C/decade.'],
  ['Temperature anomaly', 'Our World in Data', '2001–2025', 'Observed', '−0.02°C (2001), +0.87°C (2024), +0.96°C (2025). CO₂ 16.1 Mt in 2025.'],
  ['Nepal boundaries', 'geoBoundaries', 'Current', 'Observed', 'Country, 7 provinces, 75 districts — the real map outline.'],
  ['Species status & censuses', 'IUCN · DNPWC · WWF/NTNC', '2015–2026', 'Observed', 'Tiger 429 (2026 survey), rhino 752 (2021), snow leopard 397 (2025); red panda/gharial totals honestly uncertain.'],
  ['Protected-area profiles', 'DNPWC · UNESCO · NTNC', 'Current', 'Observed', 'Area, established, elevation, districts, key species, management for 13 habitats. Shey Phoksundo 2,712 km² after 2025 split.'],
  ['Species & habitat profiles', 'Team Stallion curated from researched sources', 'Hackathon', 'Derived', 'Detector tolerances and threat scores derived from actual researched profile ranges. Derived model inputs, not direct measurements — researched facts shown separately.'],
  ['Climate scenario projection', 'Detector AI auto-filled from actual researched inputs', 'Projected', 'Projection', 'Future pressures automatically filled from species sensitivity, habitat climate/threats, occurrence and national evidence; each row shows Projection type with Observed/Derived basis. Projected outcome — not an observed future and not a forecast.'],
  ['WDPA · ICIMOD · WorldClim', 'Pending integration', '—', 'Unavailable', 'Protected-area polygons, land cover, CMIP6 — honestly unavailable, never invented.']
];
function Methodology() {
  const weights = [['Heat stress', .24], ['Forest stress', .20], ['Rainfall stress', .14], ['Scenario intensity', .12],
    ['Water stress', .10], ['Elevation stress', .10], ['Threat stress', .10]];
  return (
    <div className="fade-in">
      <div className="page-head"><div className="eyebrow">Methodology &amp; Datasets</div>
        <h1>How Wild Escape thinks</h1>
        <p className="lede">Transparent formula, traceable datasets, honest limitations — built for judges to interrogate.</p></div>
      <DailyData />
      <div className="chart-grid">
        <div className="card panel">
          <h3>Detector AI model — grounded score + external AI API analysis</h3>
          <div className="formula" style={{ margin: '15px 0' }}>
            risk = 0.24·heat + 0.14·rain + 0.20·forest + 0.10·water + 0.10·elevation + 0.10·threats + 0.12·scenario
          </div>
          {weights.map(([label, w]) => (
            <div className="weight-row" key={label}><strong style={{ color: 'var(--navy)' }}>{label}</strong>
              <div className="stress-bar"><div className="stress-fill" style={{ width: (w / .24 * 100) + '%', background: 'var(--aegean)' }} /></div>
              <span>{w.toFixed(2)}</span></div>
          ))}
          <p style={{ color: 'var(--muted)' }}>Detector AI first auto-fills the six future pressures from actual researched inputs (no manual sliders), the ecological formula computes the grounded score, and an external AI model (via API, source hidden for security) validates/explains only those supplied values and basis rows — summary, drivers, refuge rationale, ranger actions, uncertainty — and must not invent numbers. If every AI API fails, the score still shows with an honest AI-unavailable message.</p><p style={{ color: 'var(--muted)' }}>SAFE &lt;45 · WARNING 45–69 · CRITICAL ≥70. Hard limits force CRITICAL when future temperature exceeds species maximum +2°C or elevation mismatch is extreme; an ecological-squeeze rule catches forest collapse for heat-sensitive species.</p>
        </div>
        <div className="card panel">
          <h3>Model honesty</h3>
          <div className="spec-grid" style={{ marginTop: 14 }}>
            <div className="spec"><small>Prototype test accuracy</small><strong>91.89%</strong></div>
            <div className="spec"><small>Training scenarios</small><strong>2,280 generated</strong></div>
            <div className="spec"><small>Field validated</small><strong>No — prototype</strong></div>
            <div className="spec"><small>Match % meaning</small><strong>Suitability rank</strong></div>
          </div>
          <p style={{ color: 'var(--muted)', marginTop: 14 }}>The 2,280 training rows are model training scenarios generated from actual researched species and habitat profile ranges to validate Detector logic — they are not observed ecological data, and projected outcomes are not observed futures.</p>
          <h3 style={{ marginTop: 20 }}>Limitations</h3>
          <ul className="action-list">
            {['GBIF records reflect observer effort, not true distribution or population.',
              'Habitat threat scores are curated prototype inputs, not sensor measurements.',
              'No corridor, prey, bamboo-phenology or conflict modelling yet.',
              'Scenario is AI auto-filled as a future-pressure stress test from actual researched inputs; the result is a projection, not an observed future, and Wild Escape does not forecast climate.',
              'Decision support only — not an official government alert system.']
              .map(t => <li key={t}><Icon name="shield" size={18} /><span>{t}</span></li>)}
          </ul>
        </div>
      </div>
      <SectionHead num="Datasets" title="Traceable evidence" sub="Observed inputs, derived indicators and scenario projections are labelled separately — projections are never presented as observed futures." />
      <div className="dataset-grid">
        {DATASETS_UI.map(([title, source, period, kind, desc]) => (
          <article className="card dataset-card" key={title}>
            <span className="chip chip-source">{period === '—' || period === kind ? kind : kind + ' · ' + period}</span>
            <h3>{title}</h3>
            <p><strong style={{ color: 'var(--navy)' }}>{source}</strong><br />{desc}</p>
          </article>
        ))}
      </div>
      <div className="callout"><strong>Correlations, carefully:</strong> temperature anomaly vs wildfire loss r = 0.49; vs total tree loss r = 0.13. Correlation is not causation — Wild Escape reports both without overclaiming.</div>
    </div>
  );
}

function Report({ state, toast }) {
  const r = state.result, s = state.scenario;
  const download = async format => {
    const payload = { species: state.species, habitat: state.habitat, auto_scenario: true, format };
    try {
      const res = await api('/api/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const blob = await res.blob();
      triggerDownload(blob, 'wild-escape-report.' + (format === 'text' ? 'txt' : format));
    } catch (e) {
      let content, type = 'text/plain';
      if (format === 'json') { content = JSON.stringify({ species: state.species, habitat: state.habitat, scenario: s, result: r, alternatives: state.alternatives }, null, 2); type = 'application/json'; }
      else if (format === 'csv') {
        content = 'rank,habitat,match_pct,risk_score,status\n' + state.alternatives.map((a, i) => [i + 1, '"' + a.habitat + '"', a.matchPct, a.riskScore, a.status].join(',')).join('\n');
        type = 'text/csv';
      } else content = handoutText(state);
      triggerDownload(new Blob([content], { type }), 'wild-escape-report.' + (format === 'text' ? 'txt' : format));
    }
    toast('Report downloaded (' + format.toUpperCase() + ')');
  };
  const triggerDownload = (blob, name) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const print = () => {
    const area = document.getElementById('printArea');
    if (area) area.innerHTML = '<pre style="font-family:Inter,sans-serif;white-space:pre-wrap">' + handoutText(state).replace(/</g, '&lt;') + '</pre>';
    window.print();
  };
  if (!r) return (<div className="fade-in"><div className="page-head"><div className="eyebrow">Report Generator</div><h1>Take it to the field</h1></div><div className="empty-state"><h3>No prediction yet</h3><p>Run Detector AI first — no report or top refuge is shown by default.</p><p><a className="btn btn-primary" href="#/detector">Open Detector</a></p></div></div>);
  return (
    <div className="fade-in">
      <div className="page-head"><div className="eyebrow">Report Generator · Ranger handout</div>
        <h1>Take it to the field</h1>
        <p className="lede">One-page handout from the current prediction — download or print for rangers and judges.</p></div>
      <div className="report-grid">
        <article className="card handout">
          <span className="chip chip-source">Climate scenario projection · Team Stallion</span>
          <h2>{state.species} — {state.habitat}</h2>
          <p style={{ margin: 0 }}><span className={statusClass(r.status)}>{r.status} · Risk {r.riskScore}/100</span></p>
          <div className="rule" />
          <p><strong>AI auto-filled scenario (Projection):</strong> +{s.tempRise}°C, rainfall {s.rainChange}%, forest loss {s.forestLoss}%, fire +{s.fire}%, flood +{s.flood}%, encroachment +{s.encroachment}%.</p>
          {r.autoScenario && <AutoScenarioTable auto={r.autoScenario} />}
          <p><strong>Projected future climate (not observed):</strong> {r.futureTempC}°C, {fmt(r.futureRainMm)} mm rainfall, {r.futureForestPct}% forest cover.</p>
          <p style={{ color: 'var(--muted)' }}>{r.explanation}</p>
          <h3 style={{ marginTop: 20 }}>Top alternative refuges</h3>
          <ol>
            {state.alternatives.slice(0, 4).map(a => <li key={a.habitat}><strong>{a.habitat}</strong> — {a.matchPct}% match, {a.status} (risk {a.riskScore}/100)</li>)}
          </ol>
          <h3>Ranger actions</h3>
          <ul className="action-list">{r.actions.map(a => <li key={a}><Icon name="shield" size={18} /><span>{a}</span></li>)}</ul>
          <p style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 18 }}>
            Evidence: Nepal tree-cover loss 52,133 ha 2001–2024 (GFW); GBIF 1,142 occurrence points (records, not population).
            Match % is a prototype suitability ranking, not survival probability. Decision support only.
          </p>
          <span className="hand">protect the wild</span>
        </article>
        <aside className="card panel no-print">
          <h3>Export</h3>
          <p style={{ color: 'var(--muted)' }}>Download or print the handout from your current prediction.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button type="button" className="btn btn-primary" onClick={() => download('text')}><Icon name="download" size={16} /> Download Text</button>
            <button type="button" className="btn btn-navy" onClick={() => download('json')}><Icon name="download" size={16} /> Download JSON</button>
            <button type="button" className="btn btn-ghost" onClick={() => download('csv')}><Icon name="download" size={16} /> Alternatives CSV</button>
            <button type="button" className="btn btn-ghost" onClick={print}><Icon name="print" size={16} /> Print handout</button>
          </div>
          <p style={{ color: 'var(--muted)', fontSize: 12.5 }}>Change species or habitat in the Detector — AI refills the scenario and this handout updates.</p>
        </aside>
      </div>
    </div>
  );
}
function handoutText(state) {
  const r = state.result, s = state.scenario;
  if (!r) return 'Wild Escape report — run the Detector first.';
  return ['WILD ESCAPE — RANGER HANDOUT', 'Team Stallion · Nepal Conservation Intelligence', '',
    'Species: ' + state.species, 'Habitat: ' + state.habitat,
    'Status: ' + r.status + ' · Risk ' + r.riskScore + '/100 (climate scenario projection based on actual data; not an observed future)',
    'AI auto-filled scenario (Projection): +' + s.tempRise + 'C, rain ' + s.rainChange + '%, forest loss ' + s.forestLoss + '%, fire +' + s.fire + '%, flood +' + s.flood + '%, encroachment +' + s.encroachment + '%',
    ...((r.autoScenario && r.autoScenario.rows) || []).map(row => '- ' + row.pressure + ': ' + row.display + ' [' + row.data_type + '; basis ' + row.basis_type + '] ' + row.source_basis),
    'Projected future (not observed): ' + r.futureTempC + 'C, ' + r.futureRainMm + ' mm, ' + r.futureForestPct + '% forest', '',
    r.explanation, '', 'Top refuges:',
    ...state.alternatives.slice(0, 4).map((a, i) => (i + 1) + '. ' + a.habitat + ' — ' + a.matchPct + '% match, ' + a.status),
    '', 'Ranger actions:', ...r.actions.map(a => '- ' + a), '',
    'Match % is a prototype ranking, not survival probability. Decision support only.'].join('\n');
}

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return (<div className="empty-state"><h3>Something broke on this page</h3>
      <p>The rest of Wild Escape still works — pick another page, or reload.</p>
      <p><a href="#/home">Go Home</a> · <button type="button" className="btn btn-ghost btn-sm" onClick={() => location.reload()}>Reload</button></p></div>);
    return this.props.children;
  }
}
export default function App() {
  const [route, setRoute] = useState(() => (location.hash || '#/home').replace(/^#\//, ''));
  const [theme, setTheme] = useState(() => store('theme', 'light'));
  const [stats, setStats] = useState(OFFLINE.stats);
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQ, setPaletteQ] = useState('');
  const [state, setStateRaw] = useState(() => {
    const species = 'Red Panda';
    const habitat = 'Langtang National Park';
    let scenario;
    try { scenario = detector.autoScenario(species, habitat).scenario; }
    catch (e) { scenario = detector.autoScenario('Red Panda', 'Langtang National Park').scenario; }
    return { species, habitat, scenario, saved: store('saved', []), result: null, alternatives: [], resultSource: '' };
  });
  const setState = patch => setStateRaw(prev => {
    const next = { ...prev, ...patch };
    if (patch.species) save('species', patch.species);
    if (patch.habitat) save('habitat', patch.habitat);
    if (patch.species || patch.habitat) {
      try { next.scenario = detector.autoScenario(next.species, next.habitat).scenario; } catch (e) {}
      next.result = null; next.alternatives = []; next.resultSource = '';
    }
    return next;
  });
  const toast = msg => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, msg }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3400);
  };
  const go = page => { location.hash = '#/' + page; };
  const analyze = async (announce) => {
    setBusy(true);
    const out = await runPredict(state, true);
    setStateRaw(prev => ({ ...prev, scenario: out.scenario || prev.scenario, result: out.result, alternatives: out.alternatives, resultSource: out.source }));
    setBusy(false);
    if (announce) toast(out.result.status + ' ' + out.result.riskScore + '/100 · ' + out.source);
    return out;
  };
  /* No default prediction: result/context appear only after explicit Analyze. */
  useEffect(() => {
    const onHash = () => { setRoute((location.hash || '#/home').replace(/^#\//, '')); window.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', onHash);
    const onKey = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPaletteOpen(o => !o); }
      if (e.key === 'Escape') { setPaletteOpen(false); setPaletteQ(''); }
    };
    window.addEventListener('keydown', onKey);
    api('/api/stats').then(r => r.json()).then(d => setStats({ ...OFFLINE.stats, ...d })).catch(() => {});
    return () => { window.removeEventListener('hashchange', onHash); window.removeEventListener('keydown', onKey); };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    save('theme', theme);
  }, [theme]);

  const [page, param] = route.split('/');
  const active = NAV.some(([k]) => k === page) ? page : 'home';
  const paletteItems = [
    ...NAV.map(([k, label]) => ({ label, kind: 'Page', action: () => go(k) })),
    ...OFFLINE.species.map(s => ({ label: s.name, kind: 'Species', action: () => go('species/' + slug(s.name)) })),
    ...OFFLINE.habitats.map(h => ({ label: h.name, kind: 'Habitat', action: () => go('habitats/' + slug(h.name)) }))
  ].filter(i => i.label.toLowerCase().includes(paletteQ.toLowerCase())).slice(0, 12);

  let content;
  if (page === 'detector') content = <Detector state={state} setState={setState} analyze={analyze} busy={busy} toast={toast} />;
  else if (page === 'alternatives') content = <Alternatives state={state} setState={setState} go={go} />;
  else if (page === 'map') content = <MapPage state={state} setState={setState} />;
  else if (page === 'species' && param) content = <SpeciesDetail name={param} state={state} setState={setState} go={go} />;
  else if (page === 'species') content = <SpeciesExplorer state={state} setState={setState} go={go} />;
  else if (page === 'habitats' && param) content = <HabitatDetail name={param} state={state} setState={setState} go={go} />;
  else if (page === 'habitats') content = <HabitatExplorer state={state} setState={setState} go={go} />;
  else if (page === 'board') content = <Board state={state} setState={setState} toast={toast} />;
  else if (page === 'assistant') content = <Assistant state={state} toast={toast} />;
  else if (page === 'methodology') content = <Methodology />;
  else if (page === 'report') content = <Report state={state} toast={toast} />;
  else content = <Home state={state} setState={setState} go={go} stats={stats} />;

  return (
    <>
      <div className="shell">
        <aside className="rail" aria-label="Primary">
          <a className="brand" href="#/home">
            <span className="brand-mark"><img src="assets/logo-wild-escape.webp" alt="Wild Escape logo" /></span>
            <span className="brand-text"><strong>Wild Escape</strong><small>Team Stallion · Nepal</small></span>
          </a>
          <nav className="rail-nav">
            {NAV.map(([key, label, icon]) => (
              <a key={key} href={'#/' + key} className={active === key ? 'active' : ''}>
                <Icon name={icon} /> {label}
              </a>
            ))}
          </nav>
          <div className="rail-foot">
            <button type="button" className="rail-theme" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={17} /> {theme === 'dark' ? 'Light theme' : 'Dark theme'}
            </button>
            <span className="rail-ref">Nepal conservation intelligence</span>
          </div>
        </aside>
        <div className="main-wrap">
          <header className="topbar">
            <div className="topbar-badge">AI for Climate Change</div>
            <div className="topbar-actions">
              <button type="button" className="search-btn" onClick={() => setPaletteOpen(true)}>
                <Icon name="search" size={16} /><span>Search habitats or species</span><kbd>Ctrl K</kbd>
              </button>
              <a className="btn btn-primary" href="#/detector">Run Detector</a>
            </div>
          </header>
          <main className="app"><ErrorBoundary key={route}>{content}</ErrorBoundary></main>
          <footer className="site-footer">
            <div><strong>Wild Escape</strong> · Team Stallion — Understand the Risk. Discover the Refuge. Protect the Wild.</div>
            <div className="footer-links">
              <a href="#/methodology">Methodology</a><a href="#/report">Ranger Report</a><a href="#/assistant">Assistant</a>
            </div>
            <p>Wild Escape is a conservation decision-support prototype with a multimodal Assistant for image, video and text. Not an official government alert system. Observed data, derived indicators and climate scenario projections based on actual data are labelled throughout; projections are never presented as observed futures.</p>
          </footer>
        </div>
      </div>
      <nav className="bottom-nav" aria-label="Mobile">
        {NAV.map(([key, label, icon]) => (
          <a key={key} href={'#/' + key} className={active === key ? 'active' : ''}>
            <Icon name={icon} size={20} />{label.split(' ')[0]}
          </a>
        ))}
      </nav>
      {paletteOpen && (
        <div className="palette-backdrop" onClick={() => { setPaletteOpen(false); setPaletteQ(''); }}>
          <div className="palette" role="dialog" aria-modal="true" aria-label="Search Wild Escape" onClick={e => e.stopPropagation()}>
            <input type="search" autoFocus placeholder="Search species, habitats, pages…" value={paletteQ}
              onChange={e => setPaletteQ(e.target.value)} aria-label="Search"
              onKeyDown={e => { if (e.key === 'Enter' && paletteItems[0]) { paletteItems[0].action(); setPaletteOpen(false); setPaletteQ(''); } }} />
            <div className="palette-results">
              {paletteItems.map(i => (
                <button type="button" className="palette-item" key={i.kind + i.label}
                  onClick={() => { i.action(); setPaletteOpen(false); setPaletteQ(''); }}>
                  <span>{i.label}</span><small>{i.kind}</small>
                </button>
              ))}
              {!paletteItems.length && <p style={{ padding: 14, color: 'var(--muted)' }}>No matches.</p>}
            </div>
          </div>
        </div>
      )}
      <div className="toast-wrap" aria-live="polite">
        {toasts.map(t => <div className="toast" key={t.id}>{t.msg}</div>)}
      </div>
      <div id="printArea" className="print-area" />
    </>
  );
}
