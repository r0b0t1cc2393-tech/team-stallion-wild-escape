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
  ['SUPABASE_ANON_KEY', 'Supabase anon/public key (Project Settings > API Keys)'],
  ['SUPABASE_SERVICE_ROLE_KEY', 'Supabase service_role key (Project Settings > API Keys; server-only, never share)']
];
function askHidden(label, index, total, hasExisting) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error('setup-keys needs an interactive terminal so keys stay hidden. Run it directly: node server/setup-keys.js'));
      return;
    }
    console.log('');
    console.log('--- Step ' + index + ' of ' + total + ': ' + label + ' ---');
    console.log(hasExisting ? 'Already saved. Paste new value to replace, or press Enter to KEEP existing.' : 'Paste key (right-click / Ctrl+V) then press Enter. Stars **** show, real key stays hidden. Enter alone = skip.');
    process.stdout.write('Paste here: ');
    const stdin = process.stdin;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const cleanup = () => { stdin.setRawMode(false); stdin.pause(); stdin.removeListener('data', onData); };
    const onData = chunk => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') { cleanup(); process.stdout.write('\n'); console.log(value.trim() ? 'Received OK (hidden).' : (hasExisting ? 'Kept existing value.' : 'Skipped.')); resolve(value.trim()); return; }
        if (ch === '\u0003') { cleanup(); process.stdout.write('\nCancelled — nothing saved.\n'); process.exit(130); }
        if (ch === '\u007f' || ch === '\b') { if (value) { value = value.slice(0, -1); process.stdout.write('\b \b'); } }
        else if (ch >= ' ') { value += ch; process.stdout.write('*'); }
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
  existing.SUPABASE_URL = existing.SUPABASE_URL || 'https://qimzttezwjptoxrjznjj.supabase.co';
  console.log('Wild Escape key setup: ' + FIELDS.length + ' pastes only. Paste + Enter each time. Enter alone skips/keeps.');
  console.log('Supabase URL is already filled in for you (no typing): ' + existing.SUPABASE_URL);
  console.log('Get the 2 Supabase keys from: supabase.com > Wild Escape project > Project Settings > API Keys');
  let step = 0;
  for (const [key, label] of FIELDS) {
    step += 1;
    const v = await askHidden(label, step, FIELDS.length, Boolean(existing[key]));
    if (v) existing[key] = v;
  }
  if (!existing.PORT) existing.PORT = '5000';
  const body = Object.entries(existing)
    .map(([k, v]) => `${k}="${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]/g, '')}"`)
    .join('\n') + '\n';
  fs.writeFileSync(ENV, body, { mode: 0o600 });
  try { fs.chmodSync(ENV, 0o600); } catch (e) { /* Windows: ACLs apply */ }
  console.log('Saved to server/.env:', FIELDS.filter(([k]) => existing[k]).map(([k]) => k).join(', ') || 'nothing');
  console.log('Never commit server/.env. Next step ONLY: double-click RUN_WILD_ESCAPE.bat (database auto-seeds itself).');
})().catch(err => { console.error('setup-keys failed:', err.message); process.exit(1); });
