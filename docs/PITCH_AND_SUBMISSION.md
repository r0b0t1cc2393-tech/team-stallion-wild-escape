# Wild Escape — Pitch, Demo & Submission Pack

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


Team Stallion | AI for Climate Change
Repo: https://github.com/r0b0t1cc2393-tech/team-stallion-wild-escape

## Drive submission Doc (copy exactly, fill members)

Team name: Stallion
Project: Wild Escape: Critical Habitat Detector & Alternative Finder
GitHub: https://github.com/r0b0t1cc2393-tech/team-stallion-wild-escape
Members / roles: [ADD NAMES BEFORE 16:50]

## Timeline today (2026-12-20, Nepal time)

- 13:00–13:30 lunch
- 13:30–16:30 keep building; push to GitHub every 45 minutes
- 16:30 stop new features, test/fix only
- 16:50 GitHub + Drive Doc submitted
- Tomorrow (top 7): 3 min pitch + 3 min demo + 1 min Q&A

## 3-minute pitch script

0:00 Problem — "Nepal goes from 60 m Terai to 8,849 m Himalaya. Warming pushes
suitable habitat uphill, while fire, flood and forest loss squeeze it from
below. Rangers often learn a habitat is critical too late — and don't know
which alternative to protect next."

0:45 Evidence — "Nepal lost 52,133 hectares of tree cover from 2001 to 2024
(Global Forest Watch via Our World in Data). Agriculture drove 23,320 ha,
wildfire 4,845 ha. Nepal's temperature anomaly reached +0.87°C in 2024, and
hotter years correlate with more wildfire loss, r = 0.49. National forest
share can rise while a specific habitat is being destroyed — that is why
detection must be habitat-level, not country-level."

1:30 Solution — "Wild Escape: pick one of 6 species and its Nepal habitat,
Detector AI auto-fills the climate scenario and scores heat, rain,
forest, water, elevation and threats against that species' sensitivity.
It returns SAFE, WARNING or CRITICAL with reasons. Then the Alternative
Finder rescores every other Nepal habitat under the same AI auto-filled scenario and ranks
where that species could survive next."

2:20 AI + data — "Two AI parts: a transparent, explainable detector that
Detector AI model through external API (grounded score + AI analysis), and a multimodal assistant chat (text/image/
video) with multi-provider API fallback, grounded in our data and stored
records in Supabase. Data: GBIF occurrences (1,142 mapped points),
geoBoundaries 75 districts, NASA POWER climate, FAO forest area."

2:50 Close — "Wild Escape turns 'the habitat is dying' into an early warning
plus a ranked escape plan. Protect the next home before the current one
becomes critical."

## 3-minute demo script

1. Open app, show Nepal map + species selector (20s).
2. Select Red Panda → Langtang National Park (10s).
3. Click Analyze with Detector AI — it auto-fills +3°C, −30% rain, 40% forest loss, fire +10%, flood +0%, encroachment +10% and shows each data type/source (20s).
4. Result: CRITICAL 72/100. Read top reasons: forest loss, scenario
   intensity, threats (40s).
5. Alternative Finder: Makalu Barun 89% match, SAFE. Say why: cooler,
   wetter, more forest, correct elevation (40s).
6. Switch to Bengal Tiger + Chitwan and Analyze — AI refills the scenario for that pair. Proves it is not
   always red (20s).
7. Show evidence charts: tree-cover loss + warming anomaly (20s).
8. Ask assistant chat one question; download ranger report (10s).

Backup if internet fails: detector, alternatives and report still work;
the Assistant is API-only and will show an honest error (no offline answers).
Map tiles may not load — use the fallback map.
Start before demo: `RUN_WILD_ESCAPE.bat` → http://localhost:5000
(keys first via `SETUP_KEYS.bat`; verify /api/health + /api/health/providers)

## 1-minute judge Q&A — honest answers

- "Is this real data?" — Forest, climate, occurrence and map data are real
  public datasets, credited in `data/external/README_DATASETS.md`. Species
  and habitat profiles are curated from researched sources for the
  one-day prototype. Detector output is a climate scenario projection
  based on those actual inputs — projected, never an observed future.
- "Is it an official alert?" — No. It is decision support / early-warning
  prototype. Production needs WDPA boundaries, WorldClim/ICIMOD rasters,
  district forest-loss layers and ranger validation.
- "Why not just a map?" — A map shows where animals were. We predict when a
  habitat turns critical under a scenario, and rank where to protect next.
- "Does the AI need internet?" — Detector: no, it is a local model.
  Assistant chat: yes — API-only (Groq/Gemini/NVIDIA/OpenRouter; video via
  Gemini), no offline answers; without a working key it errors honestly.
- "Correlation or causation?" — We claim correlation for warming vs
  wildfire loss (r = 0.49), not causation. Agriculture is the main driver
  of total loss (r = 0.13 for warming vs total loss).

## Pre-push checklist (verified 2026-12-20 ~12:38)

- [x] No `.env` in repo; `.gitignore` blocks `.env`, caches, `*.db`
- [x] Secret-pattern scan: only false positives ("risk-d…" in CSS/JS)
- [x] Python compiles: `backend/app.py`, `model/train_model.py`
- [x] All frontend JS passes `node --check`
- [x] Provider order in README/UI now matches backend:
      Text Groq → Gemini → NVIDIA NIM → OpenRouter; image Gemini → Groq →
      OpenRouter; video Gemini only; no offline fallback
- [ ] Push everything (93 files, ~23 MB) — largest file
      `data/external/maps/nepal_provinces.geojson` 6.0 MB, under GitHub limits
- [ ] Add team member names/roles to README + Drive Doc
- [ ] Test on demo laptop: clone, create local `.env`, run backend,
      click Analyze with Detector AI, check assistant answers
- [ ] Slides on laptop + this script printed/open
- [ ] Rotate the Groq key that was pasted in chat, after the hackathon
