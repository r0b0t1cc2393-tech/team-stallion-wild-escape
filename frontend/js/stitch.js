/* Wild Escape — invisible wiring for the exact Stitch-export UI.
   Visual markup/classes/styles come from the Stitch export unchanged;
   this file only connects controls to backend data + offline fallback.
   No API keys in frontend: chat/predict go through backend /api/*. */
(function () {
  'use strict';
  var page = (location.pathname.split('/').pop() || 'home.html').replace('.html', '');
  // Exact Stitch mobile screens at mobile widths (desktop screens stay exact above).
  var _q = new URLSearchParams(location.search);
  if (!_q.get('desktop') && window.matchMedia('(max-width: 767px)').matches) {
    if (page === 'home') { location.replace('home-mobile.html' + location.search); return; }
    if (page === 'detector') { location.replace('detector-mobile.html' + location.search); return; }
  }
  if (!_q.get('mobile') && window.matchMedia('(min-width: 1024px)').matches) {
    if (page === 'home-mobile') { location.replace('home.html' + location.search); return; }
    if (page === 'detector-mobile') { location.replace('detector.html' + location.search); return; }
  }
  var DEMO = { tempRise: 3, rainChange: -30, forestLoss: 40, fire: 10, flood: 0, encroachment: 10 };
  var PRESETS = {
    demo: DEMO,
    current: { tempRise: 0, rainChange: 0, forestLoss: 0, fire: 0, flood: 0, encroachment: 0 },
    moderate: { tempRise: 1.5, rainChange: -15, forestLoss: 15, fire: 5, flood: 5, encroachment: 5 },
    severe: { tempRise: 4, rainChange: -45, forestLoss: 55, fire: 30, flood: 15, encroachment: 25 }
  };
  var SPECIES_IMG = {
    'Red Panda': '../assets/stitch/species-red-panda.webp', 'Bengal Tiger': '../assets/stitch/species-bengal-tiger.webp',
    'Greater One-horned Rhino': '../assets/stitch/species-rhino.webp', 'Asian Elephant': '../assets/stitch/species-asian-elephant.webp',
    'Snow Leopard': '../assets/stitch/species-snow-leopard.webp', 'Gharial': '../assets/stitch/species-gharial.webp'
  };
  var HABITAT_IMG = {
    'Langtang National Park': '../assets/stitch/habitat-langtang.webp', 'Makalu Barun National Park': '../assets/stitch/habitat-makalu-barun.webp',
    'Sagarmatha National Park': '../assets/stitch/habitat-sagarmatha.webp', 'Kanchenjunga Conservation Area': '../assets/stitch/habitat-kanchenjunga.webp',
    'Annapurna Conservation Area': '../assets/stitch/habitat-annapurna.webp', 'Chitwan National Park': '../assets/stitch/habitat-chitwan.webp'
  };
  function storeGet(k, fb) { try { var v = localStorage.getItem('wild-escape:' + k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } }
  function storeSet(k, v) { try { localStorage.setItem('wild-escape:' + k, JSON.stringify(v)); } catch (e) {} }
  var params = new URLSearchParams(location.search);
  var state = {
    species: params.get('species') || storeGet('species', 'Red Panda'),
    habitat: params.get('habitat') || storeGet('habitat', 'Langtang National Park'),
    scenario: Object.assign({}, DEMO, storeGet('scenario', {})),
    result: null, alternatives: []
  };
  if (params.get('preset') && PRESETS[params.get('preset')]) state.scenario = Object.assign({}, PRESETS[params.get('preset')]);
  function speciesByName(n) { return WE.DATA.species.find(function (s) { return s.name === n; }); }
  function habitatByName(n) { return WE.DATA.habitats.find(function (h) { return h.name === n; }); }
  if (!speciesByName(state.species)) state.species = 'Red Panda';
  if (!habitatByName(state.habitat)) state.habitat = 'Langtang National Park';
  function persist() { storeSet('species', state.species); storeSet('habitat', state.habitat); storeSet('scenario', state.scenario); }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function statusClass(status) { return status === 'CRITICAL' ? 'bg-critical text-on-critical' : status === 'WARNING' ? 'bg-warning text-on-warning' : 'bg-safe text-on-safe'; }
  function api(path, opts) {
    return fetch(path, opts).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function payload(extra) {
    var s = state.scenario;
    return Object.assign({ species: state.species, habitat: state.habitat, temp_rise: s.tempRise, rain_change: s.rainChange,
      forest_loss: s.forestLoss, fire: s.fire, flood: s.flood, encroachment: s.encroachment }, extra || {});
  }
  function normalize(d) {
    return {
      species: d.species, habitat: d.habitat, status: d.status,
      riskScore: d.risk_score != null ? d.risk_score : d.riskScore,
      futureTempC: d.future_temp_c != null ? d.future_temp_c : d.futureTempC,
      futureRainMm: d.future_rain_mm != null ? d.future_rain_mm : d.futureRainMm,
      futureForestPct: d.future_forest_pct != null ? d.future_forest_pct : d.futureForestPct,
      current: d.current ? { tempC: d.current.temp_c != null ? d.current.temp_c : d.current.tempC,
        rainMm: d.current.rain_mm != null ? d.current.rain_mm : d.current.rainMm,
        forestPct: d.current.forest_pct != null ? d.current.forest_pct : d.current.forestPct } : null,
      stressBreakdown: d.stress_breakdown || d.stressBreakdown || [],
      actions: d.ranger_actions || d.actions || [], explanation: d.explanation || ''
    };
  }
  function normalizeAlt(a) {
    return { habitat: a.habitat, region: a.region, matchPct: a.match_pct != null ? a.match_pct : a.matchPct,
      riskScore: a.risk_score != null ? a.risk_score : a.riskScore, status: a.status,
      knownHabitat: a.known_habitat != null ? a.known_habitat : a.knownHabitat,
      elevationM: a.elevation_m != null ? a.elevation_m : a.elevationM, areaKm2: a.area_km2 != null ? a.area_km2 : a.areaKm2,
      lat: a.lat, lon: a.lon, explanation: a.explanation || '' };
  }
  function predict() {
    persist();
    return api('/api/predict', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload()) })
      .then(function (d) { state.result = normalize(d); state.alternatives = (d.alternatives || []).map(normalizeAlt); })
      .catch(function () {
        state.result = WE.Detector.predict(state.species, state.habitat, state.scenario);
        state.alternatives = WE.Detector.alternatives(state.species, state.habitat, state.scenario, 4);
      })
      .then(function () {
        storeSet('prediction', { species: state.species, habitat: state.habitat, scenario: state.scenario,
          result: state.result, alternatives: state.alternatives });
        return state.result;
      });
  }
  function loadPrediction() {
    var saved = storeGet('prediction', null);
    if (saved && saved.result && saved.species === state.species && saved.habitat === state.habitat) {
      state.result = saved.result; state.alternatives = saved.alternatives || [];
      return Promise.resolve(state.result);
    }
    return predict();
  }

  /* ---------- theme (Stitch toggle, persisted) ---------- */
  function applyTheme() {
    var dark = false;
    try { dark = localStorage.getItem('wildescape-theme') === 'dark' || storeGet('theme', 'light') === 'dark'; } catch (e) {}
    document.documentElement.classList.toggle('dark', dark);
  }
  applyTheme();
  document.querySelectorAll('button').forEach(function (b) {
    if (b.textContent.indexOf('dark_mode') > -1) b.addEventListener('click', function () {
      var dark = document.documentElement.classList.toggle('dark');
      try { localStorage.setItem('wildescape-theme', dark ? 'dark' : 'light'); } catch (e) {}
      storeSet('theme', dark ? 'dark' : 'light');
      if (page === 'home' && dark) location.href = 'home-dark.html';
    });
  });

  function searchNavigate(q) {
    q = String(q || '').trim().toLowerCase(); if (!q) return;
    var sp = WE.DATA.species.find(function (s) { return s.name.toLowerCase().indexOf(q) > -1 || q.indexOf(s.name.split(' ')[0].toLowerCase()) > -1; });
    var hb = WE.DATA.habitats.find(function (h) { return h.name.toLowerCase().indexOf(q) > -1 || q.indexOf(h.name.split(' ')[0].toLowerCase()) > -1; });
    if (hb && (!sp || q.indexOf(hb.name.split(' ')[0].toLowerCase()) > -1)) { state.habitat = hb.name; persist(); location.href = 'habitat-detail.html?habitat=' + encodeURIComponent(hb.name); }
    else if (sp) { state.species = sp.name; persist(); location.href = 'species-detail.html?species=' + encodeURIComponent(sp.name); }
    else if (q.indexOf('method') > -1) location.href = 'methodology.html';
    else if (q.indexOf('map') > -1) location.href = 'map.html';
    else if (q.indexOf('detect') > -1) location.href = 'detector.html';
    else location.href = 'habitats.html';
  }

  /* ---------- HOME ---------- */
  function initHome() {
    var selects = document.querySelectorAll('select');
    var spSel = selects[0], hbSel = selects[1], presetSel = selects[2];
    if (spSel) {
      spSel.innerHTML = WE.DATA.species.map(function (s) { return '<option' + (s.name === state.species ? ' selected' : '') + '>' + s.name + '</option>'; }).join('');
    }
    if (hbSel) {
      hbSel.innerHTML = WE.DATA.habitats.map(function (h) { return '<option value="' + h.name + '"' + (h.name === state.habitat ? ' selected' : '') + '>' + h.name.replace(' National Park', ' NP').replace(' Conservation Area', ' CA') + '</option>'; }).join('');
    }
    document.querySelectorAll('a[href="detector.html"]').forEach(function (a) {
      a.addEventListener('click', function () {
        if (spSel) state.species = spSel.value;
        if (hbSel) state.habitat = hbSel.value;
        if (presetSel) {
          var v = presetSel.value.toLowerCase();
          state.scenario = Object.assign({}, v.indexOf('current') > -1 ? PRESETS.current : v.indexOf('moderate') > -1 ? PRESETS.moderate : v.indexOf('severe') > -1 ? PRESETS.severe : DEMO);
        }
        persist();
      });
    });
    document.querySelectorAll('input[type="search"]').forEach(function (inp) {
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') searchNavigate(inp.value); });
    });
    var palette = document.getElementById('cmdPalette');
    document.querySelectorAll('button').forEach(function (b) {
      if (b.textContent.indexOf('Quick search') > -1 && palette) b.addEventListener('click', function () { palette.hidden = false; var i = palette.querySelector('input'); if (i) i.focus(); });
      if (palette && palette.contains(b)) b.addEventListener('click', function () { palette.hidden = true; });
    });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && palette) { e.preventDefault(); palette.hidden = false; }
      if (e.key === 'Escape' && palette) palette.hidden = true;
    });
    api('/api/stats').then(function (d) {
      var counters = document.querySelectorAll('[data-counter]');
      if (counters[0]) { counters[0].setAttribute('data-counter', d.tree_cover_loss_ha_2001_2024); counters[0].textContent = fmt(d.tree_cover_loss_ha_2001_2024) + ' ha'; }
      if (counters[3]) { counters[3].setAttribute('data-counter', d.species_points); counters[3].textContent = fmt(d.species_points); }
    }).catch(function () {});
  }

  /* ---------- DETECTOR ---------- */
  var SLIDERS = [['tempSlider', 'tempVal', 'tempRise', '+', '°C'], ['rainSlider', 'rainVal', 'rainChange', '', '%'],
    ['forestSlider', 'forestVal', 'forestLoss', '', '%'], ['fireSlider', 'fireVal', 'fire', '', '%'],
    ['floodSlider', 'floodVal', 'flood', '', '%'], ['encSlider', 'encVal', 'encroachment', '', '%']];
  function initDetector() {
    var spSel = document.getElementById('speciesSelect'), hbSel = document.getElementById('habitatSelect');
    var spVal = { 'Red Panda': 'red-panda', 'Snow Leopard': 'snow-leopard', 'Bengal Tiger': 'bengal-tiger',
      'Greater One-horned Rhino': 'rhino', 'Asian Elephant': 'elephant', 'Gharial': 'gharial' };
    var valSp = {}; Object.keys(spVal).forEach(function (k) { valSp[spVal[k]] = k; });
    if (hbSel) {
      var existing = {};
      Array.prototype.forEach.call(hbSel.options, function (o) { existing[o.textContent] = o.value; });
      WE.DATA.habitats.forEach(function (h) {
        var label = h.name + ' (' + h.region + ')';
        if (!Object.keys(existing).some(function (t) { return t.indexOf(h.name) === 0; })) {
          var o = document.createElement('option'); o.value = h.name; o.textContent = label; hbSel.appendChild(o);
        }
      });
      Array.prototype.forEach.call(hbSel.options, function (o) {
        var h = WE.DATA.habitats.find(function (x) { return o.textContent.indexOf(x.name) === 0; });
        if (h) o.value = h.name;
      });
      hbSel.value = state.habitat;
    }
    if (spSel) spSel.value = spVal[state.species] || 'red-panda';
    function syncProfiles() {
      var sp = speciesByName(state.species), hb = habitatByName(state.habitat);
      var img = document.querySelector('main img[alt]');
      if (img && SPECIES_IMG[state.species]) { img.src = SPECIES_IMG[state.species]; img.alt = state.species; }
      document.querySelectorAll('main span, main p').forEach(function (el) {
        if (el.children.length) return;
        var t = el.textContent;
        if (/^Temp: /.test(t)) el.textContent = 'Temp: ' + sp.tempMinC + '–' + sp.tempMaxC + '°C · Elev: ' + fmt(sp.elevMinM) + '–' + fmt(sp.elevMaxM) + ' m';
        if (/^Min Rain:/.test(t)) el.textContent = 'Min Rain: ' + fmt(sp.rainMinMm) + ' mm · Min Forest: ' + sp.forestMinPct + '%';
        if (/m avg$/.test(t)) el.textContent = fmt(hb.elevationM) + ' m avg';
        if (/^[\d.]+% cover$/.test(t)) el.textContent = hb.forestCoverPct + '% cover';
        if (/^[\d.]+ \/ 100$/.test(t) && el.className.indexOf('font-title') > -1) el.textContent = hb.waterScore + ' / 100';
      });
      var title = document.querySelector('main h2.font-headline');
      // species name line inside profile card
      document.querySelectorAll('main span.font-title').forEach(function (el) {
        if (/Ailurus|Panthera|Rhinoceros|Elephas|Gavialis/.test(el.textContent)) {
          el.innerHTML = state.species + ' <em class="font-body text-light-on-surface-variant dark:text-dark-on-surface-variant">' + sp.scientificName + '</em>';
        }
      });
    }
    function syncSliders() {
      SLIDERS.forEach(function (cfg) {
        var input = document.getElementById(cfg[0]), label = document.getElementById(cfg[1]);
        if (!input) return;
        input.value = state.scenario[cfg[2]];
        if (label) label.textContent = cfg[3] + state.scenario[cfg[2]] + cfg[4];
      });
    }
    SLIDERS.forEach(function (cfg) {
      var input = document.getElementById(cfg[0]);
      if (!input) return;
      input.addEventListener('input', function () {
        state.scenario[cfg[2]] = Number(input.value);
        var label = document.getElementById(cfg[1]);
        if (label) label.textContent = cfg[3] + input.value + cfg[4];
        persist();
      });
      input.addEventListener('change', function () { run(false); });
    });
    var presetBtns = Array.prototype.filter.call(document.querySelectorAll('button'), function (b) {
      return ['Current', 'Moderate', 'Severe', 'Demo'].indexOf(b.textContent.trim()) > -1;
    });
    presetBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.scenario = Object.assign({}, PRESETS[b.textContent.trim().toLowerCase()]);
        syncSliders(); run(false);
      });
    });
    if (spSel) spSel.addEventListener('change', function () { state.species = valSp[spSel.value] || 'Red Panda'; syncProfiles(); run(false); });
    if (hbSel) hbSel.addEventListener('change', function () { state.habitat = hbSel.value; syncProfiles(); run(false); });
    function renderResult() {
      var r = state.result; if (!r) return;
      var num = document.getElementById('riskScoreNum');
      if (num) num.textContent = r.riskScore;
      var ring = document.querySelectorAll('main svg circle')[1];
      if (ring) {
        var c = 263.89;
        ring.setAttribute('stroke-dashoffset', String(Math.round(c * (1 - r.riskScore / 100) * 100) / 100));
        ring.setAttribute('stroke', r.status === 'CRITICAL' ? '#C94C4C' : r.status === 'WARNING' ? '#D99A32' : '#347A58');
      }
      document.querySelectorAll('main span').forEach(function (el) {
        if (/^(CRITICAL|WARNING|SAFE) RISK$/.test(el.textContent.trim())) {
          el.textContent = r.status + ' RISK';
          el.className = el.className.replace(/bg-(critical|warning|safe) text-on-(critical|warning|safe)/, statusClass(r.status));
        }
      });
      document.querySelectorAll('main h2').forEach(function (h) {
        if (/ in /.test(h.textContent) && h.className.indexOf('font-headline') > -1) h.textContent = state.species + ' in ' + state.habitat.replace(' National Park', '').replace(' Conservation Area', '');
      });
      var cur = r.current || {};
      document.querySelectorAll('main p.font-title').forEach(function (el) {
        var t = el.textContent;
        if (/°C$/.test(t) && el.className.indexOf('text-critical') > -1) el.textContent = r.futureTempC + '°C';
        else if (/mm$/.test(t)) el.textContent = fmt(r.futureRainMm) + ' mm';
        else if (/^[\d.]+%$/.test(t) && el.className.indexOf('text-critical') > -1) el.textContent = r.futureForestPct + '%';
      });
      document.querySelectorAll('main span').forEach(function (el) {
        if (el.children.length) return;
        if (/^vs [\d.]+°C now$/.test(el.textContent)) el.textContent = 'vs ' + cur.tempC + '°C now';
        if (/^vs [\d,]+ mm$/.test(el.textContent)) el.textContent = 'vs ' + fmt(cur.rainMm) + ' mm';
        if (/^vs [\d.]+% now$/.test(el.textContent)) el.textContent = 'vs ' + cur.forestPct + '% now';
      });
      // stress bars: label order in Stitch markup
      var order = ['forest', 'heat', 'scenario', 'rain', 'threats', 'elevation', 'water'];
      var bars = document.querySelectorAll('main .h-2.rounded-full');
      var labels = Array.prototype.filter.call(document.querySelectorAll('main span.font-label.tabular-nums'), function (el) { return /%$/.test(el.textContent); });
      order.forEach(function (key, i) {
        var item = (r.stressBreakdown || []).find(function (x) { return x.key === key; });
        if (!item) return;
        var v = Math.round(item.stress);
        if (labels[i]) labels[i].textContent = v + '%';
        if (bars[i]) {
          bars[i].style.width = v + '%';
          bars[i].className = bars[i].className.replace(/bg-(critical|warning|safe|primary)/, v >= 70 ? 'bg-critical' : v >= 45 ? 'bg-warning' : 'bg-safe').replace(/w-\S+/, '');
        }
      });
      var ul = document.querySelector('main ul');
      if (ul && r.actions && r.actions.length) {
        ul.innerHTML = r.actions.slice(0, 3).map(function (a) { var li = document.createElement('li'); li.textContent = a; return li.outerHTML; }).join('');
      }
    }
    function run(announce) {
      var btnText = document.getElementById('analyzeBtnText');
      if (btnText && announce) btnText.textContent = 'Simulating ecological stress...';
      return predict().then(function () {
        renderResult();
        if (btnText) btnText.textContent = 'Analyze Habitat';
      });
    }
    var btn = document.getElementById('analyzeBtn');
    if (btn) btn.addEventListener('click', function () { run(true); });
    syncProfiles(); syncSliders(); run(false);
  }

  /* ---------- MAP ---------- */
  function initMap() {
    var svg = document.querySelector('main svg');
    var container = svg ? svg.parentElement : null;
    if (!container) return;
    var toggleWrap = document.createElement('div');
    toggleWrap.className = 'flex items-center gap-xs';
    toggleWrap.innerHTML = '<button type="button" data-mapview="data" class="px-sm py-xs rounded-sm bg-primary text-on-primary font-label text-label-sm">Data Map</button>' +
      '<button type="button" data-mapview="google" class="px-sm py-xs rounded-sm border border-light-border dark:border-dark-border font-label text-label-sm">Google Maps</button>';
    var layerRow = container.parentElement.querySelector('.flex.flex-wrap.items-center.justify-between');
    if (layerRow) layerRow.appendChild(toggleWrap);
    var mapDiv = document.createElement('div');
    mapDiv.id = 'stitchLeafletMap';
    mapDiv.style.cssText = 'width:100%;aspect-ratio:840/440;min-height:320px;border-radius:14px;overflow:hidden;z-index:0';
    var googleDiv = document.createElement('div');
    googleDiv.style.cssText = 'display:none;width:100%;aspect-ratio:840/440;min-height:320px;border-radius:14px;overflow:hidden';
    svg.replaceWith(mapDiv);
    mapDiv.after(googleDiv);
    var selected = habitatByName(state.habitat);
    var risks = {};
    try { WE.Detector.allHabitatRisks(state.species, state.scenario).forEach(function (r) { risks[r.habitat] = r; }); } catch (e) {}
    function sideUpdate(h) {
      selected = h; state.habitat = h.name; persist();
      var r = risks[h.name] || { status: 'SAFE', riskScore: 0 };
      var set = function (id, txt) { var el = document.getElementById(id); if (el) el.textContent = txt; };
      set('popupTitle', h.name); set('sideTitle', h.name);
      set('popupMeta', h.region + ' · ' + fmt(h.elevationM) + ' m · ' + fmt(h.areaKm2) + ' km²');
      set('popupStatus', r.status + ' · ' + r.riskScore + '/100');
      set('sideRisk', r.riskScore + ' / 100');
      var ps = document.getElementById('popupStatus'), sr = document.getElementById('sideRisk');
      [ps, sr].forEach(function (el) { if (el) el.className = el.className.replace(/bg-(critical|warning|safe) text-on-(critical|warning|safe)/, statusClass(r.status)); });
      var img = document.getElementById('sideImg');
      if (img && HABITAT_IMG[h.name]) img.src = HABITAT_IMG[h.name];
      var detail = document.querySelector('a[href="habitat-detail.html"]');
      if (detail) detail.href = 'habitat-detail.html?habitat=' + encodeURIComponent(h.name);
    }
    var map = null, groups = {};
    if (window.L) {
      map = L.map(mapDiv, { scrollWheelZoom: false }).setView([28.2, 84.1], 7);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors' }).addTo(map);
      groups = { habitats: L.layerGroup().addTo(map), points: L.layerGroup().addTo(map), risk: L.layerGroup().addTo(map), bounds: L.layerGroup().addTo(map) };
      function addGeo(url, style, group, fallback) {
        return api(url).catch(function () { return fallback; }).then(function (geo) {
          if (geo && geo.features) L.geoJSON(geo, { style: style }).addTo(group);
        });
      }
      addGeo('/api/map/districts', { color: '#8C938D', weight: 0.7, fillColor: '#426B50', fillOpacity: 0.06 }, groups.bounds, WE.DATA.districtGeoJson);
      addGeo('/api/map/provinces', { color: '#103A5C', weight: 1.2, fill: false }, groups.bounds, null);
      addGeo('/api/map/country', { color: '#103A5C', weight: 2, fill: false }, groups.bounds, null);
      api('/api/map/occurrences?limit=2000').then(function (geo) {
        (geo.features || []).forEach(function (f) {
          var c = f.geometry && f.geometry.coordinates; if (!c) return;
          L.circleMarker([c[1], c[0]], { radius: 2.5, color: '#1B6FA8', weight: 1, fillOpacity: 0.7 })
            .bindPopup('<strong>' + ((f.properties && (f.properties.species || f.properties.scientific_name)) || 'GBIF record') + '</strong><br>GBIF occurrence record — historical record, not a real-time animal location.')
            .addTo(groups.points);
        });
      }).catch(function () {
        (WE.DATA.occurrencePoints || []).forEach(function (pt) {
          L.circleMarker([pt[0], pt[1]], { radius: 2.5, color: '#1B6FA8', weight: 1, fillOpacity: 0.7 })
            .bindPopup('<strong>' + (pt[2] || 'GBIF record') + '</strong><br>GBIF occurrence record — not a real-time location.').addTo(groups.points);
        });
      });
      WE.DATA.habitats.forEach(function (h) {
        var r = risks[h.name] || { status: 'SAFE', riskScore: 0 };
        var color = r.status === 'CRITICAL' ? '#C94C4C' : r.status === 'WARNING' ? '#D99A32' : '#347A58';
        L.circleMarker([h.lat, h.lon], { radius: h.name === state.habitat ? 11 : 8, color: '#fff', weight: 2, fillColor: color, fillOpacity: 0.95 })
          .bindPopup('<strong>' + h.name + '</strong><br>' + h.region + ' · ' + r.status + ' ' + r.riskScore + '/100')
          .on('click', function () { sideUpdate(h); }).addTo(groups.habitats);
        L.circle([h.lat, h.lon], { radius: 18000, color: color, weight: 1, fillColor: color, fillOpacity: 0.12 }).addTo(groups.risk);
      });
      setTimeout(function () { map.invalidateSize(); }, 300);
    } else {
      mapDiv.innerHTML = '<p class="text-body-sm" style="padding:16px">Leaflet map unavailable offline. Habitat details remain in the sidebar; Google Maps tab needs internet.</p>';
    }
    var checks = document.querySelectorAll('main input[type="checkbox"]');
    var groupOrder = ['habitats', 'points', 'risk', 'bounds'];
    checks.forEach(function (cb, i) {
      cb.addEventListener('change', function () {
        if (!map || !groups[groupOrder[i]]) return;
        if (cb.checked) groups[groupOrder[i]].addTo(map); else map.removeLayer(groups[groupOrder[i]]);
      });
    });
    document.querySelectorAll('main button').forEach(function (b) {
      var t = b.textContent.trim();
      if (t === 'Reset View') b.addEventListener('click', function () { if (map) map.setView([28.2, 84.1], 7); });
      if (t === '+') b.addEventListener('click', function () { if (map) map.zoomIn(); });
      if (t === '-') b.addEventListener('click', function () { if (map) map.zoomOut(); });
    });
    var search = document.querySelector('header input[type="search"]');
    if (search) search.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var q = search.value.trim().toLowerCase();
      var h = WE.DATA.habitats.find(function (x) { return x.name.toLowerCase().indexOf(q) > -1 || x.region.toLowerCase().indexOf(q) > -1; });
      if (h) { sideUpdate(h); if (map) map.setView([h.lat, h.lon], 9); }
    });
    toggleWrap.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        var google = b.getAttribute('data-mapview') === 'google';
        toggleWrap.querySelectorAll('button').forEach(function (x) {
          var active = x === b;
          x.className = 'px-sm py-xs rounded-sm font-label text-label-sm ' + (active ? 'bg-primary text-on-primary' : 'border border-light-border dark:border-dark-border');
        });
        mapDiv.style.display = google ? 'none' : '';
        googleDiv.style.display = google ? '' : 'none';
        if (google && !googleDiv.querySelector('iframe')) {
          var h = selected || habitatByName(state.habitat);
          googleDiv.innerHTML = '<iframe title="Google Maps — ' + h.name + ', Nepal" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen ' +
            'style="width:100%;height:100%;min-height:320px;border:0" src="https://www.google.com/maps?q=' + encodeURIComponent(h.name + ', Nepal') +
            '&ll=' + h.lat + ',' + h.lon + '&z=10&output=embed"></iframe>' +
            '<p class="text-body-sm" style="padding:8px 0">Google Maps shows roads/terrain context. Risk, district and GBIF layers are on the Data Map. ' +
            '<a class="text-primary hover:underline" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + h.lat + ',' + h.lon + '">Open in Google Maps</a></p>';
        }
        if (!google && map) setTimeout(function () { map.invalidateSize(); }, 100);
      });
    });
    sideUpdate(selected);
    loadPrediction().then(function () {
      var altLinks = document.querySelectorAll('aside a[href="alternatives.html"]');
      state.alternatives.slice(0, 2).forEach(function (a, i) {
        if (!altLinks[i]) return;
        var nameEl = altLinks[i].querySelector('span'), badge = altLinks[i].querySelectorAll('span')[1];
        if (nameEl) nameEl.textContent = (i + 1) + '. ' + a.habitat.replace(' National Park', ' NP').replace(' Conservation Area', ' CA');
        if (badge) { badge.textContent = a.matchPct + '% ' + a.status; badge.className = badge.className.replace(/bg-(critical|warning|safe) text-on-(critical|warning|safe)/, statusClass(a.status)); }
      });
    });
  }

  /* ---------- SPECIES EXPLORER ---------- */
  function initSpecies() {
    var cards = document.querySelectorAll('main section article');
    function select(sp) {
      state.species = sp.name; persist();
      cards.forEach(function (card) {
        var isSel = card.querySelector('h2') && card.querySelector('h2').textContent.trim() === sp.name ||
          (sp.name === 'Greater One-horned Rhino' && card.querySelector('h2').textContent.indexOf('Rhinoceros') > -1);
        card.className = card.className.replace(/border-2 border-primary|border border-light-border dark:border-dark-border/,
          isSel ? 'border-2 border-primary' : 'border border-light-border dark:border-dark-border');
      });
      var detail = document.querySelector('section[aria-label="Species detail"]');
      if (!detail) return;
      var img = detail.querySelector('img');
      if (img && SPECIES_IMG[sp.name]) { img.src = SPECIES_IMG[sp.name]; img.alt = sp.name; }
      var h2 = detail.querySelector('h2');
      if (h2) h2.innerHTML = sp.name + ' <em class="text-headline-md text-light-on-surface-variant dark:text-dark-on-surface-variant">' + sp.scientificName + '</em>';
      var desc = detail.querySelector('p.text-body-md');
      if (desc) desc.textContent = sp.description + ' ' + sp.mainThreats;
      var chips = detail.querySelectorAll('span.px-sm');
      if (chips[0]) chips[0].textContent = 'GBIF Records: ' + fmt(sp.gbifNepalRecords);
      var vals = detail.querySelectorAll('p.font-title');
      var data = [sp.tempMinC + '–' + sp.tempMaxC + '°C', fmt(sp.elevMinM) + '–' + fmt(sp.elevMaxM) + ' m',
        fmt(sp.rainMinMm) + ' mm/yr', sp.forestMinPct + '% cover'];
      vals.forEach(function (el, i) { if (data[i]) el.textContent = data[i]; });
      var known = detail.querySelectorAll('a[href="habitats.html"], a[href="alternatives.html"]');
      known.forEach(function (a, i) {
        if (sp.knownHabitats[i]) {
          a.textContent = sp.knownHabitats[i].replace(' National Park', ' NP').replace(' Conservation Area', ' CA');
          a.href = 'habitat-detail.html?habitat=' + encodeURIComponent(sp.knownHabitats[i]);
          a.style.display = '';
        } else a.style.display = 'none';
      });
      var run = detail.querySelector('a[href="detector.html"]');
      if (run) run.textContent = 'Run Detector for ' + sp.name;
      var full = detail.querySelector('a[href="species-detail.html"]');
      if (full) full.href = 'species-detail.html?species=' + encodeURIComponent(sp.name);
    }
    cards.forEach(function (card) {
      card.style.cursor = 'pointer';
      card.addEventListener('click', function () {
        var name = card.querySelector('h2').textContent.trim();
        var sp = WE.DATA.species.find(function (s) { return s.name === name || (name.indexOf('Rhinoceros') > -1 && s.name.indexOf('Rhino') > -1); });
        if (sp) select(sp);
      });
      card.addEventListener('dblclick', function () { location.href = 'species-detail.html?species=' + encodeURIComponent(state.species); });
    });
    select(speciesByName(state.species));
  }

  /* ---------- HABITAT EXPLORER ---------- */
  function initHabitats() {
    var risks = {};
    try { WE.Detector.allHabitatRisks(state.species, state.scenario).forEach(function (r) { risks[r.habitat] = r; }); } catch (e) {}
    var rows = Array.prototype.slice.call(document.querySelectorAll('tbody tr'));
    rows.forEach(function (row) {
      var name = row.cells[0].textContent.trim();
      var h = habitatByName(name);
      row.style.cursor = 'pointer';
      if (h) {
        row.cells[1].textContent = h.region;
        row.cells[3].textContent = fmt(h.elevationM) + ' m';
        row.cells[4].textContent = h.forestCoverPct + '%';
        var r = risks[name];
        if (r) {
          var badge = row.cells[5].querySelector('span');
          if (badge) { badge.textContent = r.status + ' (' + r.riskScore + ')'; badge.className = badge.className.replace(/bg-(critical|warning|safe) text-on-(critical|warning|safe)/, statusClass(r.status)); }
          row.setAttribute('data-risk', r.riskScore);
        }
        row.setAttribute('data-region', h.region); row.setAttribute('data-elev', h.elevationM); row.setAttribute('data-area', h.areaKm2);
      }
      row.addEventListener('click', function () {
        if (!h) return;
        state.habitat = h.name; persist();
        updateDetail(h);
      });
    });
    function updateDetail(h) {
      var sec = document.querySelector('section[aria-label="Selected habitat detail"]');
      if (!sec) return;
      var img = sec.querySelector('img');
      if (img && HABITAT_IMG[h.name]) { img.src = HABITAT_IMG[h.name]; img.alt = h.name; }
      var h2 = sec.querySelector('h2'); if (h2) h2.textContent = h.name;
      var meta = sec.querySelector('span.font-label');
      if (meta) meta.textContent = h.lat.toFixed(2) + '° N, ' + h.lon.toFixed(2) + '° E · ' + h.region + ' · ' + fmt(h.areaKm2) + ' km²';
      var r = risks[h.name];
      var badge = sec.querySelector('span.px-md');
      if (badge && r) { badge.textContent = 'DEMO RISK: ' + r.status + ' (' + r.riskScore + '/100)'; badge.className = badge.className.replace(/bg-(critical|warning|safe) text-on-(critical|warning|safe)/, statusClass(r.status)); }
      var vals = sec.querySelectorAll('p.font-title');
      var data = [fmt(h.elevationM) + ' m', h.meanTempC + '°C', fmt(h.rainfallMm) + ' mm/yr', h.forestCoverPct + '%',
        h.waterScore + ' / 100', h.fireRisk + '%', h.floodRisk + '%', h.encroachment + '%'];
      vals.forEach(function (el, i) { if (data[i]) el.textContent = data[i]; });
      var full = sec.querySelector('a[href^="habitat-detail.html"]');
      if (full) full.href = 'habitat-detail.html?habitat=' + encodeURIComponent(h.name);
    }
    updateDetail(habitatByName(state.habitat));
    var search = document.querySelector('header input[type="search"]');
    var selects = document.querySelectorAll('header select, main select');
    function applyFilter() {
      var q = search ? search.value.trim().toLowerCase() : '';
      var region = selects[0] ? selects[0].value : 'All Regions';
      rows.forEach(function (row) {
        var show = (!q || row.textContent.toLowerCase().indexOf(q) > -1) &&
          (region === 'All Regions' || row.getAttribute('data-region') === region ||
           (region === 'Terai Arc' && /Terai/.test(row.getAttribute('data-region') || '')));
        row.style.display = show ? '' : 'none';
      });
    }
    if (search) search.addEventListener('input', applyFilter);
    if (selects[0]) selects[0].addEventListener('change', applyFilter);
    if (selects[1]) selects[1].addEventListener('change', function () {
      var key = selects[1].value.indexOf('Elevation') > -1 ? 'data-elev' : selects[1].value.indexOf('Area') > -1 ? 'data-area' : 'data-risk';
      var tbody = document.querySelector('tbody');
      rows.sort(function (a, b) { return Number(b.getAttribute(key) || 0) - Number(a.getAttribute(key) || 0); })
        .forEach(function (r) { tbody.appendChild(r); });
    });
  }

  /* ---------- ALTERNATIVES ---------- */
  function initAlternatives() {
    loadPrediction().then(function () {
      var r = state.result, alts = state.alternatives;
      document.querySelectorAll('header span').forEach(function (el) {
        if (/^Source:/.test(el.textContent)) el.textContent = 'Source: ' + state.species + ' · ' + state.habitat.replace(' National Park', ' NP') + ' (' + r.riskScore + '/100 ' + r.status + ')';
      });
      var cards = document.querySelectorAll('main section article');
      alts.slice(0, 4).forEach(function (a, i) {
        var card = cards[i]; if (!card) return;
        var h = habitatByName(a.habitat);
        var img = card.querySelector('img');
        if (img && HABITAT_IMG[a.habitat]) { img.src = HABITAT_IMG[a.habitat]; img.alt = a.habitat; }
        var badges = card.querySelectorAll('span.px-sm');
        if (badges[0]) { badges[0].textContent = '#' + (i + 1) + ' · ' + a.matchPct + '% MATCH · ' + a.status;
          badges[0].className = badges[0].className.replace(/bg-(critical|warning|safe) text-on-(critical|warning|safe)/, statusClass(a.status)); }
        if (badges[1]) badges[1].style.display = a.knownHabitat ? '' : 'none';
        var h2 = card.querySelector('h2'); if (h2) h2.textContent = a.habitat;
        var ps = card.querySelectorAll('p');
        if (ps[0] && h) ps[0].textContent = h.region + ' · ' + fmt(h.elevationM) + ' m · ' + fmt(h.areaKm2) + ' km²';
        if (ps[1]) ps[1].textContent = a.explanation || ps[1].textContent;
        var mapLink = card.querySelector('a[href="map.html"]');
        if (mapLink) mapLink.addEventListener('click', function () { state.habitat = a.habitat; persist(); });
        var compare = card.querySelector('a[href="#comparison-table"]');
        if (compare) compare.addEventListener('click', function () { renderCompare(a); });
      });
      function renderCompare(a) {
        var cur = habitatByName(state.habitat), altH = habitatByName(a.habitat);
        var curR = r, altR = WE.Detector.predict(state.species, a.habitat, state.scenario);
        var title = document.querySelector('#comparison-table h2');
        if (title) title.textContent = 'Habitat Comparison: ' + state.habitat.replace(' National Park', ' NP') + ' vs #' + (alts.indexOf(a) + 1) + ' ' + a.habitat.replace(' National Park', ' NP');
        var ths = document.querySelectorAll('#comparison-table th');
        if (ths[1]) ths[1].textContent = state.habitat.replace(' National Park', ' NP') + ' (Selected)';
        if (ths[2]) ths[2].textContent = a.habitat.replace(' National Park', ' NP');
        var rowsData = [
          [curR.riskScore + ' / 100 (' + curR.status + ')', altR.riskScore + ' / 100 (' + altR.status + ')', null, (altR.riskScore - curR.riskScore) + ' pts risk difference'],
          [curR.futureTempC + '°C', altR.futureTempC + '°C', null, (Math.round((altR.futureTempC - curR.futureTempC) * 10) / 10) + '°C difference'],
          [fmt(curR.futureRainMm) + ' mm', fmt(altR.futureRainMm) + ' mm', null, fmt(altR.futureRainMm - curR.futureRainMm) + ' mm difference'],
          [curR.futureForestPct + '%', altR.futureForestPct + '%', null, (Math.round((altR.futureForestPct - curR.futureForestPct) * 10) / 10) + '% difference'],
          [fmt(cur.elevationM) + ' m', fmt(altH.elevationM) + ' m', null, fmt(altH.elevationM - cur.elevationM) + ' m difference'],
          [cur.waterScore + ' / 100', altH.waterScore + ' / 100', null, (altH.waterScore - cur.waterScore) + ' pts'],
          ['Fire ' + cur.fireRisk + '% · Flood ' + cur.floodRisk + '%', 'Fire ' + altH.fireRisk + '% · Flood ' + altH.floodRisk + '%', null, 'Encroachment ' + cur.encroachment + '% → ' + altH.encroachment + '%']
        ];
        document.querySelectorAll('#comparison-table tbody tr').forEach(function (row, i) {
          if (!rowsData[i]) return;
          row.cells[1].textContent = rowsData[i][0];
          row.cells[2].textContent = rowsData[i][1];
          if (alts[1]) {
            var second = WE.Detector.predict(state.species, alts[1].habitat, state.scenario);
            var secondVals = [second.riskScore + ' / 100 (' + second.status + ')', second.futureTempC + '°C', fmt(second.futureRainMm) + ' mm',
              second.futureForestPct + '%', fmt(habitatByName(alts[1].habitat).elevationM) + ' m', habitatByName(alts[1].habitat).waterScore + ' / 100', '—'];
            row.cells[3].textContent = secondVals[i];
          }
          row.cells[4].textContent = rowsData[i][3];
        });
      }
      if (alts[0]) renderCompare(alts[0]);
    });
  }

  /* ---------- BOARD ---------- */
  function initBoard() {
    var pins = Array.prototype.slice.call(document.querySelectorAll('main article'));
    var categories = ['habitats', 'species', 'habitats', 'species', 'insights'];
    var saved = storeGet('stitchSavedPins', null);
    if (!saved) saved = [0, 1];
    function renderSaved() {
      var count = document.getElementById('savedCount');
      if (count) count.textContent = saved.length;
      pins.forEach(function (pin, i) {
        var btn = pin.querySelector('button'); if (!btn) return;
        var isSaved = saved.indexOf(i) > -1;
        btn.textContent = isSaved ? 'Saved' : 'Save';
        btn.className = 'px-sm py-xs rounded-sm font-label text-label-sm ' + (isSaved ? 'bg-primary text-on-primary' : 'border border-light-border dark:border-dark-border');
      });
      storeSet('stitchSavedPins', saved);
    }
    pins.forEach(function (pin, i) {
      pin.setAttribute('data-category', categories[i] || 'insights');
      var btn = pin.querySelector('button');
      if (btn) btn.addEventListener('click', function () {
        var at = saved.indexOf(i);
        if (at > -1) saved.splice(at, 1); else saved.push(i);
        renderSaved();
      });
    });
    var chips = Array.prototype.filter.call(document.querySelectorAll('main button'), function (b) {
      return ['All Pins', 'Species', 'Habitats', 'Climate Insights'].indexOf(b.textContent.trim()) > -1;
    });
    var filter = 'all';
    function apply() {
      var q = (document.querySelector('header input[type="search"]') || {}).value || '';
      q = q.trim().toLowerCase();
      pins.forEach(function (pin) {
        var show = (filter === 'all' || pin.getAttribute('data-category') === filter) &&
          (!q || pin.textContent.toLowerCase().indexOf(q) > -1);
        pin.style.display = show ? '' : 'none';
      });
    }
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        filter = chip.textContent.trim() === 'All Pins' ? 'all' : chip.textContent.trim() === 'Climate Insights' ? 'insights' : chip.textContent.trim().toLowerCase();
        chips.forEach(function (c) {
          c.className = 'px-md py-xs rounded-full font-label text-label-sm ' + (c === chip ? 'bg-primary text-on-primary' : 'bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border');
        });
        apply();
      });
    });
    var search = document.querySelector('header input[type="search"]');
    if (search) search.addEventListener('input', apply);
    renderSaved();
  }

  /* ---------- ASSISTANT ---------- */
  function initAssistant() {
    loadPrediction().then(function () {
      var r = state.result, alt = state.alternatives[0];
      document.querySelectorAll('aside span.font-label').forEach(function (el) {
        var t = el.textContent.trim();
        if (t === 'Red Panda') el.textContent = state.species;
        if (t === 'Langtang NP') el.textContent = state.habitat.replace(' National Park', ' NP');
        if (/72 \/ 100/.test(t)) { el.textContent = r.riskScore + ' / 100 (' + r.status + ')'; el.className = el.className.replace(/bg-(critical|warning|safe) text-on-(critical|warning|safe)/, statusClass(r.status)); }
        if (/Makalu Barun \(86%\)/.test(t) && alt) el.textContent = alt.habitat.replace(' National Park', '') + ' (' + alt.matchPct + '%)';
      });
      api('/api/health').then(function (h) {
        var configured = h.providers_configured || [];
        document.querySelectorAll('header span, aside p').forEach(function (el) {
          if (/Provider:/.test(el.textContent)) el.textContent = 'Provider: ' + (configured.length ? configured.join(' → ') + ' → Offline' : 'Local Rule-Grounded Engine · Offline Mode Ready');
          if (/Offline-capable deterministic/.test(el.textContent)) el.textContent = configured.length
            ? 'Backend assistant connected (' + configured.join(', ') + ') with offline grounded fallback. Answers use detector output and real dataset facts; keys stay in the backend.'
            : 'Offline-capable deterministic explainer active. No external LLM key configured on the backend; answers are grounded directly in the active habitat matrix and real datasets.';
        });
      }).catch(function () {});
    });
    var thread = document.getElementById('chatThread'), input = document.getElementById('chatInput');
    var history = [];
    function bubble(text, mine, label) {
      var div = document.createElement('div');
      div.className = mine ? 'self-end max-w-xl bg-primary text-on-primary rounded-lg p-md text-body-md'
        : 'self-start max-w-2xl bg-light-surface-container dark:bg-dark-surface-container rounded-lg p-md flex flex-col gap-xs text-body-md';
      if (!mine && label) {
        var span = document.createElement('span');
        span.className = 'font-label text-label-sm text-secondary';
        span.textContent = label; div.appendChild(span);
      }
      var p = document.createElement('p'); p.textContent = text; div.appendChild(p);
      thread.appendChild(div);
      div.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return div;
    }
    function send(q) {
      q = String(q || '').trim(); if (!q) return;
      bubble(q, true);
      input.value = '';
      var pending = bubble('Thinking…', false, 'Wild Escape Assistant');
      loadPrediction().then(function () {
        var ctxState = { species: state.species, habitat: state.habitat, scenario: state.scenario,
          result: state.result, alternatives: state.alternatives, chatHistory: history };
        return WE.Chat.ask(q, ctxState);
      }).then(function (res) {
        pending.querySelector('p').textContent = res.answer;
        var label = pending.querySelector('span');
        if (label) label.textContent = 'Wild Escape Assistant · ' + res.provider + (res.offline ? ' · Offline' : '');
        history.push({ role: 'user', content: q }, { role: 'assistant', content: res.answer });
      });
    }
    document.querySelectorAll('main button').forEach(function (b) {
      var t = b.textContent.trim();
      if (['Why is this habitat critical?', 'Why is Makalu Barun suitable?', 'Match vs risk score?'].indexOf(t) > -1) {
        b.addEventListener('click', function () { send(t); });
      }
    });
    var form = input ? input.closest('form') : null;
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });
  }

  /* ---------- METHODOLOGY ---------- */
  function initMethodology() {
    document.querySelectorAll('button').forEach(function (b) {
      var t = b.textContent.trim();
      if (t.indexOf('Generate Ranger Handout') > -1 || t.indexOf('Export JSON') > -1) {
        b.addEventListener('click', function () { location.href = 'report.html'; });
      }
    });
  }

  /* ---------- SPECIES DETAIL ---------- */
  function initSpeciesDetail() {
    var sp = speciesByName(state.species);
    if (sp.name !== 'Red Panda') {
      document.title = 'Species Detail: ' + sp.name + ' — Wild Escape';
      var hero = document.querySelector('main img');
      if (hero && SPECIES_IMG[sp.name]) { hero.src = SPECIES_IMG[sp.name]; hero.alt = sp.name; }
      document.querySelectorAll('main h1, main h2').forEach(function (h) {
        if (h.textContent.indexOf('Red Panda') > -1) h.textContent = h.textContent.replace('Red Panda', sp.name);
      });
      document.querySelectorAll('main p, main span, main td').forEach(function (el) {
        if (el.children.length) return;
        var t = el.textContent;
        if (t.indexOf('Ailurus fulgens') > -1) el.textContent = t.replace('Ailurus fulgens', sp.scientificName);
        if (/^6–18°C$/.test(t)) el.textContent = sp.tempMinC + '–' + sp.tempMaxC + '°C';
        if (/^2,200–4,800 m$/.test(t)) el.textContent = fmt(sp.elevMinM) + '–' + fmt(sp.elevMaxM) + ' m';
        if (/≥ 1,200/.test(t)) el.textContent = '≥ ' + fmt(sp.rainMinMm) + ' mm/yr';
        if (/≥ 55%/.test(t)) el.textContent = '≥ ' + sp.forestMinPct + '% canopy';
        if (/35 records/.test(t)) el.textContent = fmt(sp.gbifNepalRecords) + ' records';
        if (/IUCN Endangered/.test(t)) el.textContent = t.replace('IUCN Endangered', 'IUCN ' + sp.iucnStatus);
      });
    }
    document.querySelectorAll('a[href="detector.html"]').forEach(function (a) {
      a.addEventListener('click', function () { persist(); });
    });
  }

  /* ---------- HABITAT DETAIL ---------- */
  function initHabitatDetail() {
    var h = habitatByName(state.habitat);
    var risks = {};
    try { WE.Detector.allHabitatRisks(state.species, state.scenario).forEach(function (r) { risks[r.habitat] = r; }); } catch (e) {}
    var r = risks[h.name];
    if (h.name !== 'Langtang National Park') {
      document.title = 'Habitat Detail: ' + h.name + ' — Wild Escape';
      var hero = document.querySelector('main img');
      if (hero && HABITAT_IMG[h.name]) { hero.src = HABITAT_IMG[h.name]; hero.alt = h.name; }
      document.querySelectorAll('main h1, main h2').forEach(function (el) {
        if (el.textContent.indexOf('Langtang') > -1) el.textContent = el.textContent.replace('Langtang National Park', h.name);
      });
    }
    document.querySelectorAll('main p, main span').forEach(function (el) {
      if (el.children.length) return;
      var t = el.textContent.trim();
      if (/^Demo Risk:/.test(t) && r) el.textContent = 'Demo Risk: ' + r.riskScore + '/100 ' + r.status;
      if (h.name !== 'Langtang National Park') {
        if (/^1,710 km²$/.test(t)) el.textContent = fmt(h.areaKm2) + ' km²';
        if (/^11\.4°C$/.test(t)) el.textContent = h.meanTempC + '°C';
        if (/^1,680 mm\/yr$/.test(t)) el.textContent = fmt(h.rainfallMm) + ' mm/yr';
        if (/^68% · Prototype/.test(t)) el.textContent = h.forestCoverPct + '% · Prototype estimate';
        if (/^74 \/ 100/.test(t)) el.textContent = h.waterScore + ' / 100 · Prototype estimate';
      }
    });
    document.querySelectorAll('a[href="detector.html"], a[href="map.html"]').forEach(function (a) {
      a.addEventListener('click', function () { persist(); });
    });
  }

  /* ---------- REPORT ---------- */
  function initReport() {
    var spSel = document.getElementById('rptSpecies'), hbSel = document.getElementById('rptHabitat'), scSel = document.getElementById('rptScenario');
    if (spSel) spSel.innerHTML = WE.DATA.species.map(function (s) {
      return '<option value="' + s.name + '"' + (s.name === state.species ? ' selected' : '') + '>' + s.name + ' (' + s.scientificName + ')</option>';
    }).join('');
    if (hbSel) hbSel.innerHTML = WE.DATA.habitats.map(function (h) {
      return '<option value="' + h.name + '"' + (h.name === state.habitat ? ' selected' : '') + '>' + h.name + '</option>';
    }).join('');
    function scenarioFromSelect() {
      var v = scSel ? scSel.value.toLowerCase() : 'demo';
      state.scenario = Object.assign({}, v.indexOf('moderate') > -1 ? PRESETS.moderate : v.indexOf('current') > -1 ? PRESETS.current : DEMO);
    }
    function refresh() {
      if (spSel) state.species = spSel.value;
      if (hbSel) state.habitat = hbSel.value;
      scenarioFromSelect();
      return predict().then(function () {
        var r = state.result, alt = state.alternatives[0];
        var title = document.getElementById('sheetTitle');
        if (title) title.textContent = state.habitat + ' — ' + state.species;
        var sc = document.getElementById('sheetScenario');
        if (sc && scSel) sc.textContent = 'Scenario: ' + scSel.value;
        document.querySelectorAll('main p, main span, main h3').forEach(function (el) {
          if (el.children.length) return;
          var t = el.textContent.trim();
          if (/^72 \/ 100$/.test(t)) el.textContent = r.riskScore + ' / 100';
          if (t === 'CRITICAL' || t === 'WARNING' || t === 'SAFE') el.textContent = r.status;
          if (/^Makalu Barun National Park$/.test(t) && alt) el.textContent = alt.habitat;
          if (/^86%$/.test(t) && alt) el.textContent = alt.matchPct + '%';
          if (t === 'SAFE' && alt) el.textContent = alt.status;
        });
        var bars = document.querySelectorAll('main .h-2.rounded-full');
        var order = ['forest', 'heat', 'rain', 'threats'];
        order.forEach(function (key, i) {
          var item = (r.stressBreakdown || []).find(function (x) { return x.key === key; });
          if (item && bars[i]) bars[i].style.width = Math.round(item.stress) + '%';
        });
        return r;
      });
    }
    [spSel, hbSel, scSel].forEach(function (sel) { if (sel) sel.addEventListener('change', refresh); });
    function download(format) {
      var status = document.getElementById('exportStatus');
      refresh().then(function () {
        return api('/api/report', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload({ format: format })) })
          .catch(function () { return localReport(format); });
      }).then(function (rep) {
        var content = rep.content != null ? rep.content : rep.text || JSON.stringify(rep, null, 2);
        var blob = new Blob([content], { type: rep.content_type || 'text/plain' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = rep.filename || ('wild-escape-report.' + (format === 'json' ? 'json' : format === 'csv' ? 'csv' : 'txt'));
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
        if (status) status.textContent = 'Downloaded ' + a.download + ' for ' + state.habitat + ' (' + state.result.status + ' ' + state.result.riskScore + '/100).';
      });
    }
    function localReport(format) {
      var r = state.result, alt = state.alternatives[0];
      if (format === 'json') return { filename: 'wild-escape-report.json', content_type: 'application/json',
        content: JSON.stringify({ species: state.species, habitat: state.habitat, scenario: state.scenario, result: r, alternatives: state.alternatives }, null, 2) };
      if (format === 'csv') return { filename: 'wild-escape-alternatives.csv', content_type: 'text/csv',
        content: 'rank,habitat,match_pct,status,risk_score\n' + state.alternatives.map(function (a, i) {
          return [i + 1, '"' + a.habitat + '"', a.matchPct, a.status, a.riskScore].join(','); }).join('\n') };
      return { filename: 'wild-escape-ranger-report.txt', content_type: 'text/plain',
        content: 'Wild Escape — Ranger Report\nSpecies: ' + state.species + '\nHabitat: ' + state.habitat +
          '\nRisk: ' + r.riskScore + '/100 (' + r.status + ') — simulated scenario\n' +
          (alt ? 'Top refuge: ' + alt.habitat + ' ' + alt.matchPct + '% match (' + alt.status + ')\n' : '') +
          'Sources: GBIF, Global Forest Watch (2001–2024), NASA POWER, geoBoundaries.\nPrototype guidance — not official instructions.\n' };
    }
    document.querySelectorAll('button').forEach(function (b) {
      var t = b.textContent.trim();
      if (t === 'Download Text') b.addEventListener('click', function () { download('text'); });
      if (t === 'Download JSON') b.addEventListener('click', function () { download('json'); });
      if (t === 'Download CSV') b.addEventListener('click', function () { download('csv'); });
      if (t.indexOf('Print Ranger Handout') > -1) b.addEventListener('click', function () { refresh().then(function () { window.print(); }); });
    });
    refresh();
  }

  function initHomeMobile() {
    var search = document.querySelector('input[type="search"]');
    if (search) search.addEventListener('keydown', function (e) { if (e.key === 'Enter') searchNavigate(search.value); });
    api('/api/stats').then(function (d) {
      document.querySelectorAll('p, span').forEach(function (el) {
        if (el.children.length) return;
        if (/52,133 ha/.test(el.textContent)) el.textContent = fmt(d.tree_cover_loss_ha_2001_2024) + ' ha';
        if (/^1,142$/.test(el.textContent.trim())) el.textContent = fmt(d.species_points);
      });
    }).catch(function () {});
  }
  function initDetectorMobile() {
    var sliders = document.querySelectorAll('input[type="range"]');
    var keys = ['tempRise', 'rainChange', 'forestLoss'];
    var suffix = ['°C', '%', '%'], prefix = ['+', '', ''];
    function sync() {
      sliders.forEach(function (input, i) {
        input.value = state.scenario[keys[i]];
        var label = input.closest('label').querySelector('span.font-label');
        if (label) label.textContent = prefix[i] + state.scenario[keys[i]] + suffix[i];
      });
    }
    function render() {
      var r = state.result, alt = state.alternatives[0]; if (!r) return;
      document.querySelectorAll('header span, main span, main p, main h2, main h3').forEach(function (el) {
        if (el.children.length) return;
        var t = el.textContent.trim();
        if (/^(CRITICAL|WARNING|SAFE) · \d+$/.test(t)) { el.textContent = r.status + ' · ' + r.riskScore;
          el.className = el.className.replace(/bg-(critical|warning|safe) text-on-(critical|warning|safe)/, statusClass(r.status)); }
        if (/^\d+ \/ 100$/.test(t)) el.textContent = r.riskScore + ' / 100';
        if (/in Langtang/.test(t)) el.textContent = state.species + ' in ' + state.habitat.replace(' National Park', ' NP');
        if (/^14\.4°C$/.test(t) || /^\d+\.\d°C$/.test(t)) el.textContent = r.futureTempC + '°C';
        if (/^[\d,]+ mm$/.test(t)) el.textContent = fmt(r.futureRainMm) + ' mm';
        if (/^\d+%$/.test(t) && el.className.indexOf('text-critical') > -1) el.textContent = r.futureForestPct + '%';
        if (/^\d+% MATCH$/.test(t) && alt) el.textContent = alt.matchPct + '% MATCH';
        if (t === 'Makalu Barun National Park' && alt) el.textContent = alt.habitat;
      });
    }
    sliders.forEach(function (input, i) {
      input.addEventListener('input', function () {
        state.scenario[keys[i]] = Number(input.value); sync(); persist();
      });
      input.addEventListener('change', function () { predict().then(render); });
    });
    document.querySelectorAll('button').forEach(function (b) {
      if (b.textContent.trim() === 'Analyze Habitat') b.addEventListener('click', function () {
        b.textContent = 'Simulating ecological stress...';
        predict().then(function () { render(); b.textContent = 'Analyze Habitat'; });
      });
    });
    sync(); predict().then(render);
  }
  function initHomeDark() {
    document.documentElement.classList.add('dark');
    try { localStorage.setItem('wildescape-theme', 'dark'); } catch (e) {}
    storeSet('theme', 'dark');
    document.querySelectorAll('a[href="home.html"]').forEach(function (a) {
      if (a.textContent.indexOf('Light Variant') > -1) a.addEventListener('click', function () {
        try { localStorage.setItem('wildescape-theme', 'light'); } catch (e) {}
        storeSet('theme', 'light');
      });
    });
    var search = document.querySelector('input[type="search"]');
    if (search) search.addEventListener('keydown', function (e) { if (e.key === 'Enter') searchNavigate(search.value); });
    api('/api/stats').then(function (d) {
      document.querySelectorAll('p').forEach(function (el) {
        if (/52,133 ha/.test(el.textContent)) el.textContent = fmt(d.tree_cover_loss_ha_2001_2024) + ' ha';
        if (/^1,142$/.test(el.textContent.trim())) el.textContent = fmt(d.species_points);
      });
    }).catch(function () {});
  }
  var init = { home: initHome, detector: initDetector, map: initMap, species: initSpecies, habitats: initHabitats,
    alternatives: initAlternatives, board: initBoard, assistant: initAssistant, methodology: initMethodology,
    'species-detail': initSpeciesDetail, 'habitat-detail': initHabitatDetail, report: initReport,
    'home-mobile': initHomeMobile, 'detector-mobile': initDetectorMobile, 'home-dark': initHomeDark }[page];
  if (init) { try { init(); } catch (e) { /* Stitch UI still renders if wiring fails */ } }
})();
