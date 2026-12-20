/* Leaflet map with SVG fallback. */
window.WE = window.WE || {};
WE.Map = (function () {
  'use strict';
  var map = null;
  var habitatLayer = null;
  var pointsLayer = null;
  var onSelect = null;
  var speciesColors = {
    'Panthera tigris': '#e67e22',
    'Rhinoceros unicornis': '#8e44ad',
    'Elephas maximus': '#2980b9',
    'Ailurus fulgens': '#c0392b',
    'Panthera uncia': '#16a085',
    'Gavialis gangeticus': '#b7950b'
  };
  function statusColor(status) {
    if (status === 'CRITICAL') return '#b91c1c';
    if (status === 'WARNING') return '#d97706';
    return '#2e7d4f';
  }
  function init(selectHandler) {
    onSelect = selectHandler;
    var element = document.getElementById('leafletMap');
    var fallback = document.getElementById('fallbackMap');
    if (typeof L === 'undefined' || !element) {
      if (element) element.style.display = 'none';
      if (fallback) fallback.style.display = 'block';
      return false;
    }
    map = L.map('leafletMap', { scrollWheelZoom: false })
      .setView([28.2, 84.1], 7);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(map);
    L.geoJSON(WE.DATA.districtGeoJson, {
      style: {
        color: '#5d8a6a',
        weight: 0.7,
        fillColor: '#bcd8bf',
        fillOpacity: 0.28
      },
      onEachFeature: function (feature, layer) {
        layer.bindTooltip(feature.properties.shapeName);
      }
    }).addTo(map);
    pointsLayer = L.layerGroup(
      WE.DATA.speciesPoints.map(function (point) {
        return L.circleMarker([point[0], point[1]], {
          radius: 2.4,
          color: speciesColors[point[2]] || '#333333',
          weight: 1,
          fillOpacity: 0.7
        });
      })
    ).addTo(map);
    habitatLayer = L.layerGroup().addTo(map);
    L.control.scale({ imperial: false }).addTo(map);
    return true;
  }
  function setPointsVisible(visible) {
    if (!map || !pointsLayer) {
      var fallbackPoints = document.getElementById('fallbackPoints');
      if (fallbackPoints) {
        fallbackPoints.style.display = visible ? '' : 'none';
      }
      return;
    }
    if (visible) {
      pointsLayer.addTo(map);
    } else {
      map.removeLayer(pointsLayer);
    }
  }
  function drawHabitats(speciesName, scenario, selectedHabitat) {
    var risks = WE.Detector.allHabitatRisks(speciesName, scenario);
    var byName = {};
    risks.forEach(function (risk) { byName[risk.habitat] = risk; });
    if (map && habitatLayer) {
      habitatLayer.clearLayers();
      WE.DATA.habitats.forEach(function (habitat) {
        var risk = byName[habitat.name];
        var marker = L.circleMarker([habitat.lat, habitat.lon], {
          radius: habitat.name === selectedHabitat ? 11 : 8,
          color: '#ffffff',
          weight: 2,
          fillColor: statusColor(risk.status),
          fillOpacity: 0.95
        });
        marker.bindTooltip(
          '<b>' + habitat.name + '</b><br>' +
          risk.status + ' · risk ' + risk.riskScore + '/100'
        );
        marker.on('click', function () {
          if (onSelect) onSelect(habitat.name);
        });
        marker.addTo(habitatLayer);
      });
    }
    var fallbackMarkers = document.getElementById('fallbackMarkers');
    if (fallbackMarkers) {
      fallbackMarkers.innerHTML = WE.DATA.habitats.map(function (habitat) {
        var risk = byName[habitat.name];
        var x = (habitat.lon - 80.0) / 8.3 * 760;
        var y = (30.5 - habitat.lat) / 4.2 * 380;
        var radius = habitat.name === selectedHabitat ? 10 : 7;
        return '<circle class="habitat-marker" cx="' + x.toFixed(1) +
          '" cy="' + y.toFixed(1) + '" r="' + radius +
          '" fill="' + statusColor(risk.status) +
          '" onclick="WE.App.selectHabitat(\'' + habitat.name + '\')">' +
          '<title>' + habitat.name + ': ' + risk.status + ' ' +
          risk.riskScore + '</title></circle>';
      }).join('');
    }
    return risks;
  }
  function focusHabitat(habitatName) {
    var habitat = WE.Detector.findHabitat(habitatName);
    if (map && habitat) {
      map.flyTo([habitat.lat, habitat.lon], 8, { duration: 0.8 });
    }
  }
  function resetView() {
    if (map) map.flyTo([28.2, 84.1], 7, { duration: 0.8 });
  }
  return {
    init: init,
    drawHabitats: drawHabitats,
    setPointsVisible: setPointsVisible,
    focusHabitat: focusHabitat,
    resetView: resetView,
    statusColor: statusColor
  };
})();
