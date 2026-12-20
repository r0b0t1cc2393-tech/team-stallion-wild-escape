# Wild Escape — Project in 10 Points

> **Current state (2026-12-20, supersedes older claims below):** Database is
> **Supabase** (Postgres) — create org/project at supabase.com, run
> `supabase/schema.sql` in the SQL Editor, copy Project URL + `anon` +
> `service_role` keys from Settings → API into `SETUP_KEYS.bat`
> (`service_role` is server-only, never in frontend/GitHub), then
> `npm run seed:supabase`. Verify `/api/health` (db: `supabase`) and
> `/api/health/providers`, or the Assistant **Test API keys** button.
> The Assistant is **API-only — no offline answers**: with no working key it
> returns an honest error (Detector still works locally). Multimodal:
> text Groq → Gemini → NVIDIA → OpenRouter; image Gemini → Groq → OpenRouter;
> video Gemini only. MongoDB and any offline-Assistant/FAQ text below is
> legacy history, not the current app. See README.md for full setup.

Team Stallion | Full-stack web app | AI for Climate Change

1. **Problem:** Climate change is making Nepal wildlife habitats unsafe — heat,
   less rain, forest loss, fire and flood. Rangers find out too late.
2. **Our solution:** Wild Escape detects if a habitat is SAFE, WARNING or
   CRITICAL, and finds the best alternative habitat in Nepal for that species.
3. **Users:** Forest rangers, conservation teams and communities near
   protected areas.
4. **Species & place:** Multi-species selector — Tiger, Rhino, Elephant,
   Red Panda, Snow Leopard, Gharial. Nepal habitats only.
5. **Frontend (what user sees):** HTML + CSS + JavaScript dashboard — species
   selector, Nepal map, AI auto-filled scenario, risk gauge, alternative habitat
   cards, ranger report. No build step, fast and demo-safe.
6. **Backend (server brain):** Python + FastAPI. APIs: /api/species,
   /api/habitats, /api/predict, /api/alternatives, /api/reports. It receives
   the scenario, calls the AI model and returns JSON. FastAPI also gives
   automatic API docs at /docs for judges.
7. **How AI works:** Training data = species x habitat x climate scenarios.
   Features: temperature rise, rainfall change, forest loss, fire, flood,
   encroachment, plus heat/rain/forest/water/elevation stress. A decision-tree
   classifier (scikit-learn) learns SAFE / WARNING / CRITICAL patterns and
   predicts a 0-100 risk score with reasons. The 2,280 training rows
   are model training scenarios generated from actual researched
   profile ranges, not observed ecological data, and Detector output
   is a climate scenario projection (projected, not an observed
   future), labelled honestly; production upgrade uses GBIF + WorldClim + Protected
   Planet raster data.
8. **Alternative Finder:** The same AI scores every other Nepal habitat for
   that species under the same climate scenario and ranks the best matches,
   marking known presence vs potential habitat.
9. **Database:** Supabase (Postgres). Tables: species, habitats, datasets,
   predictions, board pins, chat logs (`supabase/schema.sql`, seeded with
   `npm run seed:supabase` from the repo's real public data).
10. **Platforms & submission:** Frontend HTML/CSS/JS, backend Python FastAPI,
    AI Python scikit-learn, database SQLite, map Leaflet/OpenStreetMap with
    schematic map fallback, demo on laptop at localhost:5000 via
    RUN_WILD_ESCAPE.bat, code + data + README on GitHub
    (team-stallion-wild-escape) by 16:50. No login; Detector needs no key,
    Assistant is API-only and needs a working provider key.
