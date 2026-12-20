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

/* Public project URL (not a secret) — prefilled so the user never types it.
   Env SUPABASE_URL overrides for a different project. Anon/service-role
   KEYS are secrets: only from server/.env, never hardcoded or committed.
   The service-role key bypasses RLS, so putting it in code/GitHub/ZIP
   would give anyone full database access and it would be revoked. */
const DEFAULT_SUPABASE_URL = 'https://qimzttezwjptoxrjznjj.supabase.co';
const url = () => (process.env.SUPABASE_URL || '').trim() || DEFAULT_SUPABASE_URL;
const serviceKey = () => (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const anonKey = () => (process.env.SUPABASE_ANON_KEY || '').trim();
const isConfigured = () => !!(serviceKey() || anonKey());
const hasServiceRole = () => !!serviceKey();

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
    return { status: 'not-configured', detail: 'Supabase keys not pasted yet (run SETUP_KEYS.bat once); URL is prefilled. Serving bundled real data files meanwhile' };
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
        ? 'Supabase reachable but tables are empty — auto-seed runs on startup when the service-role key is pasted. Serving bundled real data files until seeded.'
        : 'Supabase connected (' + (hasServiceRole() ? 'service role' : 'anon read-only') + '); species/habitats/datasets loaded from Postgres',
      species, habitats, datasets, counts
    };
  } catch (e) {
    result = {
      status: 'unreachable',
      detail: 'Supabase unreachable (' + cleanDetail(e) + '); serving bundled real data files. Check the anon/service-role keys pasted in SETUP_KEYS.bat (not swapped).'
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


/* ---- Auto-seed + full REST data helpers (service role writes) ---- */
const SEED_TABLES = ['species', 'habitats', 'datasets', 'board_pins'];
/* Pure decision, unit-tested: which seed tables are empty/missing counts. */
function tablesNeedingSeed(countsByTable) {
  return SEED_TABLES.filter(t => !countsByTable || !(countsByTable[t] > 0));
}
async function tableCount(db, table) {
  const r = await withTimeout(db.from(table).select('*', { count: 'exact', head: true }), TIMEOUT_MS);
  if (r.error) throw r.error;
  return typeof r.count === 'number' ? r.count : 0;
}
/* rowsByTable: {species:{rows,conflict},...}. Upserts only empty tables.
   Returns {status:'seeded'|'already-seeded'|'not-configured'|'error', seeded:{}, detail} */
async function ensureSeeded(rowsByTable, clientOverride) {
  if (!clientOverride && !hasServiceRole()) {
    return { status: 'not-configured', seeded: {}, detail: 'service-role key not pasted yet — auto-seed will run on first start after SETUP_KEYS.bat' };
  }
  try {
    const db = clientOverride || getClient();
    const countsByTable = {};
    for (const t of SEED_TABLES) countsByTable[t] = await tableCount(db, t);
    const need = tablesNeedingSeed(countsByTable);
    if (!need.length) return { status: 'already-seeded', seeded: {}, counts: countsByTable, detail: 'Supabase tables already contain data; nothing to seed' };
    const seeded = {};
    for (const t of need) {
      const spec = (rowsByTable || {})[t];
      if (!spec || !spec.rows || !spec.rows.length) { seeded[t] = 0; continue; }
      const r = await withTimeout(db.from(t).upsert(spec.rows, { onConflict: spec.conflict }), 20000);
      if (r.error) throw r.error;
      seeded[t] = spec.rows.length;
    }
    cache = null;
    return { status: 'seeded', seeded, detail: 'Auto-seeded empty Supabase tables: ' + Object.entries(seeded).map(([t, n]) => t + '=' + n).join(', ') };
  } catch (e) {
    return { status: 'error', seeded: {}, detail: 'Auto-seed failed (' + cleanDetail(e) + '); serving bundled real data files. Check service-role key.' };
  }
}
async function listBoardPins() {
  if (!isConfigured()) return null;
  const r = await withTimeout(getClient().from('board_pins').select('id,payload'), TIMEOUT_MS);
  if (r.error) throw r.error;
  return (r.data || []).map(x => x.payload).filter(Boolean);
}
async function addBoardPin(pin) {
  if (!hasServiceRole()) return false;
  const r = await withTimeout(getClient().from('board_pins').insert({ id: pin.id, payload: pin }), TIMEOUT_MS);
  if (r.error) throw r.error;
  cache = null;
  return true;
}
async function listPredictions(limit) {
  if (!isConfigured()) return null;
  const n = Math.min(100, Math.max(1, Number(limit) || 20));
  const r = await withTimeout(getClient().from('predictions')
    .select('id,created_at,species,habitat,status,risk_score,scenario,top_alternative,match_pct')
    .order('created_at', { ascending: false }).limit(n), TIMEOUT_MS);
  if (r.error) throw r.error;
  return r.data || [];
}
async function listChatHistory(limit) {
  if (!isConfigured()) return null;
  const n = Math.min(100, Math.max(1, Number(limit) || 20));
  const r = await withTimeout(getClient().from('chat_messages')
    .select('id,created_at,question,provider,attachment_types,attachment_count')
    .order('created_at', { ascending: false }).limit(n), TIMEOUT_MS);
  if (r.error) throw r.error;
  return r.data || [];
}
function _setClientForTests(c) { client = c; cache = null; }

module.exports = { DEFAULT_SUPABASE_URL, supabaseUrl: url, getClient, isConfigured, hasServiceRole, loadData, counts, savePrediction, saveChat, SEED_TABLES, tablesNeedingSeed, ensureSeeded, listBoardPins, addBoardPin, listPredictions, listChatHistory, _setClientForTests };
