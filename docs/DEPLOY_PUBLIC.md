# Wild Escape — Public Hosting Guide (Render)

Your website can run publicly with all keys working. Keys live only in the
hosting site's environment settings (server-side, hidden from visitors).
**GitHub Secrets are NOT hosting environment variables** — GitHub Secrets
only feed GitHub Actions workflows and cannot be downloaded or read by a
hosted website. You paste the same key values once into Render instead.

## Deploy in ~5 minutes

1. Go to **https://render.com** and sign in with **GitHub**
   (account `r0b0t1cc2393-tech`).
2. Click **New + → Blueprint**.
3. Select repo **`team-stallion-wild-escape`** (branch `main`).
   Render reads `render.yaml` in the repo root and proposes the
   `wild-escape` web service (Node, free plan).
4. Render asks for the secret environment values (`sync: false` in
   `render.yaml`). Paste each once:
   - `GROQ_API_KEY`
   - `GEMINI_API_KEY`
   - `NVIDIA_API_KEY`
   - `OPENROUTER_API_KEY`
   - `SUPABASE_ANON_KEY` — Supabase **Publishable** key
   - `SUPABASE_SERVICE_ROLE_KEY` — Supabase **Secret** key
   (`SUPABASE_URL` and `NODE_ENV=production` are already filled in.)
5. Click **Apply / Create** and wait for the first deploy
   (install + client build, a few minutes).
6. Open your public URL, e.g. `https://wild-escape.onrender.com`
   (Render shows the exact URL on the service page).

## Verify after deploy

- Open `https://YOUR-URL/api/health` — expect `"db":"supabase"`,
  `"auto_seed":"seeded"` or `"already-seeded"`, and counts
  (6 species / 13 habitats). First boot auto-seeds Supabase if empty.
- Open the site → **Assistant → Test API keys** — each provider should
  show **Working**. Then ask a text question and attach an image/video.
- Detector demo: Red Panda + Langtang, +3 °C / −30% rain / 40% forest
  loss → **CRITICAL 72**, top alternative **Makalu Barun 89% SAFE**.

## Good to know

- **Free tier sleep:** Render free services sleep after ~15 minutes idle;
  the next visit takes ~30–60 seconds to wake. Open the site a minute
  before judging/demo so it is awake.
- **Auto-deploy:** every push to GitHub `main` redeploys automatically
  (`autoDeploy: true`). Keys stay saved in Render across deploys.
- **Keys stay hidden:** AI + Supabase secret keys are read only by the
  Express server from environment variables. They are never sent to the
  browser, never in GitHub code, and never in the ZIP.
- **Photos:** the 17 `.webp` habitat/species photos are binary files.
  If they are missing from the GitHub repo (text-only push limit), the
  deployed site shows a premium Himalaya gradient placeholder instead of
  broken images. For real photos publicly, upload
  `client/public/assets/*.webp` once via GitHub web UI
  (Add file → Upload files) and Render redeploys with them.
  The local ZIP always contains the real photos.
- **Manual alternative (no Blueprint):** Render → New → Web Service →
  repo → Build: `npm ci --prefix server && npm ci --prefix client && npm run build --prefix client`,
  Start: `node server/src/index.js`, add the same env vars,
  health check path `/api/health`.
- Railway works the same way (New Project → Deploy from GitHub repo →
  add env vars → generate domain); Render is the prepared primary path
  because `render.yaml` is already in the repo.
