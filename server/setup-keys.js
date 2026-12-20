/* Masked API key setup -> server/.env (gitignored). Keys never printed.
   Raw-mode input: typed characters are never echoed, so nothing (not even
   a wrapped line) can appear on screen or in scrollback. */
const fs = require('fs');
const path = require('path');
const ENV = path.join(__dirname, '.env');
const FIELDS = [
  ['GROQ_API_KEY', 'Groq API key (console.groq.com/keys)'],
  ['GEMINI_API_KEY', 'Gemini API key (aistudio.google.com/apikey)'],
  ['NVIDIA_API_KEY', 'NVIDIA NIM API key (build.nvidia.com)'],
  ['OPENROUTER_API_KEY', 'OpenRouter API key (openrouter.ai/keys)'],
  ['MONGODB_URI', 'MongoDB URI (mongodb://localhost:27017/wild-escape or Atlas URI)']
];
function askHidden(label) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error('setup-keys needs an interactive terminal so keys stay hidden. Run it directly: node server/setup-keys.js'));
      return;
    }
    process.stdout.write(label + ' (hidden, Enter to skip): ');
    const stdin = process.stdin;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const cleanup = () => { stdin.setRawMode(false); stdin.pause(); stdin.removeListener('data', onData); };
    const onData = chunk => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') { cleanup(); process.stdout.write('\n'); resolve(value.trim()); return; }
        if (ch === '\u0003') { cleanup(); process.stdout.write('\nCancelled — nothing saved.\n'); process.exit(130); }
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
        else if (ch >= ' ') value += ch;
      }
    };
    stdin.on('data', onData);
  });
}
(async () => {
  const existing = {};
  if (fs.existsSync(ENV)) {
    fs.readFileSync(ENV, 'utf8').split('\n').forEach(line => {
      const m = line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
      if (m) existing[m[1]] = m[2].replace(/^"(.*)"$/, '$1');
    });
  }
  for (const [key, label] of FIELDS) {
    const v = await askHidden(label);
    if (v) existing[key] = v;
  }
  if (!existing.PORT) existing.PORT = '5000';
  const body = Object.entries(existing)
    .map(([k, v]) => `${k}="${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]/g, '')}"`)
    .join('\n') + '\n';
  fs.writeFileSync(ENV, body, { mode: 0o600 });
  try { fs.chmodSync(ENV, 0o600); } catch (e) { /* Windows: ACLs apply */ }
  console.log('Saved to server/.env:', FIELDS.filter(([k]) => existing[k]).map(([k]) => k).join(', ') || 'nothing');
  console.log('Never commit server/.env. Start: npm run build && npm start');
})().catch(err => { console.error('setup-keys failed:', err.message); process.exit(1); });
