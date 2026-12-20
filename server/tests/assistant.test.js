/* Unit tests: attachment validation, routing, payload builders, no-key
   behaviour. No network, no real keys. Run: node --test server/tests/ */
const test = require('node:test');
const assert = require('node:assert/strict');
for (const k of ['GROQ_API_KEY', 'GEMINI_API_KEY', 'NVIDIA_API_KEY', 'OPENROUTER_API_KEY']) delete process.env[k];
const a = require('../src/assistant');

const b64 = buf => Buffer.from(buf).toString('base64');
const img = { name: 'panda.png', mime: 'image/png', dataBase64: b64('fake-png-bytes') };
const vid = { name: 'clip.mp4', mime: 'video/mp4', dataBase64: b64('fake-mp4-bytes') };
const mov = { name: 'clip.mov', mime: 'video/quicktime', dataBase64: b64('fake-mov-bytes') };
const txt = { name: 'notes.md', mime: 'text/markdown', dataBase64: b64('# Langtang\nBamboo corridor notes') };

test('validateAttachments accepts image/video/mov/text and extracts text', () => {
  const out = a.validateAttachments([img, vid, mov, txt]);
  assert.deepEqual(out.map(x => x.kind), ['image', 'video', 'video', 'text']);
  assert.match(out[3].text, /Bamboo corridor/);
  assert.deepEqual(a.validateAttachments(undefined), []);
  const uri = a.validateAttachments([{ ...img, dataBase64: 'data:image/png;base64,' + img.dataBase64 }]);
  assert.equal(uri[0].kind, 'image');
});

test('validateAttachments rejects bad mime, bad base64, too many, oversize', () => {
  assert.throws(() => a.validateAttachments([{ name: 'x.exe', mime: 'application/x-msdownload', dataBase64: b64('x') }]),
    e => e.code === 'INVALID_ATTACHMENT' && e.status === 400);
  assert.throws(() => a.validateAttachments([{ name: 'x.png', mime: 'image/png', dataBase64: '!!!not-base64!!!' }]),
    e => e.code === 'INVALID_ATTACHMENT');
  assert.throws(() => a.validateAttachments([img, img, img, img, img]),
    e => /max 4/.test(e.message));
  const bigImg = { name: 'big.png', mime: 'image/png', dataBase64: b64(Buffer.alloc(10 * 1024 * 1024 + 1)) };
  assert.throws(() => a.validateAttachments([bigImg]), e => /limit is 10MB/.test(e.message));
  const bigTxt = { name: 'big.txt', mime: 'text/plain', dataBase64: b64(Buffer.alloc(1024 * 1024 + 1, 97)) };
  assert.throws(() => a.validateAttachments([bigTxt]), e => /limit is 1MB/.test(e.message));
  assert.throws(() => a.validateAttachments('nope'), e => e.code === 'INVALID_ATTACHMENT');
});

test('provider routing order: text / image / video', () => {
  assert.deepEqual(a.providerOrder([]), ['Groq', 'Gemini', 'NVIDIA NIM', 'OpenRouter']);
  assert.deepEqual(a.providerOrder([{ kind: 'text' }]), ['Groq', 'Gemini', 'NVIDIA NIM', 'OpenRouter']);
  assert.deepEqual(a.providerOrder([{ kind: 'image' }]), ['Gemini', 'OpenRouter', 'Groq']);
  assert.deepEqual(a.providerOrder([{ kind: 'image' }, { kind: 'video' }]), ['Gemini']);
});

test('ask with no keys throws NO_PROVIDER, never a canned answer', async () => {
  await assert.rejects(() => a.ask('Why is Langtang critical?', '', []),
    e => e.code === 'NO_PROVIDER' && e.status === 503 && Array.isArray(e.providers) && e.providers.length === 0);
  await assert.rejects(() => a.ask('', '', [], [vid]),
    e => e.code === 'NO_PROVIDER' && !/Gemini|Groq|NVIDIA|OpenRouter/.test(e.message));
});

