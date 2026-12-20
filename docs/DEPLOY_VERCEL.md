# Wild Escape — Publish on Vercel (public hosting)

Vercel hosts the React website as static files and runs the Express API
as a serverless function (`api/[...path].js` wraps the same
`server/src/index.js` used locally and on Render). `vercel.json` in the
repo root already contains the install/build commands, output folder
(`client/dist`), function settings (60 s max duration, 1024 MB memory,
bundled runtime data files) and the SPA fallback rewrite — you do not
type any build settings.

## Steps (one time)

1. Go to **vercel.com** → **Continue with GitHub** and authorize Vercel.
2. **Add New… → Project** → Import Git Repository →
   **`r0b0t1cc2393-tech/team-stallion-wild-escape`**.
3. Framework Preset: **Other** (Vercel reads `vercel.json`; if it
   auto-detects Vite, the `vercel.json` commands still win). Root
   Directory: `./` (repo root). Do not change Build/Output settings.
4. Expand **Environment Variables** and paste each key once (same
   values as `SETUP_KEYS.bat` on your laptop; never commit them to
   GitHub). Apply to Production (and Preview if you want):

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

   GitHub Actions secrets do **not** flow into Vercel — paste them here
   separately. Keys stay server-side in the function; visitors never
   see them.
5. **Deploy**. Every later push to GitHub `main` auto-deploys
   production; other branches get preview URLs.
6. Verify: open `https://<your-project>.vercel.app/api/health` — expect
   `"db":"supabase"` with counts after the first request auto-seeds.
   Then in the site Assistant press **Test API keys**.
7. Optional: Project → Settings → Domains to rename the project for a
   clean demo URL, e.g. `wild-escape.vercel.app` (if free).

## Honest limitations vs Render / local

- **Request payload limit ~4.5 MB** on Vercel Functions: text chat and
  small/resized images work; **video attachments will fail on Vercel**
  even though the app allows 50 MB locally. Use Render or the local
  ZIP/BAT run for the video demo.
- **Function timeout**: `maxDuration` is set to 60 s in `vercel.json`
  (Hobby plan cap); a slow AI provider chain may still time out before
  fallback finishes. Text answers are normally fine.
- **Cold starts**: first API call after idle takes a few seconds while
  the function + Supabase auto-seed check run; bundled real data serves
  meanwhile, nothing is faked.
- **Photos**: the 17 `.webp` photos are not in the GitHub repo
  (binary), so the Vercel site shows gradient placeholders until they
  are uploaded via GitHub web UI. Local ZIP demo has real photos.
- Rate limits are per warm function container, so they are approximate
  under serverless scaling.

## Troubleshooting

- `/api/health` shows `db:"not-configured"` → env vars missing in
  Vercel, or added after deploy: add vars, then **Deployments → ⋯ →
  Redeploy** (env changes need a new deployment).
- Build fails on `npm ci` → check build log; `package-lock.json` files
  (root, `server/`, `client/`) must be committed.
- Assistant 503 `NO_PROVIDER` → AI keys missing in Vercel env vars.
- `/api/*` returns the React page → `vercel.json` rewrites changed;
  the SPA rewrite must exclude `api/` (already configured).
- Map layer 404 → `includeFiles` in `vercel.json` bundles the GeoJSON;
  do not remove that list.
