/* Ranger report export: text, JSON and CSV downloads. */
window.WE = window.WE || {};
WE.Report = (function () {
  'use strict';
  function download(filename, content, type) {
    var blob = new Blob([content], { type: type || 'text/plain' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 500);
  }
  function textReport(result, alternatives) {
    var lines = [];
    lines.push('WILD ESCAPE RANGER REPORT');
    lines.push('Team Stallion · Himalayan White House Pre-Hackathon');
    lines.push('');
    lines.push('Species: ' + result.species + ' (' + result.scientificName + ')');
    lines.push('Habitat: ' + result.habitat + ', ' + result.region);
    lines.push('Status: ' + result.status + ' (' + result.riskScore + '/100)');
    lines.push('');
    lines.push('Scenario: +' + result.scenario.tempRise + '°C, ' +
      result.scenario.rainChange + '% rainfall, ' +
      result.scenario.forestLoss + '% forest loss');
    lines.push('Future temperature: ' + result.futureTempC + '°C');
    lines.push('Future rainfall: ' + result.futureRainMm + ' mm');
    lines.push('Future forest cover: ' + result.futureForestPct + '%');
    lines.push('');
    lines.push('Explanation:');
    lines.push(result.explanation);
    lines.push('');
    lines.push('Top stress factors:');
    result.reasons.forEach(function (reason) {
      lines.push('- ' + reason.factor + ': ' + Math.round(reason.stress));
    });
    lines.push('');
    lines.push('Ranger actions:');
    result.actions.forEach(function (action) {
      lines.push('- ' + action);
    });
    lines.push('');
    lines.push('Alternative habitats:');
    alternatives.forEach(function (alt, index) {
      lines.push((index + 1) + '. ' + alt.habitat + ' — ' +
        alt.matchPct + '% match, ' + alt.status +
        ' risk ' + alt.riskScore);
    });
    lines.push('');
    lines.push('Data: Global Forest Watch, FAO, GBIF, geoBoundaries,');
    lines.push('NASA POWER, Open-Meteo. Prototype decision support,');
    lines.push('not an official ranger alert.');
    return lines.join('\n');
  }
  function downloadText(result, alternatives) {
    download('wild-escape-ranger-report.txt',
      textReport(result, alternatives), 'text/plain');
  }
  function downloadJson(result, alternatives) {
    download('wild-escape-result.json',
      JSON.stringify({ result: result, alternatives: alternatives }, null, 2),
      'application/json');
  }
  function downloadCsv(result, alternatives) {
    var rows = [['habitat', 'region', 'match_pct', 'status', 'risk_score']];
    alternatives.forEach(function (alt) {
      rows.push([alt.habitat, alt.region, alt.matchPct, alt.status, alt.riskScore]);
    });
    var csv = rows.map(function (row) {
      return row.map(function (cell) {
        return '"' + String(cell).replace(/"/g, '""') + '"';
      }).join(',');
    }).join('\n');
    download('wild-escape-alternatives.csv', csv, 'text/csv');
  }
  return {
    downloadText: downloadText,
    downloadJson: downloadJson,
    downloadCsv: downloadCsv,
    textReport: textReport
  };
})();
