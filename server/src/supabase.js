/* Supabase (Postgres) data layer — primary database.
   Reads: SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (preferred) or anon key.
   Writes (predictions/chat metadata/seed): service-role key only; the anon
   key has no INSERT policy under RLS, so writes are honestly skipped.
   Keys never leave the server and are never logged or returned. */
const { createClient } = require('@supabase/supabase-js');

const TTL_MS = Number(process.env.SUPABASE_CACHE_TTL_MS) || 60000;
const TIMEOUT_MS = 6000;
let client = null;
let cache = null; // { at, result }

const url = () => (process.env.SUPABASE_URL || '').trim();
const serviceKey = () => (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const anonKey = () => (process.env.SUPABASE_ANON_KEY || '').trim();
const isConfigured = () => !!(url() && (serviceKey() || anonKey()));
const hasServiceRole = () => !!(url() && serviceKey());

function getClient() {
  if (!isConfigured()) return null;
  if (!client) {
    client = createClient(url(), serviceKey() || anonKey(), {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  }
  return client;
}
function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => {
      const e = new Error('Supabase request timed out'); e.category = 'timeout'; reject(e);
    }, ms))
  ]);
}
const cleanDetail = e => String((e && e.message) || e || 'unknown error').slice(0, 200);

/* Load species/habitats/datasets payload rows. Returns one of:
   { status:'not-configured'|'unreachable'|'supabase', detail, species?,
     habitats?, datasets?, counts? }  Cached for TTL_MS. */
async function loadData(force) {
  if (!isConfigured()) {
    return { status: 'not-configured', detail: 'SUPABASE_URL / key not set in server/.env (run setup-keys); serving bundled real data files' };
  }
  if (!force && cache && Date.now() - cache.at < TTL_MS) return cache.result;
  let result;
  try {
    const db = getClient();
    const [sp, hb, ds, pins] = await withTimeout(Promise.all([
      db.from('species').select('name,payload'),
      db.from('habitats').select('name,payload'),
      db.from('datasets').select('key,payload'),
      db.from('board_pins').select('id', { count: 'exact', head: true })
    ]), TIMEOUT_MS);
    for (const r of [sp, hb, ds]) if (r.error) throw r.error;
    const species = (sp.data || []).map(r => r.payload).filter(Boolean);
    const habitats = (hb.data || []).map(r => r.payload).filter(Boolean);
    const datasets = (ds.data || []).map(r => r.payload).filter(Boolean);
    const counts = { species: species.length, habitats: habitats.length, datasets: datasets.length };
    if (!pins.error && typeof pins.count === 'number') counts.board_pins = pins.count;
    const empty = !species.length && !habitats.length && !datasets.length;
    result = {
      status: 'supabase',
      detail: empty
        ? 'Supabase reachable but tables are empty — run supabase/schema.sql, then npm run seed:supabase. Serving bundled real data files until seeded.'
        : 'Supabase connected (' + (hasServiceRole() ? 'service role' : 'anon read-only') + '); species/habitats/datasets loaded from Postgres',
      species, habitats, datasets, counts
    };
  } catch (e) {
    result = {
      status: 'unreachable',
      detail: 'Supabase unreachable (' + cleanDetail(e) + '); serving bundled real data files. Check SUPABASE_URL/key and that supabase/schema.sql was run.'
    };
  }
  cache = { at: Date.now(), result };
  return result;
}
async function counts() {
  const r = await loadData();
  return r.status === 'supabase' ? r.counts : null;
}

/* Fire-and-forget writes; never throw into a request handler. */
async function savePrediction(out) {
  if (!hasServiceRole() || !out) return false;
  try {
    const top = (out.alternatives || [])[0] || {};
    const { error } = await withTimeout(getClient().from('predictions').insert({
      species: out.species, habitat: out.habitat, status: out.status,
      risk_score: out.risk_score, scenario: out.scenario || {},
      top_alternative: top.habitat || null,
      match_pct: top.matchPct != null ? top.matchPct : (top.match_pct != null ? top.match_pct : null)
    }), TIMEOUT_MS);
    return !error;
  } catch (e) { return false; }
}
async function saveChat({ question, provider, attachments }) {
  if (!hasServiceRole()) return false;
  try {
    const atts = attachments || [];
    const { error } = await withTimeout(getClient().from('chat_messages').insert({
      question: String(question || '').slice(0, 300),
      provider: provider || null,
      attachment_types: atts.map(a => a.mime),
      attachment_count: atts.length
    }), TIMEOUT_MS);
    return !error;
  } catch (e) { return false; }
}

module.exports = { getClient, isConfigured, hasServiceRole, loadData, counts, savePrediction, saveChat };
