# Wild Escape — Publish on Netlify (public hosting)

Netlify hosts the React website as static files and runs the Express API
as a Netlify Function (`netlify/functions/api.js` wraps the same
`server/src/index.js` used locally and on Render). `netlify.toml` in the
repo root already contains the build command, publish folder, function
settings and `/api/*` redirect — you do not type any build settings.

## Steps (one time)

1. Go to **app.netlify.com** and sign in with GitHub.
2. **Add new site → Import an existing project → GitHub**.
3. Select repo **`r0b0t1cc2393-tech/team-stallion-wild-escape`**, branch `main`.
   Netlify reads `netlify.toml` automatically (build command + publish
   `client/dist` + functions). Do not change them.
4. Before/after first deploy, open **Site configuration → Environment
   variables → Add a variable** and paste each key once (same values as
   `SETUP_KEYS.bat` on your laptop; never commit them to GitHub):

   | Variable | Value |
   |---|---|
   | `GROQ_API_KEY` | your Groq key |
   | `GEMINI_API_KEY` | your Gemini key |
   | `NVIDIA_API_KEY` | your NVIDIA NIM key |
   | `OPENROUTER_API_KEY` | your OpenRouter key |
   | `SUPABASE_URL` | `https://qimzttezwjptoxrjznjj.supabase.co` |
   | `SUPABASE_ANON_KEY` | Supabase Publishable key |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase Secret key (server-only) |
   | `NODE_ENV` | `production` |

   GitHub Actions secrets do **not** flow into Netlify — paste them here
   separately. Keys stay server-side in the function; visitors never see
   them.
5. **Deploy site**. Every later push to GitHub `main` auto-deploys.
6. Verify: open `https://<your-site>.netlify.app/api/health` — expect
   `"db":"supabase"` with counts after first request auto-seeds. Then in
   the site Assistant press **Test API keys**.
7. Optional: Site configuration → Change site name to e.g. `wild-escape`
   (if free) for a clean demo URL.

## Honest limitations vs Render

- **Function payload limit ~6 MB**: text chat and (resized) images work;
  large **video attachments will fail on Netlify** even though the app
  allows 50 MB locally. Use short/small clips, or use Render/local for
  the video demo.
- **Function timeout** (free plan ~10 s): slow AI providers may time out
  before fallback finishes; text answers are normally fine. Render has
  no such per-request cap but free instances sleep and cold-start slowly.
- **Cold starts**: first API call after idle takes a few seconds while
  the function + Supabase auto-seed check run; bundled real data serves
  meanwhile, nothing is faked.
- Rate limits are per warm function container, so they are approximate
  under serverless scaling.

## Troubleshooting

- `/api/health` shows `db:"not-configured"` → env vars missing in Netlify
  UI, or deploy happened before adding them: add vars, then
  **Deploys → Trigger deploy → Clear cache and deploy site**.
- Build fails on `npm ci` → check deploy log; `package-lock.json` files
  (root, `server/`, `client/`) must be committed.
- Assistant 503 `NO_PROVIDER` → AI keys missing in Netlify env vars.
- Map layer 404 → `included_files` in `netlify.toml` bundles the GeoJSON;
  do not remove that list.
