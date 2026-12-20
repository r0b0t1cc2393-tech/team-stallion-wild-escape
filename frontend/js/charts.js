/* Wild Escape evidence charts (Chart.js, vendored) with honest fallback. */
window.WE = window.WE || {};
WE.Charts = (function () {
  'use strict';
  var instances = {};
  function destroy(id) {
    if (instances[id]) { try { instances[id].destroy(); } catch (e) {} delete instances[id]; }
  }
  function fallback(canvas, labels, values, unit) {
    var box = canvas.parentElement;
    if (!box) return;
    var max = Math.max.apply(null, values.map(Math.abs).concat([1]));
    var step = Math.max(1, Math.floor(labels.length / 12));
    var html = '<div class="chart-fallback" role="img" aria-label="Chart fallback: ' + WE.UI.esc(unit) + '">';
    labels.forEach(function (label, i) {
      if (i % step !== 0 && i !== labels.length - 1) return;
      var pct = Math.round(Math.abs(values[i]) / max * 100);
      html += '<div class="stress-row"><span>' + WE.UI.esc(label) + '</span>' +
        '<span class="stress-bar"><span class="stress-fill" style="width:' + pct + '%;background:#426B50"></span></span>' +
        '<strong>' + WE.UI.num(values[i], 1) + '</strong></div>';
    });
    box.innerHTML = html + '<p class="source-note">Chart library unavailable — showing the same real values as bars (' + WE.UI.esc(unit) + ').</p></div>';
  }
  function make(canvas, config, labels, values, unit) {
    if (!canvas) return;
    destroy(canvas.id);
    if (!window.Chart) { fallback(canvas, labels, values, unit); return; }
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    var tick = dark ? '#C9D4CC' : '#78838B';
    var grid = dark ? 'rgba(255,255,255,.12)' : 'rgba(16,58,92,.10)';
    config.options = config.options || {};
    config.options.responsive = true;
    config.options.maintainAspectRatio = false;
    config.options.plugins = config.options.plugins || {};
    config.options.plugins.legend = { labels: { color: tick, boxWidth: 12, font: { family: 'Inter' } } };
    config.options.scales = config.options.scales || {};
    ['x', 'y'].forEach(function (axis) {
      config.options.scales[axis] = config.options.scales[axis] || {};
      config.options.scales[axis].ticks = Object.assign({ color: tick, maxTicksLimit: 8 }, config.options.scales[axis].ticks || {});
      config.options.scales[axis].grid = Object.assign({ color: grid }, config.options.scales[axis].grid || {});
      if (config.options.scales[axis].title) config.options.scales[axis].title.color = tick;
    });
    instances[canvas.id] = new window.Chart(canvas.getContext('2d'), config);
  }
  function forest(canvas, series) {
    series = (series || []).filter(function (d) { return d.year >= 2001 && d.year <= 2024; });
    var labels = series.map(function (d) { return d.year; });
    var total = series.map(function (d) { return d.total_ha != null ? d.total_ha : d.hectares; });
    var agri = series.map(function (d) { return d.agriculture_ha || 0; });
    var fire = series.map(function (d) { return d.wildfire_ha || 0; });
    make(canvas, {
      type: 'bar',
      data: { labels: labels, datasets: [
        { label: 'Total tree cover loss (ha)', data: total, backgroundColor: labels.map(function (y) { return y === 2009 ? '#C94C4C' : '#426B50'; }), borderRadius: 3 },
        { label: 'Agriculture-driven (ha)', data: agri, type: 'line', borderColor: '#F4B942', backgroundColor: '#F4B942', tension: .25, pointRadius: 0 },
        { label: 'Wildfire-driven (ha)', data: fire, type: 'line', borderColor: '#D94F7A', backgroundColor: '#D94F7A', tension: .25, pointRadius: 0 }
      ] },
      options: { scales: { y: { title: { display: true, text: 'hectares / year' } } },
        plugins: { tooltip: { callbacks: { afterLabel: function (c) { return c.label === '2009' ? 'Peak year: 5,028 ha' : ''; } } } } }
    }, labels, total, 'hectares per year, 2001–2024; 2009 peak highlighted');
  }
  function temperature(canvas, series) {
    series = (series || []).filter(function (d) { return d.year >= 1990; });
    var labels = series.map(function (d) { return d.year; });
    var vals = series.map(function (d) { return d.anomaly_c != null ? d.anomaly_c : d.anomalyC; });
    make(canvas, {
      type: 'line',
      data: { labels: labels, datasets: [{ label: 'Temperature anomaly (°C)', data: vals, borderColor: '#1B6FA8', backgroundColor: 'rgba(127,195,232,.25)', fill: true, tension: .3, pointRadius: 0,
        segment: { borderColor: function (c) { return c.p1.parsed.y >= 0 ? '#C94C4C' : '#1B6FA8'; } } }] },
      options: { scales: { y: { title: { display: true, text: '°C anomaly (zero baseline)' } } } }
    }, labels, vals, '°C anomaly since 1990');
  }
  return { forest: forest, temperature: temperature, destroy: destroy };
})();
