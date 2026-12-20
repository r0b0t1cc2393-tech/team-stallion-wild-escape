/* Wild Escape maps.
   Data Map: Leaflet + OpenStreetMap + real geoBoundaries Nepal GeoJSON
   (country / 7 provinces / 75 districts) + real GBIF points from backend,
   with bundled district GeoJSON + points as offline fallback.
   Google Maps: keyless embed iframe only (no API key, no Google tiles in
   Leaflet). Lazy-loaded by app.js only when the Google tab is opened. */
window.WE = window.WE || {};
WE.Map = (function () {
  'use strict';
  var NEPAL_CENTER = [28.2, 84.1];
  var cache = {};

  function googleEmbedUrl(habitat) {
    if (habitat && Number.isFinite(Number(habitat.lat)) && Number.isFinite(Number(habitat.lon))) {
      var q = encodeURIComponent(habitat.name + ', Nepal');
      return 'https://www.google.com/maps?q=' + q + '&ll=' + Number(habitat.lat) + ',' + Number(habitat.lon) + '&z=10&output=embed';
    }
    return 'https://www.google.com/maps?q=Nepal&ll=' + NEPAL_CENTER[0] + ',' + NEPAL_CENTER[1] + '&z=7&output=embed';
  }
  function googleOpenUrl(habitat) {
    if (habitat && Number.isFinite(Number(habitat.lat))) {
      return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(habitat.lat + ',' + habitat.lon);
    }
    return 'https://www.google.com/maps/search/?api=1&query=Nepal';
  }
  function fetchJson(url) {
    if (cache[url]) return Promise.resolve(cache[url]);
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (data) { cache[url] = data; return data; });
  }
  function riskOf(risks, name) {
    return (risks || []).find(function (r) { return r.habitat === name; }) || null;
  }

  /* opts: {habitats, risks, selected, onSelect, layers:{districts,provinces,points,habitats}, mini, focusSelected} */
  function init(el, opts) {
    opts = opts || {};
    if (!el) return null;
    if (!window.L) {
      el.innerHTML = '<div class="map-fallback-msg"><strong>Data Map library unavailable offline.</strong>' +
        '<p>Nepal district boundaries and GBIF layers need Leaflet. Habitat coordinates are still listed in the sidebar, ' +
        'and the Google Maps tab can show road/terrain context when online.</p></div>';
      return null;
    }
    if (el._weMap) { try { el._weMap.remove(); } catch (e) {} el._weMap = null; }
    el.innerHTML = '';
    var map = window.L.map(el, { scrollWheelZoom: !opts.mini, attributionControl: true });
    el._weMap = map;
    map.setView(NEPAL_CENTER, opts.mini ? 6 : 7);
    var tiles = window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 15, attribution: '&copy; OpenStreetMap contributors'
    });
    tiles.on('tileerror', function () {
      if (!el._tileWarned) {
        el._tileWarned = true;
        WE.UI.toast('Map tiles unavailable — real Nepal boundaries and markers still shown.');
      }
    });
    tiles.addTo(map);

    var layers = Object.assign({ districts: true, provinces: false, points: true, habitats: true }, opts.layers || {});
    var groups = { districts: window.L.layerGroup(), provinces: window.L.layerGroup(), points: window.L.layerGroup(), habitats: window.L.layerGroup() };

    function addGeo(url, group, style, fallback) {
      return fetchJson(url).then(function (geo) {
        window.L.geoJSON(geo, { style: style }).addTo(group);
      }).catch(function () {
        if (fallback) { try { window.L.geoJSON(fallback, { style: style }).addTo(group); } catch (e) {} }
      });
    }
    // Real Nepal outline + boundaries (never a redrawn blob).
    addGeo('/api/map/country', groups.districts, { color: '#103A5C', weight: 2, fillColor: '#82977A', fillOpacity: 0.08 }, null);
    if (layers.districts) {
      addGeo('/api/map/districts', groups.districts, { color: '#426B50', weight: 0.7, fillOpacity: 0.03 }, WE.DATA.districtGeoJson);
    }
    if (layers.provinces) {
      addGeo('/api/map/provinces', groups.provinces, { color: '#1B6FA8', weight: 1.4, dashArray: '5 4', fillOpacity: 0.02 }, null);
    }
    if (layers.points) {
      fetchJson('/api/map/occurrences?limit=2000').then(function (geo) {
        var feats = (geo && geo.features) || [];
        feats.forEach(function (f) {
          var c = f.geometry && f.geometry.coordinates;
          if (!c) return;
          var p = f.properties || {};
          window.L.circleMarker([c[1], c[0]], { radius: 2.4, color: '#1B6FA8', weight: 0.6, fillColor: '#7FC3E8', fillOpacity: 0.75 })
            .bindPopup('<strong>' + WE.UI.esc(p.species || p.scientific_name || 'GBIF record') + '</strong><br>' +
              WE.UI.esc(p.locality || 'Nepal') + '<br><span>GBIF occurrence record — historical record, not a real-time animal location or population size.</span>')
            .addTo(groups.points);
        });
      }).catch(function () {
        (WE.DATA.speciesPoints || []).forEach(function (pt) {
          window.L.circleMarker([pt[0], pt[1]], { radius: 2.4, color: '#1B6FA8', weight: 0.6, fillColor: '#7FC3E8', fillOpacity: 0.75 })
            .bindPopup('<strong>' + WE.UI.esc(pt[2] || 'GBIF record') + '</strong><br>GBIF occurrence record — not a real-time location.')
            .addTo(groups.points);
        });
      });
    }
    if (layers.habitats) {
      (opts.habitats || WE.DATA.habitats).forEach(function (h) {
        var risk = riskOf(opts.risks, h.name);
        var status = risk ? risk.status : 'SAFE';
        var color = WE.UI.statusColor(status);
        var selected = h.name === opts.selected;
        var marker = window.L.circleMarker([h.lat, h.lon], {
          radius: selected ? 10 : 7, color: '#FFFFFF', weight: 2, fillColor: color, fillOpacity: 0.95
        }).bindPopup(
          '<strong>' + WE.UI.esc(h.name) + '</strong><br>' + WE.UI.esc(h.region) +
          '<br>Elevation ' + WE.UI.num(h.elevationM) + ' m · Forest ' + WE.UI.num(h.forestCoverPct) + '%' +
          (risk ? '<br><strong>' + WE.UI.esc(status) + ' · risk ' + WE.UI.num(risk.riskScore) + '/100</strong> for selected species/scenario' : '') +
          '<br><button type="button" class="btn btn-primary btn-sm" data-map-select="' + WE.UI.esc(h.name) + '">Select habitat</button>' +
          ' <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + googleOpenUrl(h) + '">Google Maps</a>'
        );
        marker.on('click', function () { if (opts.onSelect) opts.onSelect(h.name, false); });
        marker.addTo(groups.habitats);
        if (selected && opts.focusSelected) map.setView([h.lat, h.lon], 8);
      });
    }
    Object.keys(groups).forEach(function (key) { if (layers[key] || key === 'districts') groups[key].addTo(map); });
    map.on('popupopen', function (e) {
      var node = e.popup.getElement();
      if (!node) return;
      var btn = node.querySelector('[data-map-select]');
      if (btn) btn.addEventListener('click', function () {
        if (opts.onSelect) opts.onSelect(btn.getAttribute('data-map-select'), true);
        map.closePopup();
      });
    });
    setTimeout(function () { try { map.invalidateSize(); } catch (e) {} }, 60);
    return {
      map: map,
      reset: function () { map.setView(NEPAL_CENTER, opts.mini ? 6 : 7); },
      focus: function (habitat) { if (habitat) map.setView([habitat.lat, habitat.lon], 9); }
    };
  }
  return { init: init, googleEmbedUrl: googleEmbedUrl, googleOpenUrl: googleOpenUrl, NEPAL_CENTER: NEPAL_CENTER };
})();