test('Gemini payload: inline_data for image+video, text file in prompt', () => {
  const atts = a.validateAttachments([img, vid, txt]);
  const body = a.buildGeminiBody({ question: 'What is this?', context: 'ctx', history: [], attachments: atts });
  const parts = body.contents[body.contents.length - 1].parts;
  assert.match(parts[0].text, /What is this\?/);
  assert.match(parts[0].text, /Bamboo corridor/);
  assert.deepEqual(parts[1].inline_data.mime_type, 'image/png');
  assert.equal(parts[1].inline_data.data, img.dataBase64);
  assert.deepEqual(parts[2].inline_data.mime_type, 'video/mp4');
  assert.match(body.systemInstruction.parts[0].text, /52,133/);
});

test('OpenAI payload: image_url data URI, plain string without images', () => {
  const atts = a.validateAttachments([img]);
  const msgs = a.buildOpenAIMessages({ question: 'Describe', context: '', history: [{ role: 'user', content: 'hi' }], attachments: atts });
  const user = msgs[msgs.length - 1];
  assert.equal(user.content[0].type, 'text');
  assert.equal(user.content[1].type, 'image_url');
  assert.equal(user.content[1].image_url.url, 'data:image/png;base64,' + img.dataBase64);
  const plain = a.buildOpenAIMessages({ question: 'Hello', context: '', history: [], attachments: [] });
  assert.equal(typeof plain[plain.length - 1].content, 'string');
});

test('error categorization', () => {
  assert.equal(a.categorizeError({ status: 401 }), 'auth');
  assert.equal(a.categorizeError({ status: 403 }), 'auth');
  assert.equal(a.categorizeError({ status: 429 }), 'rate-limit');
  assert.equal(a.categorizeError({ status: 500 }), 'provider');
  assert.equal(a.categorizeError({ status: 404 }), 'model-not-found');
  assert.equal(a.categorizeError({ status: 400, providerMessage: 'model llama-x has been decommissioned' }), 'model-not-found');
  assert.equal(a.categorizeError({ status: 400, providerMessage: 'bad request' }), 'provider');
  const abort = new Error('aborted'); abort.name = 'AbortError';
  assert.equal(a.categorizeError(abort), 'timeout');
  assert.equal(a.categorizeError(new TypeError('fetch failed')), 'network');
});

test('testProviders with no keys: configured false, working null, supports shape', async () => {
  const providers = await a.testProviders();
  assert.equal(providers.length, 4);
  for (const p of providers) {
    assert.equal(p.configured, false);
    assert.equal(p.working, null);
    assert.equal(p.error_category, null);
    assert.equal(typeof p.model, 'string');
    assert.deepEqual(Object.keys(p.supports).sort(), ['image', 'text', 'video']);
  }
  const gemini = providers.find(p => p.name === 'Gemini');
  assert.equal(gemini.supports.video, true);
  assert.equal(providers.find(p => p.name === 'NVIDIA NIM').supports.image, false);
});

test('current default models (deprecated models replaced)', async () => {
  const providers = await a.testProviders();
  const byName = Object.fromEntries(providers.map(p => [p.name, p]));
  assert.equal(byName['Groq'].model, 'openai/gpt-oss-120b');
  assert.equal(byName['Groq'].vision_model, 'qwen/qwen3.8-27b');
  assert.equal(byName['Gemini'].model, 'gemini-3.6-flash');
  assert.equal(byName['NVIDIA NIM'].model, 'nvidia/nemotron-3.5-lightning-30b-a3b');
  assert.equal(byName['NVIDIA NIM'].vision_model, null);
  assert.equal(byName['NVIDIA NIM'].supports.image, false);
  assert.equal(byName['OpenRouter'].model, 'openrouter/free');
  assert.equal(byName['OpenRouter'].vision_model, 'openrouter/free');
  for (const p of providers) {
    assert.equal(p.http_status, null);
    assert.equal(p.error_message, null);
  }
});

