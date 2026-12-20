/* BACKUP manual seed — normally NOT needed: the server auto-seeds empty
   Supabase tables on startup once the service-role key is in server/.env.
   Supabase URL is prefilled in code; only the key comes from server/.env.
   Usage: npm run seed:supabase */
require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const supabase = require('./src/supabase');
const { seedRows } = require('./src/seed-data');
(async () => {
  if (!supabase.hasServiceRole()) {
    console.error('SUPABASE_SERVICE_ROLE_KEY not set in server/.env — run SETUP_KEYS.bat and paste it (URL is already prefilled).');
    process.exit(1);
  }
  const rows = seedRows();
  const db = supabase.getClient();
  for (const [table, spec] of Object.entries(rows)) {
    const { error } = await db.from(table).upsert(spec.rows, { onConflict: spec.conflict });
    if (error) { console.error('Seed failed on ' + table + ': ' + error.message); process.exit(1); }
    console.log('Upserted ' + spec.rows.length + ' rows into ' + table + '.');
  }
  const check = await supabase.loadData(true);
  console.log('Supabase now reports:', check.status, JSON.stringify(check.counts || {}));
})().catch(e => { console.error('Seed failed:', e.message); process.exit(1); });
