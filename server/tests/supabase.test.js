/* Supabase auto-seed + API-shape tests with a mocked client. No network. */
const test = require('node:test');
const assert = require('node:assert/strict');
delete process.env.SUPABASE_ANON_KEY;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.SUPABASE_URL;
const s = require('../src/supabase');
const { seedRows, loadBoardPins } = require('../src/seed-data');

/* Minimal fake PostgREST-ish client: counts, upsert, select/order/limit. */
function fakeClient(initialCounts) {
  const store = { counts: { ...initialCounts }, upserts: [], rows: {
    board_pins: [{ id: 'pin-0', payload: { id: 'pin-0', title: 'T', category: 'Climate', subject: 'Langtang National Park', height: 420 } }],
    predictions: [{ id: 'p1', species: 'Red Panda', habitat: 'Langtang National Park', status: 'CRITICAL', risk_score: 72 }],
    chat_messages: [{ id: 'c1', question: 'Why?', provider: 'Gemini', attachment_types: [], attachment_count: 0 }]
  } };
  const client = {
    from(table) {
      return {
        select(cols, opts) {
          if (opts && opts.head) return Promise.resolve({ count: store.counts[table] || 0, error: null });
          const result = { data: store.rows[table] || [], error: null };
          result.order = () => ({ limit: () => Promise.resolve(result) });
          return result;
        },
        upsert(rows, opts) {
          store.upserts.push({ table, n: rows.length, conflict: opts.onConflict });
          store.counts[table] = rows.length;
          return Promise.resolve({ error: null });
        },
        insert(row) { store.rows[table].push(row); return Promise.resolve({ error: null }); }
      };
    }
  };
  return { client, store };
}

test('Supabase URL is prefilled public default, keys not configured by default', () => {
  assert.equal(s.supabaseUrl(), 'https://qimzttezwjptoxrjznjj.supabase.co');
  assert.equal(s.isConfigured(), false);
  assert.equal(s.hasServiceRole(), false);
});

test('tablesNeedingSeed decision', () => {
  assert.deepEqual(s.tablesNeedingSeed({ species: 6, habitats: 13, datasets: 11, board_pins: 25 }), []);
  assert.deepEqual(s.tablesNeedingSeed({ species: 0, habitats: 13, datasets: 11, board_pins: 25 }), ['species']);
  assert.deepEqual(s.tablesNeedingSeed({}), ['species', 'habitats', 'datasets', 'board_pins']);
  assert.deepEqual(s.tablesNeedingSeed(null), ['species', 'habitats', 'datasets', 'board_pins']);
});

test('seedRows carries researched real data counts', () => {
  const rows = seedRows();
  assert.equal(rows.species.rows.length, 6);
  assert.equal(rows.habitats.rows.length, 13);
  assert.equal(rows.datasets.rows.length, 11);
  assert.equal(rows.board_pins.rows.length, 25);
  assert.equal(loadBoardPins()[0].subject, 'Langtang National Park');
});

test('ensureSeeded upserts only empty tables (mocked)', async () => {
  const { client, store } = fakeClient({ species: 0, habitats: 13, datasets: 0, board_pins: 25 });
  const r = await s.ensureSeeded(seedRows(), client);
  assert.equal(r.status, 'seeded');
  assert.deepEqual(store.upserts.map(u => u.table), ['species', 'datasets']);
  assert.equal(r.seeded.species, 6);
  assert.equal(r.seeded.datasets, 11);
});

test('ensureSeeded no-ops when already seeded / not configured', async () => {
  const { client, store } = fakeClient({ species: 6, habitats: 13, datasets: 11, board_pins: 25 });
  const r = await s.ensureSeeded(seedRows(), client);
  assert.equal(r.status, 'already-seeded');
  assert.equal(store.upserts.length, 0);
  const noKey = await s.ensureSeeded(seedRows());
  assert.equal(noKey.status, 'not-configured');
});

test('list helpers shape with mocked client; null when not configured', async () => {
  assert.equal(await s.listPredictions(5), null);
  assert.equal(await s.listChatHistory(5), null);
  assert.equal(await s.listBoardPins(), null);
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only-fake-key';
  const { client } = fakeClient({});
  s._setClientForTests(client);
  const pins = await s.listBoardPins();
  assert.equal(pins[0].title, 'T');
  const preds = await s.listPredictions(5);
  assert.equal(preds[0].risk_score, 72);
  const chat = await s.listChatHistory(5);
  assert.equal(chat[0].provider, 'Gemini');
  assert.equal(await s.addBoardPin({ id: 'pin-user-x', title: 'New', category: 'Data', subject: 'Red Panda', height: 360 }), true);
  s._setClientForTests(null);
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
});
