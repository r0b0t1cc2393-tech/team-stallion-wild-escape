/* Seed rows built from the same real bundled data files the server serves
   as fallback. Used by auto-seed on startup and by seed-supabase.js. */
const fs = require('fs');
const path = require('path');
const { loadAll, ROOT } = require('./data');
const supabase = require('./supabase');

/* Board pins live in the client (BOARD_PINS tuples). Parse read-only; if the
   client shape changes and nothing parses, seed zero pins honestly. */
function loadBoardPins() {
  try {
    const src = fs.readFileSync(path.join(ROOT, 'client/src/App.jsx'), 'utf8');
    const block = src.match(/const BOARD_PINS = \[([\s\S]*?)\]\.map\(/);
    if (!block) return [];
    const pins = [];
    const tuple = /\[\s*'((?:[^'\\]|\\.)*)'\s*,\s*'((?:[^'\\]|\\.)*)'\s*,\s*'((?:[^'\\]|\\.)*)'\s*,\s*(\d+)\s*\]/g;
    let m;
    while ((m = tuple.exec(block[1])) !== null) {
      const id = 'pin-' + pins.length;
      pins.push({ id, title: m[1], category: m[2], subject: m[3], height: Number(m[4]) });
    }
    return pins;
  } catch (e) { return []; }
}
function seedRows(data) {
  const d = data || loadAll();
  return {
    species: { rows: d.species.map(s => ({ name: s.name, payload: s })), conflict: 'name' },
    habitats: { rows: d.habitats.map(h => ({ name: h.name, payload: h })), conflict: 'name' },
    datasets: { rows: d.datasets.map(x => ({ key: x.key, payload: x })), conflict: 'key' },
    board_pins: { rows: loadBoardPins().map(pin => ({ id: pin.id, payload: pin })), conflict: 'id' }
  };
}
/* Called on every server start: seeds only empty tables, logs clearly. */
async function autoSeed(log) {
  const say = log || console.log;
  if (!supabase.hasServiceRole()) {
    say('[Supabase] URL prefilled (' + supabase.supabaseUrl() + '); paste anon + service-role keys once in SETUP_KEYS.bat — data auto-seeds on next start. Serving bundled real data meanwhile.');
    return { status: 'not-configured', seeded: {} };
  }
  const r = await supabase.ensureSeeded(seedRows());
  say('[Supabase] ' + r.detail);
  return r;
}
module.exports = { loadBoardPins, seedRows, autoSeed };
