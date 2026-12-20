/* Seed Supabase with the real Wild Escape data (same files the server
   bundles as fallback): species, habitats, datasets + discovery board pins.
   Prereqs: 1) run supabase/schema.sql in the Supabase SQL editor
            2) npm run setup-keys  (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
   Usage: npm run seed:supabase */
require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const fs = require('fs');
const path = require('path');
const { loadAll, ROOT } = require('./src/data');
const supabase = require('./src/supabase');

/* Board pins live in the client (client/src/App.jsx BOARD_PINS tuples:
   [title, category, subject, height]). Parse them read-only; if the client
   shape changes and nothing parses, seed zero pins honestly. */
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
      pins.push({ id, payload: { id, title: m[1], category: m[2], subject: m[3], height: Number(m[4]) } });
    }
    return pins;
  } catch (e) { return []; }
}

(async () => {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('SUPABASE_URL and/or SUPABASE_SERVICE_ROLE_KEY not set in server/.env — cannot seed.');
    console.error('Steps: 1) Create a Supabase project, run supabase/schema.sql in its SQL editor.');
    console.error('       2) npm run setup-keys  (paste SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY)');
    console.error('       3) npm run seed:supabase');
    console.error('The server still runs meanwhile on bundled real data files (db: "not-configured").');
    process.exit(1);
  }
  const db = supabase.getClient();
  const data = loadAll();
  const pins = loadBoardPins();
  const jobs = [
    ['species', data.species.map(s => ({ name: s.name, payload: s })), 'name'],
    ['habitats', data.habitats.map(h => ({ name: h.name, payload: h })), 'name'],
    ['datasets', data.datasets.map(d => ({ key: d.key, payload: d })), 'key'],
    ['board_pins', pins, 'id']
  ];
  for (const [table, rows, conflict] of jobs) {
    if (!rows.length) { console.log(`board_pins: no pins found in client source — seeded 0 (honest empty).`); continue; }
    const { error } = await db.from(table).upsert(rows, { onConflict: conflict });
    if (error) {
      console.error(`Seed failed on ${table}: ${error.message}`);
      console.error('Did you run supabase/schema.sql in the Supabase SQL editor first?');
      process.exit(1);
    }
    console.log(`Upserted ${rows.length} rows into ${table}.`);
  }
  const check = await supabase.loadData(true);
  console.log('Supabase now reports:', check.status, JSON.stringify(check.counts || {}));
})().catch(e => { console.error('Seed failed:', e.message); process.exit(1); });
