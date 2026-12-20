/* Wild Escape app: central state, hash router, all approved Stitch screens.
   Data: backend APIs first, verified local fallback offline. No API keys. */
(function () {
  'use strict';
  var UI = WE.UI, esc = UI.esc, num = UI.num;
  var DEMO = { tempRise: 3, rainChange: -30, forestLoss: 40, fire: 10, flood: 0, encroachment: 10 };
  var PRESETS = {
    current: { label: 'Current Conditions', scenario: { tempRise: 0, rainChange: 0, forestLoss: 0, fire: 0, flood: 0, encroachment: 0 } },
    moderate: { label: 'Moderate Warming', scenario: { tempRise: 1.5, rainChange: -10, forestLoss: 15, fire: 5, flood: 5, encroachment: 5 } },
    severe: { label: 'Severe Climate Stress', scenario: { tempRise: 4, rainChange: -40, forestLoss: 55, fire: 25, flood: 15, encroachment: 25 } },
    demo: { label: 'Demo Scenario', scenario: DEMO }
  };
  var NAV = [
    ['home', 'Home', 'house'], ['detector', 'Detector', 'radar'], ['map', 'Map', 'map'],
    ['board', 'Discovery Board', 'layout-grid'], ['species', 'Species', 'paw-print'],
    ['habitats', 'Habitats', 'trees'], ['assistant', 'Assistant', 'message-circle-question'],
    ['methodology', 'Methodology', 'flask-conical']
  ];
  var state = {
    species: UI.store.get('species', 'Red Panda'),
    habitat: UI.store.get('habitat', 'Langtang National Park'),
    scenario: Object.assign({}, DEMO, UI.store.get('scenario', {})),
    preset: 'demo',
    result: null, alternatives: [], risks: [], compare: null, compareHabitat: null,
    savedPins: UI.store.get('savedPins', []),
    theme: UI.store.get('theme', 'light'),
    backendOnline: false, providerNote: 'Offline grounded assistant ready',
    stats: null, datasets: null, forestSeries: null, tempSeries: null,
    mapView: 'data', mapLayers: { districts: true, provinces: false, points: true, habitats: true },
    boardFilter: 'all', boardSearch: '', habitatSearch: '', habitatRegion: 'all', habitatSort: 'name',
    chatHistory: [], chatLog: [], route: 'home', routeParam: null, predicting: false
  };
  if (!WE.DATA.species.some(function (s) { return s.name === state.species; })) state.species = 'Red Panda';
  if (!WE.DATA.habitats.some(function (h) { return h.name === state.habitat; })) state.habitat = 'Langtang National Park';

  function species() { return WE.DATA.species.find(function (s) { return s.name === state.species; }); }
  function habitat(name) { return WE.DATA.habitats.find(function (h) { return h.name === (name || state.habitat); }); }
  function persist() {
    UI.store.set('species', state.species); UI.store.set('habitat', state.habitat);
    UI.store.set('scenario', state.scenario); UI.store.set('savedPins', state.savedPins); UI.store.set('theme', state.theme);
  }
  function api(path, options) {
    return fetch(path, options).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function scenarioPayload(extra) {
    var s = state.scenario;
    return Object.assign({ species: state.species, habitat: state.habitat, temp_rise: s.tempRise, rain_change: s.rainChange,
      forest_loss: s.forestLoss, fire: s.fire, flood: s.flood, encroachment: s.encroachment }, extra || {});
  }
  function normalizeResult(d) {
    return {
      species: d.species, scientificName: d.scientific_name || d.scientificName, habitat: d.habitat, region: d.region,
      status: d.status, riskScore: d.risk_score != null ? d.risk_score : d.riskScore,
      futureTempC: d.future_temp_c != null ? d.future_temp_c : d.futureTempC,
      futureRainMm: d.future_rain_mm != null ? d.future_rain_mm : d.futureRainMm,
      futureForestPct: d.future_forest_pct != null ? d.future_forest_pct : d.futureForestPct,
      current: d.current ? { tempC: d.current.temp_c, rainMm: d.current.rain_mm, forestPct: d.current.forest_pct, waterScore: d.current.water_score, elevationM: d.current.elevation_m, areaKm2: d.current.area_km2 } : d.current,
      stressBreakdown: d.stress_breakdown || d.stressBreakdown || [],
      reasons: d.reasons || [], actions: d.ranger_actions || d.actions || [],
      explanation: d.explanation, knownHabitat: d.known_habitat != null ? d.known_habitat : d.knownHabitat,
      rulesApplied: d.rules_applied || []
    };
  }
  function normalizeAlt(a) {
    return { habitat: a.habitat, region: a.region, matchPct: a.match_pct != null ? a.match_pct : a.matchPct,
      riskScore: a.risk_score != null ? a.risk_score : a.riskScore, status: a.status,
      knownHabitat: a.known_habitat != null ? a.known_habitat : a.knownHabitat,
      elevationM: a.elevation_m != null ? a.elevation_m : a.elevationM,
      areaKm2: a.area_km2 != null ? a.area_km2 : a.areaKm2, lat: a.lat, lon: a.lon, explanation: a.explanation };
  }
  function localPredict() {
    state.result = WE.Detector.predict(state.species, state.habitat, state.scenario);
    state.alternatives = WE.Detector.alternatives(state.species, state.habitat, state.scenario, 4);
    state.risks = WE.Detector.allHabitatRisks(state.species, state.scenario);
  }
  function predict(announce) {
    state.predicting = true;
    return api('/api/predict', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(scenarioPayload()) })
      .then(function (d) {
        state.backendOnline = true;
        state.result = normalizeResult(d);
        state.alternatives = (d.alternatives || []).map(normalizeAlt);
        state.risks = WE.Detector.allHabitatRisks(state.species, state.scenario);
      })
      .catch(function () { state.backendOnline = false; localPredict(); })
      .then(function () {
        state.predicting = false;
        if (!state.compareHabitat || state.compareHabitat === state.habitat) {
          state.compareHabitat = state.alternatives[0] ? state.alternatives[0].habitat : null;
        }
        persist(); updateBackendBadge();
        if (announce) UI.toast(state.species + ' in ' + state.habitat + ': ' + state.result.status + ' ' + state.result.riskScore + '/100');
        return state.result;
      });
  }
  function loadCompare() {
    if (!state.compareHabitat) return Promise.resolve(null);
    return api('/api/compare', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(scenarioPayload({ alternative: state.compareHabitat })) })
      .then(function (d) { state.compare = d; return d; })
      .catch(function () {
        var cur = WE.Detector.predict(state.species, state.habitat, state.scenario);
        var alt = WE.Detector.predict(state.species, state.compareHabitat, state.scenario);
        var ch = habitat(), ah = habitat(state.compareHabitat);
        function row(label, unit, c, a) { return { label: label, unit: unit, current: c, alternative: a, difference: Math.round((a - c) * 10) / 10 }; }
        state.compare = { summary: state.compareHabitat + ' is ' + alt.status + ' (risk ' + alt.riskScore + '/100) vs ' + state.habitat + ' ' + cur.status + ' (risk ' + cur.riskScore + '/100) for ' + state.species + ' under the same simulated scenario.',
          comparison: [row('Risk score', '/100', cur.riskScore, alt.riskScore), row('Future temperature', '°C', cur.futureTempC, alt.futureTempC),
            row('Future rainfall', 'mm', cur.futureRainMm, alt.futureRainMm), row('Future forest cover', '%', cur.futureForestPct, alt.futureForestPct),
            row('Elevation', 'm', ch.elevationM, ah.elevationM), row('Water score (prototype)', '/100', ch.waterScore, ah.waterScore), row('Area', 'km2', ch.areaKm2, ah.areaKm2)] };
        return state.compare;
      });
  }
  function loadData() {
    var jobs = [
      api('/api/health').then(function (h) {
        state.backendOnline = true;
        var configured = h.providers_configured || [];
        state.providerNote = configured.length ? ('LLM providers configured: ' + configured.join(', ') + ' · offline fallback ready')
          : 'Offline grounded assistant ready · no LLM key configured';
      }).catch(function () { state.backendOnline = false; }),
      api('/api/stats').then(function (d) { state.stats = d; }).catch(function () {}),
      api('/api/species').then(function (d) {
        if (d.species && d.species.length === 6) {
          var extra = {};
          WE.DATA.species.forEach(function (s) { extra[s.name] = s; });
          WE.DATA.species = d.species.map(function (s) { return Object.assign({}, extra[s.name] || {}, s); });
        }
      }).catch(function () {}),
      api('/api/habitats').then(function (d) {
        if (d.habitats && d.habitats.length === 13) WE.DATA.habitats = d.habitats;
      }).catch(function () {}),
      api('/api/datasets').then(function (d) { state.datasets = d.datasets; }).catch(function () {}),
      api('/api/charts/forest-loss').then(function (d) { state.forestSeries = d.series; }).catch(function () {}),
      api('/api/charts/temperature').then(function (d) { state.tempSeries = d.series; }).catch(function () {})
    ];
    return Promise.all(jobs).then(function () { updateBackendBadge(); });
  }
  function updateBackendBadge() {
    var badge = document.getElementById('backendBadge');
    if (badge) badge.textContent = state.backendOnline ? 'Backend connected · real data' : 'Offline mode · verified local data';
  }
  function stats() {
    var s = state.stats || {};
    return {
      loss: s.tree_cover_loss_ha_2001_2024 || 52133, agri: s.agriculture_loss_ha || 23320,
      fire: s.wildfire_loss_ha || 4845, anomaly: s.temp_anomaly_2024_c != null ? s.temp_anomaly_2024_c : 0.87,
      forestShare: s.forest_share_2025_pct || 43.71, points: s.species_points || 1142, districts: s.districts || 75
    };
  }
  function forestSeries() {
    if (state.forestSeries) return state.forestSeries;
    return WE.DATA.treeCoverLoss.map(function (d, i) {
      return { year: d.year, total_ha: d.hectares,
        agriculture_ha: WE.DATA.agricultureLoss[i] ? WE.DATA.agricultureLoss[i].hectares : 0,
        wildfire_ha: WE.DATA.wildfireLoss[i] ? WE.DATA.wildfireLoss[i].hectares : 0 };
    });
  }
  function tempSeries() {
    return state.tempSeries || WE.DATA.temperatureAnomaly.map(function (d) { return { year: d.year, anomaly_c: d.anomalyC }; });
  }

  /* ---------- shared fragments ---------- */
  function artPanel(name, caption, cls) {
    return '<div class="art-panel ' + UI.artClass(name) + ' ' + (cls || '') + '" role="img" aria-label="' + esc(name) + ' landscape illustration">' +
      '<span class="art-caption">' + esc(caption || 'Illustrative landscape panel — not a photograph') + '</span></div>';
  }
  function riskBadgeFor(habitatName) {
    var r = state.risks.find(function (x) { return x.habitat === habitatName; });
    return r ? UI.statusBadge(r.status) + ' <span class="small muted">risk ' + r.riskScore + '/100</span>' : '';
  }
  function sectionHead(eyebrow, title, sub) {
    return '<div class="section-head"><div><div class="eyebrow">' + esc(eyebrow) + '</div>' +
      '<h2 class="section-title">' + esc(title) + '</h2>' + (sub ? '<p class="section-sub">' + esc(sub) + '</p>' : '') + '</div></div>';
  }
  function stressBars(result) {
    var rows = (result.stressBreakdown && result.stressBreakdown.length ? result.stressBreakdown : result.reasons) || [];
    return '<div class="stress-list">' + rows.map(function (x) {
      var v = Math.max(0, Math.min(100, Math.round(x.stress)));
      var color = v >= 70 ? '#C94C4C' : v >= 45 ? '#D99A32' : '#347A58';
      return '<div class="stress-row" title="' + esc(x.explanation || '') + '"><span class="stress-name">' + esc(x.factor) + '</span>' +
        '<strong>' + v + '%</strong>' +
        '<span class="stress-bar"><span class="stress-fill" style="display:block;width:' + v + '%;background:' + color + '"></span></span></div>' +
        (x.explanation ? '<p class="small muted">' + esc(x.explanation) + '</p>' : '');
    }).join('') + '</div>';
  }
  function resultCard(compact) {
    var r = state.result; if (!r) return '<div class="empty-state">Run the detector to see the result.</div>';
    var circ = 2 * Math.PI * 52;
    var offset = circ * (1 - r.riskScore / 100);
    return '<div class="card card-pad reveal">' +
      '<div class="row"><span class="eyebrow">Detector result</span>' + UI.statusBadge(r.status) +
      '<span class="label-tag">Simulated scenario — not observed</span></div>' +
      '<div class="result-ring-wrap">' +
      '<svg class="risk-ring ' + r.status.toLowerCase() + '" viewBox="0 0 128 128" role="img" aria-label="Risk score ' + r.riskScore + ' of 100, ' + r.status + '">' +
      '<circle class="ring-track" cx="64" cy="64" r="52"></circle>' +
      '<circle class="ring-value" cx="64" cy="64" r="52" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '"></circle></svg>' +
      '<div class="risk-score">' + r.riskScore + '<span class="small muted">/100</span></div>' +
      '<div class="risk-status" style="color:' + UI.statusColor(r.status) + '">' + esc(r.status) + '</div></div>' +
      '<p><strong>' + esc(state.species) + '</strong> in <strong>' + esc(state.habitat) + '</strong></p>' +
      '<p class="muted">' + esc(r.explanation || '') + '</p>' +
      (r.rulesApplied && r.rulesApplied.length ? '<p class="caveat">' + esc(r.rulesApplied.join(' ')) + '</p>' : '') +
      '<div class="future-grid">' +
      '<div class="kv"><span>Temperature</span><strong>' + num(r.current.tempC, 1) + '°C → ' + num(r.futureTempC, 1) + '°C</strong><span class="small muted">prototype profile + scenario</span></div>' +
      '<div class="kv"><span>Rainfall</span><strong>' + num(r.current.rainMm) + ' → ' + num(r.futureRainMm) + ' mm</strong><span class="small muted">species minimum ' + num(species().rainMinMm) + ' mm</span></div>' +
      '<div class="kv"><span>Forest cover</span><strong>' + num(r.current.forestPct) + '% → ' + num(r.futureForestPct, 1) + '%</strong><span class="small muted">species minimum ' + num(species().forestMinPct) + '%</span></div>' +
      '</div>' +
      (compact ? '' : '<h3>Ecological stress breakdown</h3>' + stressBars(r) +
      '<h3>Ranger actions</h3><p class="source-note">Prototype guidance — not official government instructions.</p>' +
      '<ul class="action-list">' + (r.actions || []).map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>') +
      '</div>';
  }
  function altCards(limit) {
    return '<div class="alt-grid">' + state.alternatives.slice(0, limit || 4).map(function (a, i) {
      var h = habitat(a.habitat) || {};
      return '<article class="card alt-card reveal">' + artPanel(a.habitat, a.region + ' · illustrative panel') +
        '<div class="alt-body"><div class="row"><span class="eyebrow">Refuge #' + (i + 1) + '</span>' + UI.statusBadge(a.status) +
        (a.knownHabitat ? '<span class="badge badge-known">Known habitat</span>' : '') + '</div>' +
        '<h3>' + esc(a.habitat) + '</h3><p class="muted small">' + esc(a.region) + ' · ' + num(a.elevationM) + ' m · ' + num(a.areaKm2) + ' km²</p>' +
        '<div class="match-bar" role="img" aria-label="Match ' + a.matchPct + ' percent"><span style="width:' + a.matchPct + '%"></span></div>' +
        '<p><strong>' + a.matchPct + '% match</strong> <span class="muted">· risk ' + a.riskScore + '/100</span></p>' +
        '<p class="small">' + esc(a.explanation || '') + '</p>' +
        '<div class="row"><button type="button" class="btn btn-secondary btn-sm" data-compare="' + esc(a.habitat) + '">Compare</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-view-map="' + esc(a.habitat) + '">View on map</button></div>' +
        '</div></article>';
    }).join('') + '</div>' +
    '<p class="caveat">Match score is a prototype suitability ranking derived from ecological risk and habitat compatibility. It is not a validated probability of species survival.</p>';
  }
  function bindAltButtons(root) {
    root.querySelectorAll('[data-compare]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.compareHabitat = b.getAttribute('data-compare');
        loadCompare().then(function () { location.hash = '#/alternatives'; render(); });
      });
    });
    root.querySelectorAll('[data-view-map]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.habitat = b.getAttribute('data-view-map'); persist();
        predict(false).then(function () { location.hash = '#/map'; render(); });
      });
    });
  }

  /* ---------- HOME ---------- */
  function renderHome(root) {
    var s = stats();
    var featured = ['Langtang National Park', 'Makalu Barun National Park', 'Chitwan National Park', 'Annapurna Conservation Area', 'Bardia National Park', 'Kanchenjunga Conservation Area'];
    root.innerHTML =
      '<section class="home-hero-grid reveal">' +
        '<div class="hero">' + artPanel('Langtang National Park', 'Langtang National Park · Central Himalaya · illustrative landscape panel', 'hero-frame') +
          '<div class="hero-copy"><span class="hero-chip"><i data-lucide="map-pin"></i> Langtang National Park · 3,200 m</span>' +
          '<h1 class="hero-title">Explore Nepal\'s Living Wilderness</h1>' +
          '<p>' + esc(WE.Editorial.greeting()) + '. Detect which wildlife habitats are becoming critical under climate change — and discover the safest refuge.</p>' +
          '<p class="hero-annotation handwritten">Protect the wild</p>' +
          '<div class="row"><a class="btn btn-primary" href="#/detector"><i data-lucide="radar"></i> Run Habitat Detector</a>' +
          '<a class="btn btn-secondary" href="#/map"><i data-lucide="map"></i> Explore Nepal Map</a></div>' +
          '<p class="source-note">Climate chip: Nepal anomaly +0.87°C in 2024 (Our World in Data) · Sagarmatha +0.22°C/decade (NASA POWER)</p></div></div>' +
        '<aside class="card insight-card"><div class="eyebrow">Featured conservation insight</div>' +
          '<h3>National forest recovery hides local habitat loss</h3>' +
          '<p>Nepal\'s forest share rose to <strong>43.71% in 2025</strong> (FAO), yet the country lost <strong>52,133 ha</strong> of tree cover in 2001–2024. Habitat-level detection matters because averages hide collapse.</p>' +
          '<p class="source-note">Observed datasets · FAO via OWID · Global Forest Watch via OWID</p>' +
          '<div class="thumb-row">' + featured.slice(1, 4).map(function (name) {
            return '<button type="button" class="thumb" data-home-habitat="' + esc(name) + '">' + artPanel(name, name.replace(' National Park', '').replace(' Conservation Area', '')) + '</button>';
          }).join('') + '</div></aside>' +
      '</section>' +
      '<section class="stat-grid" aria-label="Evidence statistics">' +
        statCard(s.loss, '', 'ha tree cover loss, 2001–2024', 'Global Forest Watch via OWID · peak 2009: 5,028 ha') +
        statCard(6, '', 'species profiles', 'Tiger · rhino · elephant · red panda · snow leopard · gharial') +
        statCard(13, '', 'Nepal habitat profiles', 'Prototype model inputs, labelled honestly') +
        statCard(s.points, '', 'GBIF occurrence map points', 'Records are not population size · 75 districts mapped') +
      '</section>' +
      '<section class="card quick-detector reveal">' + sectionHead('Quick detector', 'Test a habitat in seconds', 'Same central state as the full Detector — species, habitat and scenario stay in sync everywhere.') +
        '<div class="grid-3"><div class="form-field"><label for="quickSpecies">Species</label><select class="select" id="quickSpecies">' +
          WE.DATA.species.map(function (sp) { return '<option ' + (sp.name === state.species ? 'selected' : '') + '>' + esc(sp.name) + '</option>'; }).join('') + '</select></div>' +
        '<div class="form-field"><label for="quickHabitat">Habitat</label><select class="select" id="quickHabitat">' +
          WE.DATA.habitats.map(function (h) { return '<option ' + (h.name === state.habitat ? 'selected' : '') + '>' + esc(h.name) + '</option>'; }).join('') + '</select></div>' +
        '<div class="form-field"><label for="quickPreset">Scenario preset</label><select class="select" id="quickPreset">' +
          Object.keys(PRESETS).map(function (k) { return '<option value="' + k + '" ' + (state.preset === k ? 'selected' : '') + '>' + PRESETS[k].label + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="row"><button type="button" class="btn btn-primary" id="quickRun"><i data-lucide="play"></i> Run Detector</button>' +
        '<span id="quickResult">' + (state.result ? UI.statusBadge(state.result.status) + ' <strong>' + state.result.riskScore + '/100</strong> · top refuge ' + esc(state.alternatives[0] ? state.alternatives[0].habitat : '—') : '') + '</span></div>' +
      '</section>' +
      '<section>' + sectionHead('Priority habitats', 'Places under pressure', 'Risk shown for the selected species and scenario. Prototype profile values.') +
        '<div class="habitat-grid">' + featured.map(function (name, i) {
          var h = habitat(name);
          return '<article class="card habitat-card ' + (i === 0 ? 'tall' : i === 3 ? 'wide' : '') + ' reveal">' + artPanel(name, h.region + ' · illustrative panel') +
            '<div class="card-pad"><div class="row"><span class="eyebrow">' + esc(WE.Editorial.habitatType(h)) + '</span>' + riskBadgeFor(name) + '</div>' +
            '<h3>' + esc(name) + '</h3><p class="muted small">' + esc(h.region) + ' · ' + num(h.elevationM) + ' m · forest ' + num(h.forestCoverPct) + '% · ' + num(h.areaKm2) + ' km²</p>' +
            '<div class="row"><button type="button" class="btn btn-secondary btn-sm" data-home-habitat="' + esc(name) + '">Explore habitat</button>' +
            '<a class="btn btn-ghost btn-sm" href="#/habitats/' + UI.slug(name) + '">Details</a></div></div></article>';
        }).join('') + '</div></section>' +
      '<section>' + sectionHead('Species discovery', 'Six flagship species', 'GBIF Nepal record counts are evidence of records, not population size.') +
        '<div class="species-strip">' + WE.DATA.species.map(function (sp) {
          return '<article class="card species-card reveal">' + artPanel(sp.name, sp.scientificName + ' · illustrative panel', 'art-species') +
            '<div class="card-pad"><h3>' + esc(sp.name) + '</h3><p class="muted small"><em>' + esc(sp.scientificName) + '</em> · ' + esc(sp.iucnStatus) + '</p>' +
            '<p class="small">' + esc(sp.description || '') + '</p><p class="source-note">' + num(sp.gbifNepalRecords) + ' GBIF Nepal records</p>' +
            '<a class="btn btn-secondary btn-sm" href="#/species/' + UI.slug(sp.name) + '">Explore species</a></div></article>';
        }).join('') + '</div></section>' +
      '<section>' + sectionHead('Latest insights', 'Evidence, not decoration', 'Every number below comes from the backend datasets or verified local fallback.') +
        '<div class="insight-grid">' +
          insight('Warming', '+' + s.anomaly.toFixed(2) + '°C', 'Nepal temperature anomaly in 2024, up from −0.02°C in 2001.', 'Our World in Data · observed dataset') +
          insight('Forest pressure', num(s.agri) + ' ha', 'Agriculture-driven tree cover loss, 2001–2024 — the largest driver.', 'Global Forest Watch via OWID') +
          insight('Fire link', 'r = 0.49', 'Hotter years correlate with more wildfire forest loss. Correlation is not causation.', 'Derived indicator computed by Wild Escape') +
          insight('Refuge logic', state.alternatives[0] ? state.alternatives[0].matchPct + '% match' : '—', (state.alternatives[0] ? state.alternatives[0].habitat : 'Alternative') + ' currently ranks first for ' + state.species + '.', 'Prototype suitability ranking, not survival probability') +
        '</div></section>' +
      '<section class="split"><div class="card card-pad"><div class="eyebrow">Discovery board</div><h3>Save species, habitats and insights</h3>' +
        '<p class="muted">A Pinterest-style board with honest save counts — no fake likes, comments or followers. ' + state.savedPins.length + ' pin(s) saved on this device.</p>' +
        '<a class="btn btn-secondary" href="#/board">Open Discovery Board</a></div>' +
        '<div class="card card-pad"><div class="eyebrow">Methodology preview</div><h3>Explainable by design</h3>' +
        '<p class="formula">risk = 0.24·heat + 0.14·rain + 0.20·forest + 0.10·water + 0.10·elevation + 0.10·threats + 0.12·scenario</p>' +
        '<a class="btn btn-secondary" href="#/methodology">How Wild Escape works</a></div></section>';
    function statCard(value, suffix, label, source) {
      return '<div class="card stat-card reveal"><div class="stat-value" data-count="' + value + '" data-suffix="' + suffix + '">' + num(value) + suffix + '</div>' +
        '<div class="stat-label">' + esc(label) + '</div><p class="source-note">' + esc(source) + '</p></div>';
    }
    function insight(kicker, big, text, source) {
      return '<article class="card card-pad reveal"><div class="eyebrow">' + esc(kicker) + '</div><div class="serif" style="font-size:2rem">' + esc(big) + '</div><p>' + esc(text) + '</p><p class="source-note">' + esc(source) + '</p></article>';
    }
    root.querySelectorAll('[data-home-habitat]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.habitat = b.getAttribute('data-home-habitat'); persist();
        predict(false).then(function () { location.hash = '#/detector'; });
      });
    });
    var runBtn = root.querySelector('#quickRun');
    if (runBtn) runBtn.addEventListener('click', function () {
      state.species = root.querySelector('#quickSpecies').value;
      state.habitat = root.querySelector('#quickHabitat').value;
      state.preset = root.querySelector('#quickPreset').value;
      state.scenario = Object.assign({}, PRESETS[state.preset].scenario);
      predict(true).then(function () { location.hash = '#/detector'; render(); });
    });
    WE.Motion.counters(root); WE.Motion.reveal(root);
  }

  /* ---------- DETECTOR ---------- */
  var SLIDERS = [
    ['tempRise', 'Temperature increase', 0, 4, 0.5, '°C', 'Warming above the habitat prototype mean temperature.'],
    ['rainChange', 'Rainfall change', -50, 20, 5, '%', 'Negative values mean a drier future.'],
    ['forestLoss', 'Forest loss', 0, 60, 5, '%', 'Share of current forest cover lost.'],
    ['fire', 'Additional fire pressure', 0, 50, 5, '%', 'Extra wildfire pressure above baseline.'],
    ['flood', 'Additional flood pressure', 0, 50, 5, '%', 'Extra flood pressure above baseline.'],
    ['encroachment', 'Additional encroachment', 0, 50, 5, '%', 'Extra human encroachment pressure.']
  ];
  function sliderLabel(key, value) {
    if (key === 'tempRise') return '+' + Number(value).toFixed(1) + '°C';
    return UI.signed(value, '%');
  }
  function renderDetector(root) {
    var sp = species(), hb = habitat();
    root.innerHTML =
      sectionHead('Habitat Detector', 'Understand the Future of a Habitat', 'Explore how changing climate conditions and environmental pressures may affect wildlife habitats across Nepal. Demo scenario is labelled simulated.') +
      '<div class="detector-grid">' +
      '<section class="card card-pad stack" aria-label="Detector inputs">' +
        '<div class="step-head"><span class="step-num">01</span><h3>Species</h3></div>' +
        '<div class="form-field"><label for="speciesSearch">Search species</label><input class="input" id="speciesSearch" type="search" placeholder="Search species…"></div>' +
        '<div class="selector-grid" id="speciesOptions">' + WE.DATA.species.map(function (s) {
          return '<button type="button" class="option-card ' + (s.name === state.species ? 'selected' : '') + '" data-species="' + esc(s.name) + '" aria-pressed="' + (s.name === state.species) + '">' +
            artPanel(s.name, s.scientificName) + '<strong>' + esc(s.name) + '</strong><span class="small muted"><em>' + esc(s.scientificName) + '</em> · ' + esc(s.iucnStatus) + '</span></button>';
        }).join('') + '</div>' +
        '<div class="kv-grid"><div class="kv"><span>Temperature range</span><strong>' + sp.tempMinC + '–' + sp.tempMaxC + '°C</strong></div>' +
        '<div class="kv"><span>Elevation range</span><strong>' + num(sp.elevMinM) + '–' + num(sp.elevMaxM) + ' m</strong></div>' +
        '<div class="kv"><span>Minimum rainfall</span><strong>' + num(sp.rainMinMm) + ' mm/yr</strong></div>' +
        '<div class="kv"><span>Minimum forest</span><strong>' + num(sp.forestMinPct) + '%</strong></div></div>' +
        '<p class="source-note">Prototype species profile · ' + num(sp.gbifNepalRecords) + ' GBIF Nepal records (not population size)</p>' +
        '<div class="step-head"><span class="step-num">02</span><h3>Habitat</h3></div>' +
        '<div class="form-field"><label for="habitatSelect">Habitat (or click a map marker)</label><select class="select" id="habitatSelect">' +
          WE.DATA.habitats.map(function (h) { return '<option ' + (h.name === state.habitat ? 'selected' : '') + '>' + esc(h.name) + '</option>'; }).join('') + '</select></div>' +
        '<div class="kv-grid"><div class="kv"><span>Region</span><strong>' + esc(hb.region) + '</strong></div>' +
        '<div class="kv"><span>Elevation</span><strong>' + num(hb.elevationM) + ' m</strong></div>' +
        '<div class="kv"><span>Forest / water</span><strong>' + num(hb.forestCoverPct) + '% · ' + num(hb.waterScore) + '/100</strong></div>' +
        '<div class="kv"><span>Fire / flood risk</span><strong>' + num(hb.fireRisk) + ' · ' + num(hb.floodRisk) + ' (prototype)</strong></div></div>' +
        '<div class="step-head"><span class="step-num">03</span><h3>Climate scenario</h3></div>' +
        '<div class="preset-row" role="group" aria-label="Scenario presets">' + Object.keys(PRESETS).map(function (k) {
          return '<button type="button" class="preset-btn ' + (state.preset === k ? 'active' : '') + '" data-preset="' + k + '">' + PRESETS[k].label + '</button>';
        }).join('') + '<button type="button" class="preset-btn ' + (state.preset === 'custom' ? 'active' : '') + '" data-preset="custom">Custom</button></div>' +
        SLIDERS.map(function (cfg) {
          var key = cfg[0];
          return '<div class="slider-row"><div class="slider-head"><label for="slider-' + key + '">' + cfg[1] + '</label>' +
            '<span class="slider-value" id="value-' + key + '">' + sliderLabel(key, state.scenario[key]) + '</span></div>' +
            '<input class="range" id="slider-' + key + '" data-slider="' + key + '" type="range" min="' + cfg[2] + '" max="' + cfg[3] + '" step="' + cfg[4] + '" value="' + state.scenario[key] + '" aria-describedby="help-' + key + '">' +
            '<p class="small muted" id="help-' + key + '">' + cfg[6] + ' Range ' + cfg[2] + ' to ' + cfg[3] + cfg[5] + '.</p></div>';
        }).join('') +
        '<button type="button" class="btn btn-primary btn-block" id="analyzeButton"><i data-lucide="radar"></i> Analyze Habitat</button>' +
        '<p class="source-note" role="status" id="predictStatus">' + (state.backendOnline ? 'Prediction via backend API.' : 'Backend offline — local detector, numerically identical for the demo.') + '</p>' +
      '</section>' +
      '<section class="stack" aria-label="Evidence">' +
        '<div class="card card-pad"><div class="row"><h3>Real Nepal map</h3><a class="btn btn-ghost btn-sm" href="#/map">Open full map</a></div>' +
        '<div class="mini-map leaflet-box" id="miniMap" aria-label="Mini Nepal data map"></div>' +
        '<p class="source-note">geoBoundaries districts + GBIF points + risk markers. Click a habitat marker to select it. Google Maps context is on the Map page.</p></div>' +
        '<div class="chart-card"><h3>Tree cover loss, Nepal</h3><div class="chart-box"><canvas id="forestChart" aria-label="Forest loss chart 2001 to 2024"></canvas></div>' +
        '<p class="source-note">Observed dataset · Global Forest Watch via OWID · hectares/year · 2009 peak 5,028 ha highlighted · loss ≠ deforestation automatically</p></div>' +
        '<div class="chart-card"><h3>Temperature anomaly, Nepal</h3><div class="chart-box"><canvas id="tempChart" aria-label="Temperature anomaly chart"></canvas></div>' +
        '<p class="source-note">Observed dataset · Our World in Data · °C anomaly, zero baseline · +0.87°C in 2024</p></div>' +
      '</section>' +
      '<section class="stack" aria-label="Result and alternatives">' + resultCard(false) +
        '<div class="card card-pad"><div class="row"><h3>Alternative refuges</h3><a class="btn btn-ghost btn-sm" href="#/alternatives">Compare all</a></div>' +
        '<div id="detectorAlts"></div></div>' +
        '<div class="card card-pad"><h3>Ranger report</h3><p class="muted">Download from the same prediction state shown here.</p>' +
        '<div class="row"><button type="button" class="btn btn-secondary btn-sm" data-report="text">Text</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-report="json">JSON</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-report="csv">CSV alternatives</button>' +
        '<a class="btn btn-ghost btn-sm" href="#/report">Print handout</a></div></div>' +
      '</section></div>';
    var altsBox = root.querySelector('#detectorAlts');
    altsBox.innerHTML = altCards(4); bindAltButtons(altsBox);
    WE.Charts.forest(root.querySelector('#forestChart'), forestSeries());
    WE.Charts.temperature(root.querySelector('#tempChart'), tempSeries());
    WE.Map.init(root.querySelector('#miniMap'), { habitats: WE.DATA.habitats, risks: state.risks, selected: state.habitat, mini: true,
      layers: { districts: true, provinces: false, points: true, habitats: true },
      onSelect: function (name) { state.habitat = name; predict(false).then(render); } });
    var debounced = UI.debounce(function () { predict(false).then(render); }, 350);
    root.querySelectorAll('[data-slider]').forEach(function (input) {
      input.addEventListener('input', function () {
        var key = input.getAttribute('data-slider');
        state.scenario[key] = Number(input.value); state.preset = 'custom';
        var label = root.querySelector('#value-' + key);
        if (label) label.textContent = sliderLabel(key, input.value);
        debounced();
      });
    });
    root.querySelectorAll('[data-species]').forEach(function (b) {
      b.addEventListener('click', function () { state.species = b.getAttribute('data-species'); predict(false).then(render); });
    });
    var search = root.querySelector('#speciesSearch');
    search.addEventListener('input', function () {
      var q = search.value.toLowerCase();
      root.querySelectorAll('[data-species]').forEach(function (b) {
        b.style.display = b.getAttribute('data-species').toLowerCase().indexOf(q) > -1 ? '' : 'none';
      });
    });
    root.querySelector('#habitatSelect').addEventListener('change', function (e) {
      state.habitat = e.target.value; predict(false).then(render);
    });
    root.querySelectorAll('[data-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-preset');
        if (key !== 'custom') { state.preset = key; state.scenario = Object.assign({}, PRESETS[key].scenario); }
        else state.preset = 'custom';
        predict(false).then(render);
      });
    });
    root.querySelector('#analyzeButton').addEventListener('click', function () {
      var btn = this; btn.disabled = true; btn.textContent = 'Analyzing…';
      predict(true).then(function () { render(); });
    });
    root.querySelectorAll('[data-report]').forEach(function (b) {
      b.addEventListener('click', function () {
        WE.Report.download(state, b.getAttribute('data-report')).then(function (via) {
          UI.toast('Report downloaded (' + via + ').');
        });
      });
    });
    WE.Motion.reveal(root);
  }

  /* ---------- ALTERNATIVES ---------- */
  function renderAlternatives(root) {
    root.innerHTML = sectionHead('Alternative Finder', 'Discover the Refuge', 'Ranked for ' + state.species + ' under the same simulated scenario as ' + state.habitat + '.') +
      resultCard(true) + '<div style="height:20px"></div>' + altCards(4) +
      '<section class="card card-pad" style="margin-top:20px"><h3>Habitat comparison</h3><div id="compareBox"><p class="muted">Loading comparison…</p></div></section>';
    bindAltButtons(root);
    loadCompare().then(function () {
      var box = root.querySelector('#compareBox'); if (!box || !state.compare) return;
      box.innerHTML = '<p>' + esc(state.compare.summary || '') + '</p><div class="table-wrap"><table class="data-table compare-table">' +
        '<thead><tr><th>Field</th><th>' + esc(state.habitat) + '</th><th>' + esc(state.compareHabitat) + '</th><th>Difference</th></tr></thead><tbody>' +
        (state.compare.comparison || []).map(function (row) {
          return '<tr><td>' + esc(row.label) + '</td><td>' + num(row.current, 1) + ' ' + esc(row.unit) + '</td><td>' + num(row.alternative, 1) + ' ' + esc(row.unit) + '</td><td>' + UI.signed(row.difference, ' ' + row.unit) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="source-note">Future values are simulated scenario outputs from prototype profiles. Water/area are prototype profile values.</p>';
      UI.icons();
    });
    WE.Motion.reveal(root);
  }

  /* ---------- MAP (Leaflet data map + Google Maps) ---------- */
  function renderMap(root) {
    var hb = habitat();
    var google = state.mapView === 'google';
    root.innerHTML = sectionHead('Interactive Nepal Map', 'Real geography, real records', 'Data Map carries Wild Escape risk, district and GBIF layers. Google Maps adds road, terrain and satellite context for the selected habitat.') +
      '<div class="map-layout"><section class="card map-card">' +
      '<div class="map-toolbar"><div class="row" role="tablist" aria-label="Map view">' +
        '<button type="button" role="tab" aria-selected="' + (!google) + '" class="map-toggle ' + (!google ? 'active' : '') + '" data-map-view="data"><i data-lucide="layers"></i> Data Map (Leaflet)</button>' +
        '<button type="button" role="tab" aria-selected="' + google + '" class="map-toggle ' + (google ? 'active' : '') + '" data-map-view="google"><i data-lucide="globe"></i> Google Maps</button></div>' +
        '<div class="row"><input class="input" id="mapSearch" type="search" placeholder="Search habitat…" aria-label="Search habitat on map" list="habitatList">' +
        '<datalist id="habitatList">' + WE.DATA.habitats.map(function (h) { return '<option value="' + esc(h.name) + '">'; }).join('') + '</datalist>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="mapReset">Reset Nepal view</button>' +
        '<a class="btn btn-secondary btn-sm" target="_blank" rel="noopener" href="' + WE.Map.googleOpenUrl(hb) + '">Open in Google Maps</a></div></div>' +
      (google
        ? '<div class="google-wrap"><iframe class="google-frame leaflet-box" id="googleFrame" title="Google Maps — ' + esc(hb.name) + ', Nepal" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>' +
          '<p class="map-fallback-msg" id="googleFallback" hidden>Google Maps could not load (offline or blocked). The Data Map (Leaflet) remains fully functional with real Nepal boundaries, GBIF points and risk markers.</p>' +
          '<p class="source-note">Google Maps shows roads/terrain/satellite context centered on ' + esc(hb.name) + ' (' + hb.lat + ', ' + hb.lon + '). Wild Escape risk, district and GBIF layers are on the Data Map. Keyless embed — no API key.</p></div>'
        : '<div class="leaflet-box" id="mainMap" aria-label="Nepal data map with district boundaries, GBIF points and habitat risk markers"></div>' +
          '<div class="map-legend" aria-label="Risk legend"><strong>Risk for ' + esc(state.species) + ':</strong>' +
          '<span><span class="legend-dot" style="background:#347A58"></span>SAFE</span>' +
          '<span><span class="legend-dot" style="background:#D99A32"></span>WARNING</span>' +
          '<span><span class="legend-dot" style="background:#C94C4C"></span>CRITICAL</span>' +
          '<span><span class="legend-dot" style="background:#7FC3E8"></span>GBIF record</span></div>' +
          '<fieldset class="layer-list"><legend>Layers</legend>' +
          [['districts', 'District boundaries (75)'], ['provinces', 'Province boundaries (7)'], ['points', 'GBIF occurrence records (1,142)'], ['habitats', 'Habitat risk markers']].map(function (cfg) {
            return '<label class="checkbox-row"><input type="checkbox" data-layer="' + cfg[0] + '" ' + (state.mapLayers[cfg[0]] ? 'checked' : '') + '> ' + cfg[1] + '</label>';
          }).join('') + '</fieldset>' +
          '<p class="source-note">Boundaries: geoBoundaries Nepal GeoJSON via backend. GBIF points are historical occurrence records — not real-time animal locations or population size. Tiles © OpenStreetMap contributors; boundaries/markers still work if tiles fail.</p>') +
      '</section>' +
      '<aside class="card map-sidebar">' + artPanel(hb.name, hb.region + ' · illustrative panel') +
        '<div class="card-pad"><div class="eyebrow">Selected habitat</div><h3>' + esc(hb.name) + '</h3>' +
        '<p class="muted">' + esc(hb.region) + ' · ' + hb.lat + '°N, ' + hb.lon + '°E</p>' + riskBadgeFor(hb.name) +
        '<div class="kv-grid"><div class="kv"><span>Elevation</span><strong>' + num(hb.elevationM) + ' m</strong></div>' +
        '<div class="kv"><span>Forest cover</span><strong>' + num(hb.forestCoverPct) + '%</strong></div>' +
        '<div class="kv"><span>Rainfall</span><strong>' + num(hb.rainfallMm) + ' mm</strong></div>' +
        '<div class="kv"><span>Water score</span><strong>' + num(hb.waterScore) + '/100</strong></div></div>' +
        '<p class="source-note">Prototype estimate — curated habitat profile, not an official real-time measurement.</p>' +
        '<h4>Top refuges for ' + esc(state.species) + '</h4>' +
        state.alternatives.map(function (a, i) {
          return '<p class="small"><strong>#' + (i + 1) + ' ' + esc(a.habitat) + '</strong> · ' + a.matchPct + '% match ' + UI.statusBadge(a.status) + '</p>';
        }).join('') +
        '<div class="row"><a class="btn btn-primary btn-sm" href="#/detector">Open in Detector</a>' +
        '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + WE.Map.googleOpenUrl(hb) + '">Directions / satellite</a></div>' +
        '</div></aside></div>';
    root.querySelectorAll('[data-map-view]').forEach(function (b) {
      b.addEventListener('click', function () { state.mapView = b.getAttribute('data-map-view'); render(); });
    });
    var search = root.querySelector('#mapSearch');
    search.addEventListener('change', function () {
      var found = WE.DATA.habitats.find(function (h) { return h.name.toLowerCase() === search.value.trim().toLowerCase(); });
      if (found) { state.habitat = found.name; predict(false).then(render); }
      else UI.toast('Habitat not found. Choose one of the 13 Nepal habitats.');
    });
    root.querySelector('#mapReset').addEventListener('click', function () {
      if (state.mapView === 'google') { render(); return; }
      if (root._mapApi) root._mapApi.reset();
    });
    if (google) {
      // Lazy-load: iframe src is set only now that the Google tab is open.
      var frame = root.querySelector('#googleFrame');
      var loaded = false;
      frame.addEventListener('load', function () { loaded = true; });
      frame.src = WE.Map.googleEmbedUrl(hb);
      setTimeout(function () {
        var fb = root.querySelector('#googleFallback');
        if (fb && !loaded && !navigator.onLine) fb.hidden = false;
        else if (fb && !loaded) { /* slow networks: keep waiting, message stays hidden */ }
      }, 6000);
      if (!navigator.onLine) root.querySelector('#googleFallback').hidden = false;
    } else {
      root._mapApi = WE.Map.init(root.querySelector('#mainMap'), {
        habitats: WE.DATA.habitats, risks: state.risks, selected: state.habitat,
        layers: state.mapLayers, focusSelected: false,
        onSelect: function (name) { state.habitat = name; predict(false).then(render); }
      });
      root.querySelectorAll('[data-layer]').forEach(function (box) {
        box.addEventListener('change', function () {
          state.mapLayers[box.getAttribute('data-layer')] = box.checked; render();
        });
      });
    }
    WE.Motion.reveal(root);
  }

  /* ---------- SPECIES ---------- */
  function renderSpecies(root) {
    root.innerHTML = sectionHead('Species Explorer', 'Six flagship species', 'Conservation status as listed in prototype profiles; GBIF counts are records, not population size.') +
      '<div class="card-grid">' + WE.DATA.species.map(function (sp) {
        return '<article class="card profile-card reveal">' + artPanel(sp.name, sp.scientificName + ' · illustrative panel', 'art-species') +
          '<div class="card-pad"><div class="row"><span class="badge">' + esc(sp.iucnStatus) + '</span><span class="small muted">' + num(sp.gbifNepalRecords) + ' GBIF records</span></div>' +
          '<h3>' + esc(sp.name) + '</h3><p class="muted"><em>' + esc(sp.scientificName) + '</em></p><p class="small">' + esc(sp.description || '') + '</p>' +
          '<p class="small muted">' + num(sp.elevMinM) + '–' + num(sp.elevMaxM) + ' m · ' + sp.tempMinC + '–' + sp.tempMaxC + '°C · rain ≥ ' + num(sp.rainMinMm) + ' mm</p>' +
          '<div class="row"><a class="btn btn-secondary btn-sm" href="#/species/' + UI.slug(sp.name) + '">Species detail</a>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-launch-species="' + esc(sp.name) + '">Detector</button></div></div></article>';
      }).join('') + '</div>';
    bindLaunch(root); WE.Motion.reveal(root);
  }
  function renderSpeciesDetail(root, slugName) {
    var sp = WE.DATA.species.find(function (s) { return UI.slug(s.name) === slugName; }) || species();
    root.innerHTML = '<p><a href="#/species">← All species</a></p>' +
      '<section class="detail-hero card reveal">' + artPanel(sp.name, sp.scientificName + ' · illustrative landscape panel — not a photograph', 'art-species') +
      '<div class="card-pad"><div class="eyebrow">Species detail · ' + esc(sp.iucnStatus) + '</div><h1 class="section-title">' + esc(sp.name) + '</h1>' +
      '<p class="muted"><em>' + esc(sp.scientificName) + '</em></p><p>' + esc(sp.description || '') + '</p>' +
      '<p><strong>Main threats:</strong> ' + esc(sp.mainThreats || '') + '</p><p><strong>Conservation action:</strong> ' + esc(sp.conservationAction || '') + '</p>' +
      '<div class="row"><button type="button" class="btn btn-primary" data-launch-species="' + esc(sp.name) + '">Launch Detector</button>' +
      '<a class="btn btn-secondary" href="#/board">Discovery Board</a></div></div></section>' +
      '<section class="detail-grid"><div class="card card-pad"><h3>Habitat requirements</h3><div class="kv-grid">' +
      kv('Temperature range', sp.tempMinC + '–' + sp.tempMaxC + '°C') + kv('Elevation range', num(sp.elevMinM) + '–' + num(sp.elevMaxM) + ' m') +
      kv('Minimum rainfall', num(sp.rainMinMm) + ' mm/yr') + kv('Minimum forest', num(sp.forestMinPct) + '%') +
      kv('Water need (prototype)', num(sp.waterNeed) + '/100') + kv('Heat sensitivity', sp.heatSensitivity + '×') + '</div>' +
      '<p class="source-note">Prototype profile values — curated model inputs, not verified field measurements. Climate sensitivity rises with heat sensitivity.</p></div>' +
      '<div class="card card-pad"><h3>Known habitats</h3>' + sp.knownHabitats.map(function (name) {
        return '<p class="row"><a href="#/habitats/' + UI.slug(name) + '">' + esc(name) + '</a>' + riskBadgeFor(name) + '</p>';
      }).join('') + '<p class="source-note">' + num(sp.gbifNepalRecords) + ' GBIF Nepal occurrence records in dataset. Records show where the species was recorded, not population size.</p></div></section>' +
      '<section>' + sectionHead('Related species', 'Keep exploring', '') + '<div class="species-strip">' +
      WE.DATA.species.filter(function (s) { return s.name !== sp.name; }).slice(0, 3).map(function (s) {
        return '<article class="card species-card">' + artPanel(s.name, s.scientificName) + '<div class="card-pad"><h3>' + esc(s.name) + '</h3><p class="muted small"><em>' + esc(s.scientificName) + '</em></p><a class="btn btn-secondary btn-sm" href="#/species/' + UI.slug(s.name) + '">Explore</a></div></article>';
      }).join('') + '</div></section>';
    bindLaunch(root); WE.Motion.reveal(root);
  }
  function kv(label, value) { return '<div class="kv"><span>' + esc(label) + '</span><strong>' + esc(value) + '</strong></div>'; }
  function bindLaunch(root) {
    root.querySelectorAll('[data-launch-species]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.species = b.getAttribute('data-launch-species');
        var sp = species();
        if (sp.knownHabitats.length) state.habitat = sp.knownHabitats[0];
        predict(false).then(function () { location.hash = '#/detector'; render(); });
      });
    });
  }

  /* ---------- HABITATS ---------- */
  function renderHabitats(root) {
    var regions = ['all'].concat(Array.from(new Set(WE.DATA.habitats.map(function (h) { return h.region; }))));
    var list = WE.DATA.habitats.filter(function (h) {
      return (state.habitatRegion === 'all' || h.region === state.habitatRegion) &&
        h.name.toLowerCase().indexOf(state.habitatSearch.toLowerCase()) > -1;
    });
    if (state.habitatSort === 'elevation') list = list.slice().sort(function (a, b) { return b.elevationM - a.elevationM; });
    else if (state.habitatSort === 'risk') list = list.slice().sort(function (a, b) {
      var ra = state.risks.find(function (r) { return r.habitat === a.name; }), rb = state.risks.find(function (r) { return r.habitat === b.name; });
      return (rb ? rb.riskScore : 0) - (ra ? ra.riskScore : 0);
    });
    else list = list.slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    root.innerHTML = sectionHead('Habitat Explorer', '13 Nepal habitats', 'Prototype profile values are curated model inputs, not official real-time measurements.') +
      '<div class="toolbar card card-pad"><input class="input" id="habitatSearch" type="search" placeholder="Search habitat…" value="' + esc(state.habitatSearch) + '" aria-label="Search habitats">' +
      '<select class="select" id="habitatRegion" aria-label="Filter by region">' + regions.map(function (r) {
        return '<option value="' + esc(r) + '" ' + (state.habitatRegion === r ? 'selected' : '') + '>' + (r === 'all' ? 'All regions' : esc(r)) + '</option>';
      }).join('') + '</select>' +
      '<select class="select" id="habitatSort" aria-label="Sort habitats">' +
      [['name', 'Sort: name'], ['elevation', 'Sort: elevation'], ['risk', 'Sort: contextual risk']].map(function (o) {
        return '<option value="' + o[0] + '" ' + (state.habitatSort === o[0] ? 'selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select><span class="badge">' + list.length + ' habitats</span></div>' +
      '<div class="habitat-grid">' + list.map(function (h, i) {
        return '<article class="card habitat-card ' + (i % 5 === 0 ? 'tall' : '') + ' reveal">' + artPanel(h.name, h.region + ' · illustrative panel') +
          '<div class="card-pad"><div class="row"><span class="eyebrow">' + esc(WE.Editorial.habitatType(h)) + '</span>' + riskBadgeFor(h.name) + '</div>' +
          '<h3>' + esc(h.name) + '</h3><p class="muted small">' + esc(h.region) + ' · ' + num(h.elevationM) + ' m · ' + num(h.areaKm2) + ' km² · forest ' + num(h.forestCoverPct) + '%</p>' +
          '<div class="row"><a class="btn btn-secondary btn-sm" href="#/habitats/' + UI.slug(h.name) + '">Habitat detail</a>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-use-habitat="' + esc(h.name) + '">Use in Detector</button></div></div></article>';
      }).join('') + '</div>' +
      '<section class="card card-pad" style="margin-top:20px"><h3>All habitat profiles</h3><div class="table-wrap"><table class="data-table">' +
      '<thead><tr><th>Habitat</th><th>Region</th><th>Elevation</th><th>Temp</th><th>Rainfall</th><th>Forest</th><th>Water</th><th>Status</th></tr></thead><tbody>' +
      list.map(function (h) {
        return '<tr><td><a href="#/habitats/' + UI.slug(h.name) + '">' + esc(h.name) + '</a></td><td>' + esc(h.region) + '</td><td>' + num(h.elevationM) + ' m</td><td>' + num(h.meanTempC, 1) + '°C</td><td>' + num(h.rainfallMm) + ' mm</td><td>' + num(h.forestCoverPct) + '%</td><td>' + num(h.waterScore) + '/100</td><td>' + riskBadgeFor(h.name) + '</td></tr>';
      }).join('') + '</tbody></table></div><p class="source-note">Prototype estimates — curated habitat profiles, not official real-time measurements.</p></section>';
    root.querySelector('#habitatSearch').addEventListener('input', UI.debounce(function (e) { state.habitatSearch = e.target.value; render(); }, 250));
    root.querySelector('#habitatRegion').addEventListener('change', function (e) { state.habitatRegion = e.target.value; render(); });
    root.querySelector('#habitatSort').addEventListener('change', function (e) { state.habitatSort = e.target.value; render(); });
    root.querySelectorAll('[data-use-habitat]').forEach(function (b) {
      b.addEventListener('click', function () { state.habitat = b.getAttribute('data-use-habitat'); predict(false).then(function () { location.hash = '#/detector'; render(); }); });
    });
    WE.Motion.reveal(root);
  }
  function renderHabitatDetail(root, slugName) {
    var h = WE.DATA.habitats.find(function (x) { return UI.slug(x.name) === slugName; }) || habitat();
    var keySpecies = WE.DATA.species.filter(function (s) { return s.knownHabitats.indexOf(h.name) > -1; });
    root.innerHTML = '<p><a href="#/habitats">← All habitats</a></p>' +
      '<section class="detail-hero card reveal">' + artPanel(h.name, h.region + ' · illustrative landscape panel') +
      '<div class="card-pad"><div class="eyebrow">' + esc(h.region) + ' · ' + esc(WE.Editorial.habitatType(h)) + '</div>' +
      '<h1 class="section-title">' + esc(h.name) + '</h1><p class="muted">' + h.lat + '°N, ' + h.lon + '°E · ' + num(h.areaKm2) + ' km²</p>' + riskBadgeFor(h.name) +
      '<div class="row"><button type="button" class="btn btn-primary" data-use-habitat="' + esc(h.name) + '">Analyze in Detector</button>' +
      '<a class="btn btn-secondary" href="#/map">View on map</a>' +
      '<a class="btn btn-ghost" target="_blank" rel="noopener" href="' + WE.Map.googleOpenUrl(h) + '">Open in Google Maps</a></div></div></section>' +
      '<section class="detail-grid"><div class="card card-pad"><h3>Habitat profile</h3><div class="kv-grid">' +
      kv('Elevation', num(h.elevationM) + ' m') + kv('Mean temperature', num(h.meanTempC, 1) + '°C') +
      kv('Rainfall', num(h.rainfallMm) + ' mm/yr') + kv('Forest cover', num(h.forestCoverPct) + '%') +
      kv('Water score', num(h.waterScore) + '/100') + kv('Area', num(h.areaKm2) + ' km²') +
      kv('Fire risk (prototype)', num(h.fireRisk) + '/100') + kv('Flood risk (prototype)', num(h.floodRisk) + '/100') +
      kv('Encroachment (prototype)', num(h.encroachment) + '/100') + kv('Coordinates', h.lat + ', ' + h.lon) + '</div>' +
      '<p class="caveat">Prototype estimate — curated model inputs, not verified field measurements or official real-time data.</p></div>' +
      '<div class="card card-pad"><h3>Key species here</h3>' + (keySpecies.length ? keySpecies.map(function (s) {
        return '<p class="row"><a href="#/species/' + UI.slug(s.name) + '">' + esc(s.name) + '</a><span class="badge">' + esc(s.iucnStatus) + '</span></p>';
      }).join('') : '<p class="muted">No flagship species profile lists this as a known habitat.</p>') +
      '<h3>Alternative refuges</h3>' + state.alternatives.map(function (a, i) {
        return '<p class="small"><strong>#' + (i + 1) + ' ' + esc(a.habitat) + '</strong> · ' + a.matchPct + '% match ' + UI.statusBadge(a.status) + '</p>';
      }).join('') + '</div></section>';
    root.querySelectorAll('[data-use-habitat]').forEach(function (b) {
      b.addEventListener('click', function () { state.habitat = b.getAttribute('data-use-habitat'); predict(false).then(function () { location.hash = '#/detector'; render(); }); });
    });
    WE.Motion.reveal(root);
  }

  /* ---------- DISCOVERY BOARD ---------- */
  function pins() {
    var out = [];
    WE.DATA.species.forEach(function (sp, i) {
      out.push({ id: 'species-' + UI.slug(sp.name), type: 'species', title: sp.name, sub: sp.scientificName + ' · ' + sp.iucnStatus,
        text: sp.description, meta: num(sp.gbifNepalRecords) + ' GBIF Nepal records', href: '#/species/' + UI.slug(sp.name), h: 'h' + (i % 4 + 1) });
    });
    WE.DATA.habitats.forEach(function (h, i) {
      var r = state.risks.find(function (x) { return x.habitat === h.name; });
      out.push({ id: 'habitat-' + UI.slug(h.name), type: 'habitats', title: h.name, sub: h.region,
        text: WE.Editorial.habitatType(h) + ' · ' + num(h.elevationM) + ' m · forest ' + num(h.forestCoverPct) + '%',
        meta: r ? r.status + ' · risk ' + r.riskScore + '/100 for ' + state.species : 'Prototype profile', href: '#/habitats/' + UI.slug(h.name), h: 'h' + ((i + 1) % 4 + 1) });
    });
    var s = stats();
    [['Forest loss evidence', num(s.loss) + ' ha lost, 2001–2024', 'Global Forest Watch via OWID · peak 2009: 5,028 ha'],
     ['Warming evidence', '+0.87°C anomaly in 2024', 'Our World in Data · Sagarmatha +0.22°C/decade (NASA POWER)'],
     ['Fire link', 'Hotter years, more fire loss (r = 0.49)', 'Derived indicator · correlation is not causation'],
     ['Demo refuge', 'Makalu Barun 86% match', 'Red Panda demo alternative · suitability ranking, not survival probability'],
     ['Real Nepal map', '75 districts · 1,142 GBIF points', 'geoBoundaries + GBIF · records are not real-time locations'],
     ['Assistant', 'Ask in English, Roman Nepali or Devanagari', 'Grounded in project datasets · offline fallback ready']
    ].forEach(function (x, i) {
      out.push({ id: 'insight-' + i, type: 'insights', title: x[0], sub: 'Conservation insight', text: x[1], meta: x[2], href: '#/methodology', h: 'h' + (i % 4 + 1) });
    });
    return out;
  }
  function renderBoard(root) {
    var all = pins().filter(function (p) {
      return (state.boardFilter === 'all' || p.type === state.boardFilter) &&
        (p.title + ' ' + p.sub).toLowerCase().indexOf(state.boardSearch.toLowerCase()) > -1;
    });
    root.innerHTML = sectionHead('Discovery Board', 'Discover Nepal\'s wild places', 'Save pins on this device. No fake likes, comments or followers — saved count is real local storage.') +
      '<div class="toolbar card card-pad"><input class="input" id="boardSearch" type="search" placeholder="Search pins…" value="' + esc(state.boardSearch) + '" aria-label="Search discovery pins">' +
      '<div class="chip-row">' + [['all', 'All'], ['species', 'Species'], ['habitats', 'Habitats'], ['insights', 'Insights']].map(function (c) {
        return '<button type="button" class="filter-chip ' + (state.boardFilter === c[0] ? 'active' : '') + '" data-board-filter="' + c[0] + '">' + c[1] + '</button>';
      }).join('') + '</div><span class="badge" id="savedCount">' + state.savedPins.length + ' saved</span></div>' +
      '<div class="masonry">' + all.map(function (p) {
        var saved = state.savedPins.indexOf(p.id) > -1;
        return '<article class="pin reveal">' + artPanel(p.title, p.sub + ' · illustrative panel', 'pin-art ' + p.h) +
          '<div class="pin-body"><div class="row"><span class="eyebrow">' + esc(p.type) + '</span>' +
          '<button type="button" class="save-btn ' + (saved ? 'saved' : '') + '" data-save-pin="' + esc(p.id) + '" aria-pressed="' + saved + '">' + (saved ? 'Saved' : 'Save') + '</button></div>' +
          '<h3><a href="' + p.href + '">' + esc(p.title) + '</a></h3><p class="small muted">' + esc(p.sub) + '</p><p class="small">' + esc(p.text || '') + '</p>' +
          '<p class="source-note">' + esc(p.meta) + '</p></div></article>';
      }).join('') + '</div>' + (all.length ? '' : '<div class="empty-state">No pins match that search.</div>');
    root.querySelector('#boardSearch').addEventListener('input', UI.debounce(function (e) { state.boardSearch = e.target.value; render(); }, 250));
    root.querySelectorAll('[data-board-filter]').forEach(function (b) {
      b.addEventListener('click', function () { state.boardFilter = b.getAttribute('data-board-filter'); render(); });
    });
    root.querySelectorAll('[data-save-pin]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-save-pin');
        var idx = state.savedPins.indexOf(id);
        if (idx > -1) state.savedPins.splice(idx, 1); else state.savedPins.push(id);
        persist(); render();
        UI.toast(idx > -1 ? 'Pin removed.' : 'Pin saved on this device.');
      });
    });
    WE.Motion.reveal(root);
  }

  /* ---------- ASSISTANT ---------- */
  function renderAssistant(root) {
    var r = state.result;
    var suggestions = ['Why is this habitat classified as critical?', 'Why is Makalu Barun a suitable alternative?',
      'What causes forest stress?', 'Explain match score vs risk score', 'red panda kina critical cha?', 'नेपालमा कति जङ्गल हरायो?'];
    root.innerHTML = sectionHead('Assistant AI', 'Ask Wild Escape', 'Grounded in project datasets and the current prediction. English, Roman Nepali and Devanagari supported. Keys stay in the backend — never in this page.') +
      '<div class="chat-layout"><section class="card card-pad"><div class="row"><span class="badge">' + esc(state.providerNote) + '</span>' +
      '<span class="badge">' + (state.backendOnline ? 'Backend connected' : 'Offline fallback') + '</span></div>' +
      '<div class="suggest-row">' + suggestions.map(function (q) {
        return '<button type="button" class="chip" data-question="' + esc(q) + '">' + esc(q) + '</button>';
      }).join('') + '</div>' +
      '<div class="chat-log" id="chatLog" aria-live="polite">' +
      (state.chatLog.length ? state.chatLog.map(function (m) {
        return '<div class="msg ' + (m.role === 'user' ? 'msg-user' : 'msg-ai') + '"><p>' + esc(m.text) + '</p>' +
          (m.meta ? '<p class="msg-meta">' + esc(m.meta) + '</p>' : '') + '</div>';
      }).join('') : '<div class="msg msg-ai"><p>Namaste. Ask me why a habitat is critical, which refuge is safer, or what the forest and climate data say.</p><p class="msg-meta">Offline grounded assistant ready</p></div>') +
      '</div>' +
      '<form class="chat-form" id="chatForm"><label class="sr-only" for="chatInput">Ask a question</label>' +
      '<input class="input" id="chatInput" type="text" placeholder="Ask in English, Roman Nepali or नेपाली…" autocomplete="off">' +
      '<button type="submit" class="btn btn-primary"><i data-lucide="send"></i> Ask</button></form></section>' +
      '<aside class="card card-pad context-panel"><div class="eyebrow">Current prediction context</div>' +
      (r ? '<h3>' + esc(state.species) + ' · ' + esc(state.habitat) + '</h3>' + UI.statusBadge(r.status) +
        '<p><strong>' + r.riskScore + '/100</strong> under +' + state.scenario.tempRise + '°C, rain ' + state.scenario.rainChange + '%, forest loss ' + state.scenario.forestLoss + '%.</p>' +
        '<p class="small muted">Top refuge: ' + esc(state.alternatives[0] ? state.alternatives[0].habitat + ' (' + state.alternatives[0].matchPct + '% match)' : '—') + '</p>'
        : '<p class="muted">Run the detector first.</p>') +
      '<p class="source-note">Provider order: Groq → Gemini → NVIDIA NIM → OpenRouter → Offline grounded assistant. The assistant must not invent ecological facts or present prototype data as verified field research.</p>' +
      '<a class="btn btn-secondary btn-sm" href="#/detector">Change scenario</a></aside></div>';
    function ask(question) {
      if (!question.trim()) return;
      state.chatLog.push({ role: 'user', text: question });
      state.chatHistory.push({ role: 'user', content: question });
      render();
      WE.Chat.ask(question, state).then(function (res) {
        state.chatLog.push({ role: 'ai', text: res.answer, meta: res.provider + (res.offline ? ' · offline' : ' · live provider') });
        state.chatHistory.push({ role: 'assistant', content: res.answer });
        if (state.route === 'assistant') render();
      });
    }
    root.querySelector('#chatForm').addEventListener('submit', function (e) {
      e.preventDefault(); ask(root.querySelector('#chatInput').value);
    });
    root.querySelectorAll('[data-question]').forEach(function (b) {
      b.addEventListener('click', function () { ask(b.getAttribute('data-question')); });
    });
    var log = root.querySelector('#chatLog');
    if (log) log.scrollTop = log.scrollHeight;
    WE.Motion.reveal(root);
  }

  /* ---------- METHODOLOGY + REPORT ---------- */
  var FALLBACK_DATASETS = [
    ['Nepal tree cover loss', 'Global Forest Watch / Our World in Data', '2001–2024', '52,133 ha total; agriculture 23,320 ha; wildfire 4,845 ha; 2009 peak 5,028 ha.', 'Tree cover loss includes fire, harvest and disturbance; not equal to deforestation.'],
    ['GBIF species occurrences', 'GBIF', 'Downloaded 2026-12-20', '1,142 map points; tiger 316, rhino 803, elephant 195, red panda 35, snow leopard 12, gharial 428 records.', 'Occurrence records are not population size or real-time locations.'],
    ['NASA POWER climate points', 'NASA POWER', '1981–2025 monthly', '7 habitat points; Sagarmatha +0.22°C/decade, Kanchenjunga +0.20°C/decade.', 'Point data, annualised by Wild Escape; grid elevation artefacts possible.'],
    ['Temperature anomaly & CO₂', 'Our World in Data', '1940–2025', 'Anomaly +0.87°C in 2024, +0.96°C in 2025; CO₂ 16.1 Mt in 2025.', 'National series; local habitat change can differ.'],
    ['Nepal boundaries', 'geoBoundaries gbOpen', 'Current release', 'Country outline, 7 provinces, 75 districts GeoJSON.', 'Administrative boundaries, not protected-area polygons.'],
    ['Forest area share', 'FAO via OWID / World Bank', '1990–2025', '40.10% (1990) to 43.71% (2025) of land area.', 'National average can hide local habitat loss.'],
    ['ERA5 / Open-Meteo climate', 'Open-Meteo / ERA5', '1990–2024 daily', 'Supporting temperature/rainfall series for habitat points.', 'High-mountain grid points show elevation artefacts; used with caution.'],
    ['Species & habitat profiles', 'Curated prototype profiles', 'Prototype', '6 species, 13 habitats with thresholds and baseline scores.', 'Prototype model inputs, not verified field measurements.'],
    ['WDPA / ICIMOD / WorldClim', 'Protected Planet · ICIMOD · WorldClim', 'Pending', 'Protected-area polygons, land cover and climate surfaces are planned.', 'Data currently unavailable in this prototype — shown honestly, never invented.']
  ];
  function renderMethodology(root) {
    var datasets = state.datasets && state.datasets.length ? state.datasets.map(function (d) {
      return [d.name, d.publisher, d.period, (d.coverage || '') + ' · ' + (d.units || '') + ' · status: ' + d.status, d.limitations];
    }) : FALLBACK_DATASETS;
    root.innerHTML = sectionHead('Methodology & Datasets', 'How Wild Escape works', 'Scientific credibility for judges and researchers — understandable first, technical underneath.') +
      '<section class="split"><div class="card card-pad"><div class="eyebrow">Detector AI</div><h3>Ecological stress model</h3>' +
      '<p class="formula">risk = 0.24·heat + 0.14·rain + 0.20·forest + 0.10·water + 0.10·elevation + 0.10·threats + 0.12·scenario intensity</p>' +
      '<p>' + UI.statusBadge('SAFE') + ' risk below 45 &nbsp; ' + UI.statusBadge('WARNING') + ' 45–69 &nbsp; ' + UI.statusBadge('CRITICAL') + ' 70 or above</p>' +
      '<p>Hard ecological limits: temperature far beyond species tolerance or severe elevation mismatch forces CRITICAL. Ecological squeeze: forest far below the species minimum under a strong scenario for a heat-sensitive species scores at least 72 — the Red Panda Langtang demo path.</p>' +
      '<p class="source-note">Offline detector needs no API key and matches the backend numerically on the demo (CRITICAL 72, Makalu Barun 86%).</p></div>' +
      '<div class="card card-pad"><div class="eyebrow">Alternative Finder</div><h3>Refuge ranking</h3>' +
      '<p>Every other Nepal habitat is rescored for the same species under the same scenario. Match starts from 100 − risk, with bonuses for known habitats and elevation fit, capped at 98%.</p>' +
      '<p class="caveat">Match score is a prototype suitability ranking, not a validated probability of species survival.</p>' +
      '<div class="eyebrow">Assistant AI</div><p>Retrieval-grounded over project datasets, bilingual, provider fallback Groq → Gemini → NVIDIA NIM → OpenRouter → Offline. Not fine-tuned; grounding + evaluation is the honest one-day method.</p></div></section>' +
      '<section>' + sectionHead('Public datasets', 'Real data, traceable sources', 'Downloaded public datasets are separated from curated prototype profiles.') +
      '<div class="dataset-grid">' + datasets.map(function (d) {
        return '<article class="card dataset-card reveal"><div class="eyebrow">' + esc(d[1]) + '</div><h3>' + esc(d[0]) + '</h3>' +
          '<p class="small muted">' + esc(d[2]) + '</p><p class="small">' + esc(d[3]) + '</p><p class="source-note">Limitation: ' + esc(d[4]) + '</p></article>';
      }).join('') + '</div></section>' +
      '<section class="split"><div class="card card-pad"><h3>Limitations</h3><ul class="action-list">' +
      ['Curated profiles are prototype inputs, not real-time ranger measurements.', 'GBIF records do not represent population size.', 'Tree cover loss is not automatically deforestation.', 'Correlation (r = 0.49 fire link) does not prove causation.', 'User scenarios are simulated, not observed futures.', 'Wild Escape is decision support, not an official alert system.']
        .map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="card card-pad"><h3>Roadmap</h3><ul class="action-list">' +
      ['WDPA protected-area polygons and ICIMOD land-cover layers.', 'District-level forest loss with a free GFW API key.', 'WorldClim / CMIP6 future climate projections.', 'Field-verified profiles with park authorities.', 'Nepali-first ranger mobile mode and corridor connectivity analysis.']
        .map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div></section>';
    WE.Motion.reveal(root);
  }
  function renderReport(root) {
    var r = state.result;
    root.innerHTML = sectionHead('Report Generator', 'Ranger handout', 'Generated from the same prediction state shown in the Detector.') +
      '<div class="report-grid"><section class="card card-pad"><h3>Download</h3>' +
      '<p class="muted">Backend report API first, local generation offline. Same numbers either way.</p>' +
      '<div class="row"><button type="button" class="btn btn-primary" data-report="text">Download text report</button>' +
      '<button type="button" class="btn btn-secondary" data-report="json">Download JSON</button>' +
      '<button type="button" class="btn btn-secondary" data-report="csv">Download CSV alternatives</button>' +
      '<button type="button" class="btn btn-ghost" id="printButton">Print handout</button></div>' +
      '<p class="source-note">Report includes scenario, risk, stress reasons, ranger actions, ranked alternatives, sources and prototype disclaimer.</p></section>' +
      '<section class="card handout" id="handout"><div class="eyebrow">Wild Escape · Team Stallion</div>' +
      '<h2 class="serif">Ranger Handout</h2><p><strong>' + esc(state.species) + '</strong> · ' + esc(state.habitat) + '</p>' +
      '<p>Scenario (simulated): +' + state.scenario.tempRise + '°C, rainfall ' + state.scenario.rainChange + '%, forest loss ' + state.scenario.forestLoss + '%</p>' +
      (r ? '<p>' + UI.statusBadge(r.status) + ' <strong>Risk ' + r.riskScore + '/100</strong> · future ' + num(r.futureTempC, 1) + '°C, ' + num(r.futureRainMm) + ' mm, ' + num(r.futureForestPct, 1) + '% forest</p>' +
        stressBars(r) + '<h3>Ranger actions (prototype guidance)</h3><ul class="action-list">' +
        (r.actions || []).map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>' +
        '<h3>Alternative refuges</h3>' + state.alternatives.map(function (a, i) {
          return '<p class="small"><strong>#' + (i + 1) + ' ' + esc(a.habitat) + '</strong> · ' + a.matchPct + '% match · ' + a.status + ' · risk ' + a.riskScore + '/100</p>';
        }).join('') : '<p>Run the detector first.</p>') +
      '<p class="source-note">Sources: Global Forest Watch/OWID (52,133 ha loss 2001–2024), GBIF (1,142 points), NASA POWER, FAO, geoBoundaries. Prototype decision support — field verification required. Match is not survival probability.</p>' +
      '</section></div>';
    root.querySelectorAll('[data-report]').forEach(function (b) {
      b.addEventListener('click', function () {
        WE.Report.download(state, b.getAttribute('data-report')).then(function (via) { UI.toast('Report downloaded (' + via + ').'); });
      });
    });
    root.querySelector('#printButton').addEventListener('click', function () {
      var area = document.getElementById('printArea');
      area.innerHTML = root.querySelector('#handout').outerHTML;
      window.print();
    });
    WE.Motion.reveal(root);
  }

  /* ---------- ROUTER / SHELL ---------- */
  var TITLES = { home: 'Home', detector: 'Habitat Detector', alternatives: 'Alternative Finder', map: 'Nepal Map',
    board: 'Discovery Board', species: 'Species Explorer', habitats: 'Habitat Explorer', assistant: 'Assistant AI',
    methodology: 'Methodology & Datasets', report: 'Report Generator' };
  function parseRoute() {
    var hash = (location.hash || '#/home').replace(/^#\//, '');
    var parts = hash.split('/');
    state.route = TITLES[parts[0]] ? parts[0] : 'home';
    state.routeParam = parts[1] || null;
  }
  function renderNav() {
    var active = state.route === 'alternatives' || state.route === 'report' ? 'detector' : state.route;
    var stitchPage = { home: 'stitch/home.html', detector: 'stitch/detector.html', map: 'stitch/map.html', board: 'stitch/board.html',
      species: 'stitch/species.html', habitats: 'stitch/habitats.html', assistant: 'stitch/assistant.html', methodology: 'stitch/methodology.html' };
    document.getElementById('sideNav').innerHTML = NAV.map(function (n) {
      return '<a class="nav-link ' + (active === n[0] ? 'active' : '') + '" href="' + stitchPage[n[0]] + '" ' + (active === n[0] ? 'aria-current="page"' : '') + '>' +
        '<span class="nav-icon"><i data-lucide="' + n[2] + '"></i></span><span class="nav-label">' + n[1] + '</span></a>';
    }).join('') + '<a class="nav-link ' + (state.route === 'alternatives' ? 'active' : '') + '" href="stitch/alternatives.html"><span class="nav-icon"><i data-lucide="compass"></i></span><span class="nav-label">Alternatives</span></a>' +
      '<a class="nav-link ' + (state.route === 'report' ? 'active' : '') + '" href="stitch/report.html"><span class="nav-icon"><i data-lucide="file-down"></i></span><span class="nav-label">Reports</span></a>';
    var bottom = [['home', 'Home', 'house'], ['detector', 'Detector', 'radar'], ['map', 'Map', 'map'], ['board', 'Board', 'layout-grid'], ['assistant', 'Assistant', 'message-circle-question']];
    document.getElementById('bottomNav').innerHTML = bottom.map(function (n) {
      return '<a class="bottom-link ' + (active === n[0] ? 'active' : '') + '" href="' + stitchPage[n[0]] + '"><i data-lucide="' + n[2] + '"></i><span>' + n[1] + '</span></a>';
    }).join('');
    document.getElementById('topbarTitle').textContent = TITLES[state.route] || 'Wild Escape';
  }
  function render() {
    parseRoute(); renderNav();
    var root = document.getElementById('app');
    try {
      if (state.route === 'home') renderHome(root);
      else if (state.route === 'detector') renderDetector(root);
      else if (state.route === 'alternatives') renderAlternatives(root);
      else if (state.route === 'map') renderMap(root);
      else if (state.route === 'species') state.routeParam ? renderSpeciesDetail(root, state.routeParam) : renderSpecies(root);
      else if (state.route === 'habitats') state.routeParam ? renderHabitatDetail(root, state.routeParam) : renderHabitats(root);
      else if (state.route === 'board') renderBoard(root);
      else if (state.route === 'assistant') renderAssistant(root);
      else if (state.route === 'methodology') renderMethodology(root);
      else if (state.route === 'report') renderReport(root);
    } catch (err) {
      root.innerHTML = '<div class="empty-state"><h2>Something went wrong rendering this page.</h2><p>' + esc(err.message) + '</p><a class="btn btn-primary" href="#/home">Go home</a></div>';
    }
    UI.icons();
    window.scrollTo(0, 0);
  }

  /* ---------- COMMAND PALETTE ---------- */
  var commandItems = [], commandIndex = 0;
  function buildCommands() {
    commandItems = [];
    NAV.concat([['alternatives', 'Alternatives', 'compass'], ['report', 'Reports', 'file-down']]).forEach(function (n) {
      commandItems.push({ label: n[1], hint: 'Page', run: function () { location.hash = '#/' + n[0]; } });
    });
    WE.DATA.species.forEach(function (sp) {
      commandItems.push({ label: sp.name, hint: 'Species · ' + sp.scientificName, run: function () { location.hash = '#/species/' + UI.slug(sp.name); } });
    });
    WE.DATA.habitats.forEach(function (h) {
      commandItems.push({ label: h.name, hint: 'Habitat · ' + h.region, run: function () { location.hash = '#/habitats/' + UI.slug(h.name); } });
    });
    commandItems.push({ label: 'Run Red Panda demo', hint: 'Action · CRITICAL 72', run: function () {
      state.species = 'Red Panda'; state.habitat = 'Langtang National Park'; state.preset = 'demo'; state.scenario = Object.assign({}, DEMO);
      predict(true).then(function () { location.hash = '#/detector'; render(); });
    } });
    commandItems.push({ label: 'Open Google Maps for selected habitat', hint: 'Action · ' + state.habitat, run: function () {
      state.mapView = 'google'; location.hash = '#/map'; render();
    } });
    commandItems.push({ label: 'Toggle dark theme', hint: 'Action', run: function () { toggleTheme(); } });
    commandItems.push({ label: 'Download ranger report', hint: 'Action', run: function () { WE.Report.download(state, 'text'); } });
  }
  function renderCommands(query) {
    buildCommands();
    var q = String(query || '').toLowerCase();
    var items = commandItems.filter(function (c) { return (c.label + ' ' + c.hint).toLowerCase().indexOf(q) > -1; }).slice(0, 12);
    commandIndex = Math.min(commandIndex, Math.max(0, items.length - 1));
    document.getElementById('commandList').innerHTML = items.length ? items.map(function (c, i) {
      return '<button type="button" role="option" aria-selected="' + (i === commandIndex) + '" class="command-item ' + (i === commandIndex ? 'active' : '') + '" data-command="' + i + '">' +
        '<span>' + esc(c.label) + '</span><span class="small muted">' + esc(c.hint) + '</span></button>';
    }).join('') : '<p class="muted" style="padding:12px">No matches.</p>';
    document.querySelectorAll('[data-command]').forEach(function (b) {
      b.addEventListener('click', function () { closePalette(); items[Number(b.getAttribute('data-command'))].run(); });
    });
    return items;
  }
  function openPalette() {
    var modal = document.getElementById('commandModal');
    modal.hidden = false; commandIndex = 0;
    var input = document.getElementById('commandInput');
    input.value = ''; renderCommands(''); input.focus(); UI.icons();
  }
  function closePalette() { document.getElementById('commandModal').hidden = true; }
  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    persist(); render();
    UI.toast(state.theme === 'dark' ? 'Dark theme on.' : 'Light theme on.');
  }

  function init() {
    document.documentElement.setAttribute('data-theme', state.theme);
    localPredict(); // instant demo-ready state, then backend refresh
    render();
    loadData().then(function () { return predict(false); }).then(function () { render(); });
    window.addEventListener('hashchange', render);
    document.getElementById('themeButton').addEventListener('click', toggleTheme);
    document.getElementById('commandButton').addEventListener('click', openPalette);
    document.getElementById('closeCommandButton').addEventListener('click', closePalette);
    document.getElementById('commandModal').addEventListener('click', function (e) { if (e.target === this) closePalette(); });
    var input = document.getElementById('commandInput');
    input.addEventListener('input', function () { commandIndex = 0; renderCommands(input.value); });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
      if (e.key === 'Escape') closePalette();
      var modal = document.getElementById('commandModal');
      if (!modal.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter')) {
        var items = renderCommands(input.value);
        if (e.key === 'ArrowDown') { e.preventDefault(); commandIndex = Math.min(items.length - 1, commandIndex + 1); renderCommands(input.value); }
        if (e.key === 'ArrowUp') { e.preventDefault(); commandIndex = Math.max(0, commandIndex - 1); renderCommands(input.value); }
        if (e.key === 'Enter' && items[commandIndex]) { e.preventDefault(); closePalette(); items[commandIndex].run(); }
      }
    });
    UI.icons();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.WE.App = { state: state, predict: predict, render: render };
})();
