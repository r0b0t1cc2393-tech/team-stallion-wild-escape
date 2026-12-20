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
  assert.deepEqual(a.providerOrder([{ kind: 'image' }]), ['Gemini', 'Groq', 'OpenRouter']);
  assert.deepEqual(a.providerOrder([{ kind: 'image' }, { kind: 'video' }]), ['Gemini']);
});

test('ask with no keys throws NO_PROVIDER, never a canned answer', async () => {
  await assert.rejects(() => a.ask('Why is Langtang critical?', '', []),
    e => e.code === 'NO_PROVIDER' && e.status === 503 && Array.isArray(e.providers) && e.providers.length === 0);
  await assert.rejects(() => a.ask('', '', [], [vid]),
    e => e.code === 'NO_PROVIDER' && /Gemini/.test(e.message));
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