test('sanitizeProviderMessage strips keys and truncates', () => {
  const out = a.sanitizeProviderMessage('Invalid API key gsk_abc123XYZ Bearer nvapi-secret123 AIzaSyFakeKey123 sk-or-v1-abc');
  assert.ok(!out.includes('gsk_abc123XYZ'));
  assert.ok(!out.includes('nvapi-secret123'));
  assert.ok(!out.includes('AIzaSyFakeKey123'));
  assert.ok(!out.includes('sk-or-v1-abc'));
  assert.match(out, /redacted/);
  assert.ok(a.sanitizeProviderMessage('x'.repeat(500)).length <= 240);
});

test('system prompt: clean markdown, capped tables, no HTML, source/date, observed vs projection', () => {
  const sys = a.buildOpenAIMessages({ question: 'Compare habitats', context: '', history: [], attachments: [] })[0].content;
  assert.match(sys, /clean Markdown only/);
  assert.match(sys, /never HTML/);
  assert.match(sys, /never <br> tags/);
  assert.match(sys, /Markdown table when comparing or listing structured data/);
  assert.match(sys, /at most 4 columns/);
  assert.match(sys, /source and date or year range/);
  assert.match(sys, /observed\/actual data versus projected/);
  const gem = a.buildGeminiBody({ question: 'Compare habitats', context: '', history: [], attachments: [] });
  assert.equal(gem.systemInstruction.parts[0].text, sys);
});

test('Detector AI analysis parses structured JSON and rejects provider leaks', () => {
  const good = JSON.stringify({ summary: 'CRITICAL 72/100 projection.', drivers: ['Forest stress', 'Heat stress'],
    alternative_rationale: 'Makalu Barun 89% match is safer.', ranger_actions: ['Protect corridor', 'Monitor bamboo'],
    uncertainty: 'Projection, not observed future.' });
  const out = a.parseDetectorAnalysis('```json\n' + good + '\n```');
  assert.equal(out.ai_model_used, true);
  assert.match(out.summary, /72/);
  assert.throws(() => a.parseDetectorAnalysis('not json'));
  assert.throws(() => a.parseDetectorAnalysis(JSON.stringify({ summary: 'Groq says CRITICAL', drivers: ['a','b'], alternative_rationale: 'x', ranger_actions: ['a','b'], uncertainty: 'y' })));
});

test('Detector AI analysis through mocked external API; no keys = honest failure', async () => {
  await assert.rejects(() => a.analyzeDetector({ status: 'CRITICAL', risk_score: 72 }),
    e => e.code === 'NO_PROVIDER');
  process.env.GROQ_API_KEY = 'test-key-not-real';
  const originalFetch = global.fetch;
  global.fetch = async (url, options) => {
    assert.match(String(url), /chat\/completions/);
    const body = JSON.parse(options.body);
    assert.match(body.messages[0].content, /Detector AI analyst/);
    assert.match(body.messages[1].content, /CRITICAL/);
    return { ok: true, text: async () => JSON.stringify({ choices: [{ message: { content: JSON.stringify({
      summary: 'CRITICAL 72/100 climate scenario projection for Red Panda in Langtang.',
      drivers: ['Forest cover falls to 27%', 'Temperature rises to 9°C'],
      alternative_rationale: 'Makalu Barun 89% match, SAFE, is the top refuge.',
      ranger_actions: ['Protect bamboo corridor', 'Monitor forest loss'],
      uncertainty: 'Projection based on actual inputs, not an observed future.'
    }) } }] }) };
  };
  try {
    const out = await a.analyzeDetector({ species: 'Red Panda', habitat: 'Langtang National Park', status: 'CRITICAL', risk_score: 72,
      alternatives: [{ habitat: 'Makalu Barun National Park', match_pct: 89, status: 'SAFE' }] });
    assert.equal(out.ai_model_used, true);
    assert.match(out.alternative_rationale, /89%/);
    assert.doesNotMatch(JSON.stringify(out), /Groq|Gemini|NVIDIA|OpenRouter/);
  } finally {
    global.fetch = originalFetch;
    delete process.env.GROQ_API_KEY;
    a._clearCooldown();
  }
});
