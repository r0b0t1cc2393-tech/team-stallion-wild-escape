/* Chart.js evidence charts with plain fallback bars. */
window.WE = window.WE || {};
WE.Charts = (function () {
  'use strict';
  function fallbackBars(elementId, rows, valueKey, maxValue, hotYear) {
    var element = document.getElementById(elementId);
    if (!element) return;
    element.innerHTML = rows.map(function (row) {
      var value = row[valueKey];
      var height = Math.max(3, Math.abs(value) / maxValue * 100);
      var hot = row.year === hotYear ? ' class="hot"' : '';
      return '<div' + hot + ' title="' + row.year + ': ' + value +
        '" style="height:' + height + '%"></div>';
    }).join('');
  }
  function init() {
    var loss = WE.DATA.treeCoverLoss;
    var anomaly = WE.DATA.temperatureAnomaly;
    fallbackBars('lossChart', loss, 'hectares', 5028, 2009);
    fallbackBars('anomChart', anomaly, 'anomalyC', 1, 2024);
    if (typeof Chart === 'undefined') return false;
    var lossFallback = document.getElementById('lossChart');
    var anomFallback = document.getElementById('anomChart');
    if (lossFallback) lossFallback.style.display = 'none';
    if (anomFallback) anomFallback.style.display = 'none';
    Chart.defaults.font.family = 'Inter, system-ui, sans-serif';
    Chart.defaults.color = '#5d7263';
    new Chart(document.getElementById('lossCanvas'), {
      type: 'bar',
      data: {
        labels: loss.map(function (row) { return row.year; }),
        datasets: [{
          label: 'Tree cover loss (ha)',
          data: loss.map(function (row) { return row.hectares; }),
          backgroundColor: loss.map(function (row) {
            return row.year === 2009 ? '#b91c1c' : '#2e7d4f';
          }),
          borderRadius: 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function (item) {
                return Math.round(item.parsed.y).toLocaleString() + ' hectares';
              }
            }
          }
        },
        scales: {
          x: { ticks: { maxTicksLimit: 8 }, grid: { display: false } },
          y: { beginAtZero: true, grid: { color: '#e7dfcd' } }
        }
      }
    });
    new Chart(document.getElementById('anomCanvas'), {
      type: 'line',
      data: {
        labels: anomaly.map(function (row) { return row.year; }),
        datasets: [{
          label: 'Temperature anomaly (°C)',
          data: anomaly.map(function (row) { return row.anomalyC; }),
          borderColor: '#b45309',
          backgroundColor: 'rgba(180,83,9,.14)',
          fill: true,
          tension: 0.32,
          pointRadius: 0,
          pointHoverRadius: 4,
          borderWidth: 2.5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { maxTicksLimit: 8 }, grid: { display: false } },
          y: { grid: { color: '#e7dfcd' } }
        }
      }
    });
    return true;
  }
  return { init: init };
})();
