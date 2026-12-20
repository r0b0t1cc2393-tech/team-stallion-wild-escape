/* Daily actual data (data/daily/latest.json), refreshed by
   scripts/update-daily-data.mjs via the daily-data-update GitHub Action.
   Read fresh on each call so a redeploy / local re-run is picked up.
   Missing or corrupt file -> honest unavailable payload, never invented. */
const fs = require('fs');
const path = require('path');

const DAILY_PATH = path.join(__dirname, '..', '..', 'data', 'daily', 'latest.json');

function loadLatestDaily() {
  try {
    const d = JSON.parse(fs.readFileSync(DAILY_PATH, 'utf8'));
    if (!d || typeof d !== 'object' || !d.fetched_at) throw new Error('unexpected shape');
    return d;
  } catch (e) {
    return {
      schema_version: 1, fetched_at: null, status: 'unavailable',
      summary: null, briefing: null, sources: {},
      gbif: null, climate: null, nasa_power: null,
      note: 'Daily data file not available in this deployment yet; run npm run update:daily. Nothing invented.'
    };
  }
}

/* One grounded paragraph for the assistant system prompt. Returns '' when
   no daily data exists so the prompt stays exactly as before. */
function dailyContextText() {
  const d = loadLatestDaily();
  if (!d.fetched_at || !d.summary) return '';
  let text = ' Daily actual data (fetched ' + d.fetched_at + ', status ' + d.status +
    '; GBIF + Open-Meteo + NASA POWER, refreshed daily): ' + d.summary;
  if (d.briefing && d.briefing.text) text += ' Daily briefing: ' + d.briefing.text;
  text += ' Prefer these dated daily values over older bundled GBIF/climate figures when asked about current/latest data, and cite the fetched date.';
  return text;
}

module.exports = { loadLatestDaily, dailyContextText, DAILY_PATH };
