/* Wild Escape ranger reports: backend /api/report first, local fallback. */
window.WE = window.WE || {};
WE.Report = (function () {
  'use strict';
  function payload(state, format) {
    var s = state.scenario;
    return { species: state.species, habitat: state.habitat, format: format,
      temp_rise: s.tempRise, rain_change: s.rainChange, forest_loss: s.forestLoss,
      fire: s.fire, flood: s.flood, encroachment: s.encroachment };
  }
  function save(filename, content, type) {
    var blob = new Blob([content], { type: type || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 800);
  }
  function localReport(state, format) {
    var r = state.result, alts = state.alternatives || [];
    if (format === 'json') {
      return { filename: 'wild-escape-report.json', content: JSON.stringify({ project: 'Wild Escape — Team Stallion', species: state.species, habitat: state.habitat, scenario: state.scenario, result: r, alternatives: alts, disclaimer: 'Prototype decision support. Simulated scenario; profile values are prototype estimates. Match is not survival probability.' }, null, 2), type: 'application/json' };
    }
    if (format === 'csv') {
      var rows = [['rank', 'habitat', 'region', 'match_pct', 'risk_score', 'status', 'known_habitat']];
      alts.forEach(function (a, i) { rows.push([i + 1, a.habitat, a.region, a.matchPct, a.riskScore, a.status, a.knownHabitat]); });
      return { filename: 'wild-escape-alternatives.csv', content: rows.map(function (row) { return row.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n'), type: 'text/csv' };
    }
    var lines = [
      'WILD ESCAPE — RANGER REPORT (Team Stallion)', 'Understand the Risk. Discover the Refuge. Protect the Wild.', '',
      'Species: ' + state.species, 'Habitat: ' + state.habitat,
      'Scenario (simulated, not observed): +' + state.scenario.tempRise + '°C, rainfall ' + state.scenario.rainChange + '%, forest loss ' + state.scenario.forestLoss + '%, fire +' + state.scenario.fire + '%, flood +' + state.scenario.flood + '%, encroachment +' + state.scenario.encroachment + '%', '',
      'RESULT: ' + r.status + ' — risk ' + r.riskScore + '/100',
      'Future: ' + r.futureTempC + '°C, ' + r.futureRainMm + ' mm rainfall, ' + r.futureForestPct + '% forest cover', '',
      'Ecological stress reasons:'
    ];
    (r.stressBreakdown || r.reasons || []).forEach(function (x) { lines.push('- ' + x.factor + ': ' + Math.round(x.stress) + '/100'); });
    lines.push('', 'Ranger actions (prototype guidance, not official instructions):');
    (r.actions || []).forEach(function (a) { lines.push('- ' + a); });
    lines.push('', 'Alternative refuges (match = suitability ranking, not survival probability):');
    alts.forEach(function (a, i) { lines.push((i + 1) + '. ' + a.habitat + ' — ' + a.matchPct + '% match, ' + a.status + ', risk ' + a.riskScore + '/100'); });
    lines.push('', 'Sources: Global Forest Watch/OWID, GBIF, NASA POWER, FAO, geoBoundaries. Nepal tree cover loss 2001–2024: 52,133 ha. Temperature anomaly 2024: +0.87°C.',
      'Disclaimer: prototype decision-support tool, not an official conservation alert system. Field verification required.');
    return { filename: 'wild-escape-ranger-report.txt', content: lines.join('\n'), type: 'text/plain;charset=utf-8' };
  }
  function download(state, format) {
    return fetch('/api/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload(state, format)) })
      .then(function (res) { if (!res.ok) throw new Error('report API ' + res.status); return res.json(); })
      .then(function (data) {
        save(data.filename || ('wild-escape-report.' + format), typeof data.content === 'string' ? data.content : JSON.stringify(data.content, null, 2),
          format === 'json' ? 'application/json' : format === 'csv' ? 'text/csv' : 'text/plain;charset=utf-8');
        return 'backend';
      })
      .catch(function () {
        var local = localReport(state, format);
        save(local.filename, local.content, local.type);
        return 'local';
      });
  }
  return { download: download, localReport: localReport };
})();
