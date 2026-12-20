# 🐼 Wild Escape — Critical Habitat Detector & Alternative Finder

### Understand the Risk. Discover the Refuge. Protect the Wild.

**Team Stallion** · Himalayan White House Pre-Hackathon · Theme: **AI for Climate Change** · Nepal 🇳🇵

> Climate change is shrinking and shifting wildlife habitat across Nepal — uphill in the Himalaya, under flood, fire and forest loss in the Terai. Rangers often learn a habitat has become critical **too late**, and don't know which alternative habitat to protect next.
>
> **Wild Escape answers both questions in seconds:** *How critical is this habitat becoming for this species — and where is the safest refuge?*

---


## ▶️ Run in 3 steps (nothing to write)

1. **Extract** the ZIP fully.
2. Double-click **`SETUP_KEYS.bat`** — paste keys once (stars `****` show): 4 AI keys + Supabase **anon** + **service_role** keys. Supabase URL is already filled in (`https://qimzttezwjptoxrjznjj.supabase.co`, project *Wild Escape*, Mumbai; schema already created).
3. Double-click **`RUN_WILD_ESCAPE.bat`** — opens http://localhost:5000. Database **auto-seeds itself** on first start (species/habitats/datasets/board pins). No SQL, no seed command, no typing URLs.

### 🔄 Get the latest code from GitHub: `UPDATE_AND_RUN.bat`

Double-click **`UPDATE_AND_RUN.bat`** any time to download the newest code from [GitHub](https://github.com/r0b0t1cc2393-tech/team-stallion-wild-escape) (git clone/pull if git is installed, otherwise a ZIP download via PowerShell — no git needed) into `%USERPROFILE%\Wild-Escape-Latest`, install/build, and run at http://localhost:5000. **Your keys are preserved:** the updater backs up and restores `server/.env`, so you paste keys once and every update keeps them.

> ⚠️ **GitHub Actions secrets cannot be downloaded** — they are write-only by design; no BAT file or local app can read them back, not even the repo owner. They only exist inside GitHub Actions workflow runs. That is why keys live in local `server/.env` via `SETUP_KEYS.bat` (once). First run of the updater on a new PC will ask you to run `SETUP_KEYS.bat` first. Internet is needed for the download + first install/build (a few minutes); later runs are faster. ⚠️ Binary species/habitat photos (`.webp`) are not in the GitHub repo yet, so a GitHub download may show missing photos — **for the full demo look, use `wild-escape-full-code.zip`**, which includes all photos and a prebuilt client.

> Why aren't the Supabase keys already in the code/ZIP/GitHub? The **service_role key bypasses all database security** — anyone with it has full read/write/delete access. In a public repo/ZIP it would be stolen and revoked within minutes. The public project URL is prefilled in code; the two keys live only in `server/.env` on your computer, pasted once. Same for AI keys.

## ⚡ The 30-Second Demo

| Step | Action | Result |
|---|---|---|
| 1 | Select **Red Panda** + **Langtang National Park** | Species & habitat profile loaded |
| 2 | Set scenario **+3 °C, −30% rainfall, 40% forest loss** | Climate stress simulated |
| 3 | Run the Detector | 🔴 **CRITICAL — risk 72/100**, with stress reasons |
| 4 | Open Alternative Finder | 🟢 **Makalu Barun — 86% match, SAFE**, ranked #1 of 4 refuges |
| 5 | Ask the Assistant (English / नेपाली / Roman Nepali) | Plain-language explanation, grounded in real data |
| 6 | Download the ranger report | Text / JSON / CSV handout |

---

## 🎯 Problem

Nepal spans 60 m Terai grasslands to 8,848 m Himalayan peaks in ~200 km. That vertical world is warming fast:

- 🌡️ Nepal's temperature anomaly rose from **−0.02 °C (2001)** to **+0.87 °C (2024)** (Our World in Data)
- 🏔️ Mountain points are warming **+0.22 °C/decade at Sagarmatha**, +0.20 °C/decade at Kanchenjunga (NASA POWER)
- 🌲 Nepal lost **52,133 hectares of tree cover (2001–2024)** — 23,320 ha agriculture-driven, 4,845 ha wildfire-driven (Global Forest Watch)
- 🔥 Hotter years correlate with more wildfire forest loss (**r = 0.49**, computed from the datasets in this repo)
- 📈 National forest share is recovering (40.10% → 43.71%, FAO) — so **national averages hide local habitat collapse**. That is exactly why a habitat-level detector is needed.

Six flagship species are caught in this squeeze: **Bengal Tiger, Greater One-horned Rhino, Asian Elephant, Red Panda, Snow Leopard, Gharial** — across **13 curated Nepal habitats** from Chitwan to Kanchenjunga.

## 💡 Solution — Two AIs, One Mission

### 1. Detector AI (local model, no API key, always works)
The detector is our own deterministic ecological model running in the app — it is **not** the chat Assistant (see below, which is API-only).
An explainable ecological stress model. For any species × habitat × climate scenario it computes seven stress components — heat, rainfall, forest, water, elevation, threats (fire/flood/encroachment), scenario intensity — weighted by species sensitivity:

```
risk = 0.24·heat + 0.14·rain + 0.20·forest + 0.10·water
     + 0.10·elevation + 0.10·threats + 0.12·scenarioIntensity

SAFE < 45   ·   WARNING 45–69   ·   CRITICAL ≥ 70
```

Hard ecological limits (temperature far beyond species tolerance, elevation mismatch) and an *ecological squeeze* rule (forest far below species minimum under a strong scenario) can push a habitat to CRITICAL even when average stress looks moderate — because in nature, one broken limit is enough.

A companion decision-tree model (`model/train_model.py`, 2,280 scenario rows, **91.89% prototype test accuracy**) validates the detector logic locally.

### 2. Assistant AI (bilingual, grounded, multi-provider, multimodal — API-only)
Ask anything about the project, species, habitats or the current result — in **English, Roman Nepali or Devanagari**:

> *"Why is Langtang critical for red panda?"* · *"red panda kina critical cha?"* · *"नेपालमा कति जङ्गल हरायो?"*

- **Grounded, not guessing:** retrieval over a knowledge base built from this repo's real datasets (49 sourced fact chunks), with strict rules — cite sources, distinguish observed vs prototype vs simulated, say "unknown" instead of inventing.
- **API-only — there is no offline Assistant.** Answers come only from a real provider API. If no provider key is configured (or every configured provider fails), the Assistant returns an honest error telling you to run `SETUP_KEYS.bat` / check your keys — it never invents a canned/offline answer. The Detector, map, charts, alternatives and reports still work without keys; only the Assistant needs them.
- **Text routing:** Groq → Gemini → NVIDIA NIM → OpenRouter, with automatic fallback on auth/rate-limit/timeout errors (see Troubleshooting).
- **Multimodal — text, image and video:** attach a photo or a short video clip and ask about it (e.g. *"What habitat signs are in this photo?"*).
  - **Video → Gemini only** (the other providers here don't accept video). A Gemini key is required for video questions.
  - **Image → Gemini → Groq (vision model) → OpenRouter (vision model)**, first configured/working provider wins.
  - **Limits:** up to 4 attachments per message; image JPG/PNG/WebP/GIF up to 10 MB each; video MP4/WebM/MOV up to 50 MB each (short clips recommended); text files .txt/.md/.csv/.json up to 1 MB each. Oversized/unsupported files are rejected with a clear error, not silently dropped.
  - Media is sent to the provider for that one answer; it is not stored in Supabase.
- **Test your keys:** the Assistant page has a **Test API keys** button (backed by `GET /api/health/providers`) that reports each provider as configured / working / auth-error / rate-limited — names and status only, never key values.
- **Evaluation:** 31/31 judge-style questions passed in the legacy evaluation harness, including 8 Nepali/Roman-Nepali questions (`backend/eval_assistant.py`).
- Honest positioning: this is retrieval-grounded assistance, **not** LLM fine-tuning — the right engineering choice for a one-day hackathon.

### 3. Alternative Finder
Rescores **every other Nepal habitat** for the same species under the same scenario, bonuses for known habitats and correct elevation, and ranks the safest refuges with match %, status, comparison table and map view. *Match % is a prototype suitability ranking — not a probability of survival, and the UI says so.*

## 🗺️ Real Nepal Map — Not a Remake

The map is Nepal's **actual geography**: geoBoundaries country outline, 7 provinces and **75 district boundaries**, plus **1,142 real GBIF occurrence points** for the six species, rendered with Leaflet + OpenStreetMap. Habitat markers sit in their true positions — Kanchenjunga far east, Langtang north-central, Chitwan south-central Terai, Bardia south-west. Occurrence points are labelled honestly as records, not real-time animal locations or population size.

## 📊 Real Data, Traceable Sources

Every statistic and chart is **computed from downloaded public datasets in this repo** — never hardcoded demo numbers. Sources are credited next to the data they power.

| Dataset | Source | What it powers |
|---|---|---|
| Tree cover loss 2001–2024 (total / agriculture / wildfire) | Global Forest Watch via Our World in Data (CC BY 4.0) | Forest-loss chart, headline stats |
| Forest area share 1990–2025 | FAO via Our World in Data | National recovery context |
| Species occurrences (tiger 316, rhino 803, elephant 195, red panda 35, snow leopard 12, gharial 428 = 1,789 records; 1,142 mapped sample) | GBIF occurrence API, Nepal | Map points, species evidence |
| Temperature anomaly & CO₂ | Our World in Data | Warming chart (zero-baseline) |
| Monthly temperature/rainfall 1981–2025, 7 habitat points | NASA POWER | Climate trends per habitat |
| Daily climate 1990–2024 | Open-Meteo / ERA5 | Supporting climate series |
| Country / province / district boundaries | geoBoundaries gbOpen (CC BY 4.0) | Real Nepal map |
| Species status & Nepal censuses | IUCN Red List, DNPWC, WWF/NTNC (accessed 2026-12-20) | Species detail: tiger 429 (2026), rhino 752 (2021), snow leopard 397 (2025), red panda 317–552 estimate, gharial river count 366 |
| Protected-area profiles (13 habitats) | DNPWC, UNESCO, NTNC | Habitat detail: category, area, established, elevation, districts, key species, management |
| Detector tolerances & threat scores | Team Stallion prototype inputs, labelled as such | Detector model only — separate from researched facts |

Full provenance, licences, coverage and limitations: [`data/external/README_DATASETS.md`](data/external/README_DATASETS.md). Researched species/habitat facts with per-value citations: [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md) + [`data/research_profiles.json`](data/research_profiles.json).
Pending (shown as unavailable, never invented): WDPA protected-area polygons, ICIMOD land cover, WorldClim surfaces, district-level GFW loss (needs a free GFW API key).

**Scientific honesty rules built into the product:** observed ≠ derived ≠ simulated ≠ prototype estimate, each labelled in the UI; tree cover loss ≠ deforestation; correlation ≠ causation; GBIF records ≠ population; demo scenario (CRITICAL 72 / Makalu 86%) is a labelled demonstration of the prototype model, not a validated ecological forecast; Wild Escape is decision support, not an official alert system.

## 🚀 Run It — Supabase + Express + React + Node

Wild Escape's main app is **Supabase** (Postgres database) · **Express** API · **React** (Vite) premium UI · **Node.js**. Supabase stores the seeded species/habitat/dataset records plus predictions, board pins and chat logs; the Express server reads/writes it with the service-role key (server-side only). If Supabase is not configured yet, the server still runs on the same real data files in this repo and `/api/health` honestly reports the database status — it never fakes a Supabase connection.

### Windows (easiest) — the BAT files

1. Extract the ZIP fully (don't run inside the ZIP).
2. Double-click **`SETUP_KEYS.bat`** — masked prompts (you see `****`, paste with right-click/Ctrl+V, Enter to skip) for 6 pastes only: 4 AI keys + Supabase anon + service_role keys. The Supabase URL is prefilled. Everything saves only to gitignored `server/.env` on that computer.
3. Double-click **`RUN_WILD_ESCAPE.bat`** — installs/builds if needed, starts the server and opens http://localhost:5000. Keep that window open; Ctrl+C stops it.
4. Check status: http://localhost:5000/api/health (database) and http://localhost:5000/api/health/providers (AI keys), or use the Assistant page's **Test API keys** button.

> **No offline AI:** the Assistant needs at least one working AI API key (Gemini for video). Without keys it shows an honest error — the Detector, map, charts, alternatives and reports still work.

### Supabase — already set up, automatic

Project **Wild Escape** (`https://qimzttezwjptoxrjznjj.supabase.co`, Mumbai ap-south-1) already exists and `supabase/schema.sql` has already been run (6 tables: species, habitats, datasets, board_pins, predictions, chat_messages). The URL is prefilled in backend code (`SUPABASE_URL` env can override for another project). On every server start, if any seed table is empty and the service-role key is pasted, the backend **auto-seeds** the researched real data (6 species, 13 habitats, 11 datasets, 25 board pins) and logs `[Supabase] Auto-seeded...`. `npm run seed:supabase` remains only as a manual backup.

Your only Supabase task: in **supabase.com → Wild Escape → Project Settings → API Keys**, copy the **anon** and **service_role** keys into `SETUP_KEYS.bat` once.
- ⚠️ The **`service_role` key bypasses row-level security — server-only secret.** It must never be hardcoded, committed to GitHub, put in the ZIP/frontend, or sent in chat: anyone holding it controls the whole database, and leaked keys get revoked. That is why it is pasted once into gitignored `server/.env` instead of being "already in the backend". The URL and anon key are the public parts.

### Manual (any OS)

```bash
# 1. Install (root + server + client)
npm install && npm install --prefix server && npm install --prefix client

# 2. Keys — masked prompts, writes gitignored server/.env
#    (4 AI keys + Supabase anon/service_role; URL prefilled):
npm run setup-keys

# 3. Build React + start Express (auto-seeds Supabase if empty):
npm run build
npm start
#    http://localhost:5000

# …or dev mode with hot reload (Express :5000 + Vite :5173):
npm run dev
```

**Legacy note:** MongoDB/Mongoose was the previous database layer and the Python stdlib backend (`backend/`, port 8000) + exact Google Stitch screens (`frontend/stitch/`) are kept as reference/backup only. **Supabase is the database now**; `client/` + `server/` is the main app.

### Environment variables (`server/.env`, via SETUP_KEYS.bat)

| Variable | Required for | Where to get it |
|---|---|---|
| `GROQ_API_KEY` | Assistant text + image | console.groq.com |
| `GEMINI_API_KEY` | Assistant text + image + **video** | aistudio.google.com |
| `NVIDIA_API_KEY` | Assistant text | build.nvidia.com |
| `OPENROUTER_API_KEY` | Assistant text + image | openrouter.ai |
| `SUPABASE_URL` | Database (optional override) | Prefilled: `https://qimzttezwjptoxrjznjj.supabase.co` — nothing to type |
| `SUPABASE_ANON_KEY` | Database (public/anon) | Supabase → Settings → API → `anon` key |
| `SUPABASE_SERVICE_ROLE_KEY` | Database writes (**server-only secret**) | Supabase → Settings → API → `service_role` key |
| `GROQ_MODEL` / `GEMINI_MODEL` / `NVIDIA_MODEL` / `OPENROUTER_MODEL` | Optional model overrides | Defaults (Dec 2026): Groq `openai/gpt-oss-120b` (vision preview `qwen/qwen3.8-27b`), Gemini `gemini-3.6-flash`, NVIDIA `meta/llama-3.1-8b-instruct`, OpenRouter `openrouter/free` router. Older defaults were shut down (Groq Llama 2026-08-16, Gemini 2.0 Flash 2026-06-01) — delete any old `*_MODEL=` lines from `server/.env` |
| `PORT` | Optional | Defaults to 5000 |

At least one AI key is required for the Assistant (Gemini if you want video). Supabase values are required for database persistence; without them the app runs on the repo's real data files and says so in `/api/health`.

### AI provider troubleshooting

Press **Test API keys** in the Assistant (or `curl http://localhost:5000/api/health/providers`). Each provider now reports `error_category`, `http_status` and a sanitized `error_message`: `auth` = wrong/revoked key, `model-not-found` = model retired or old `*_MODEL=` override in `server/.env` (delete it and restart), `rate-limit` = free quota used up (wait, or another provider answers), `timeout`/`network` = connection/cold start (NVIDIA ping allows 60s). Image routing is Gemini → OpenRouter → Groq (Groq vision is a preview model); video is Gemini only.

### Verify it yourself

```bash
curl http://localhost:5000/api/health          # db status — expect db: "supabase" once set up
curl http://localhost:5000/api/health/providers # AI providers: configured/working/error_category/http_status/error_message (never keys)
curl -X POST http://localhost:5000/api/predict -H "Content-Type: application/json" -d '{
  "species": "Red Panda", "habitat": "Langtang National Park",
  "temp_rise": 3, "rain_change": -30, "forest_loss": 40,
  "fire": 10, "flood": 0, "encroachment": 10}'
# → CRITICAL 72, top alternative Makalu Barun 86% SAFE
python3 -m unittest discover -s backend/tests   # legacy Python backend: 12/12
```

## 🔌 API

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/health` | GET | Status + database (`supabase` when connected; honest fallback otherwise) |
| `/api/health/providers` | GET | Per-provider AI key status: configured / working / auth-error / rate-limited (names + status only, never keys) — powers the Assistant **Test API keys** button |
| `/api/stats` | GET | Headline stats computed from real datasets, with sources |
| `/api/species` · `/api/habitats` | GET | 6 species / 13 habitat profiles |
| `/api/datasets` | GET | Dataset metadata: publisher, period, units, limitations |
| `/api/charts/forest-loss` · `/temperature` · `/climate` | GET | Chart series from real files |
| `/api/map/country` · `/provinces` · `/districts` · `/occurrences?species=` | GET | Real Nepal GeoJSON + GBIF points |
| `/api/predict` | POST | Risk score, status, stress breakdown, reasons, ranger actions, alternatives |
| `/api/compare` | POST | Current habitat vs alternative, with differences |
| `/api/report` | POST | Ranger report — `text` / `json` / `csv` |
| `/api/chat` | POST | Bilingual grounded assistant (API-only, no offline answers) — text, or text + one image/video attachment; returns answer + provider, or an honest error if no key works |

Example:

```bash
curl -X POST http://localhost:5000/api/predict -H "Content-Type: application/json" -d '{
  "species": "Red Panda", "habitat": "Langtang National Park",
  "temp_rise": 3, "rain_change": -30, "forest_loss": 40,
  "fire": 10, "flood": 0, "encroachment": 10}'
# → {"status": "CRITICAL", "risk_score": 72, "alternatives":
#    [{"habitat": "Makalu Barun National Park", "match_pct": 86, "status": "SAFE"}, ...]}
```

Assistant — text question:

```bash
curl -X POST http://localhost:5000/api/chat -H "Content-Type: application/json" -d '{
  "question": "Why is Langtang critical for red panda?"}'
# → {"answer": "...", "provider": "groq", ...}
# No working key → honest error (no offline answer), e.g. telling you to run SETUP_KEYS.bat
```

Assistant — image question (one attachment, base64; video uses `"type": "video"` and routes to Gemini only):

```bash
IMG=$(base64 -w0 habitat.jpg)
curl -X POST http://localhost:5000/api/chat -H "Content-Type: application/json" -d "{
  \"question\": \"What habitat signs are visible in this photo?\",
  \"attachments\": [{\"name\": \"photo.jpg\", \"mime\": \"image/jpeg\", \"dataBase64\": \"$IMG\"}]}"
# → {"answer": "...", "provider": "gemini", ...}
```

## 🔐 Security by Design

- API keys live **only** in backend `server/.env` on the demo laptop (gitignored, masked setup script). Never in frontend code, never in GitHub, never in chat, never returned by any API — health endpoints show provider names/status only.
- The Supabase **`service_role` key is a server-only secret** (it bypasses row-level security): only in `server/.env`, never in the browser, GitHub, chat or screenshots. Only the `anon` key is public.
- Secret-pattern scan runs in the test suite over frontend + repo.
- Input validation with PRD slider ranges, 64 KB body cap, chat rate limiting, path-traversal/dotfile blocking, security headers, provider timeouts + cooldown on 429/5xx with automatic fallback, no key leakage in errors or logs.

## 🎨 Frontend — Premium React UI

The main frontend is a **premium Himalayan-editorial React app** (`client/`, Vite + React, custom CSS design system — no Tailwind CDN dependency, inline SVG icons, DM Serif Display / Inter / Caveat): warm ivory canvas, deep navy + Aegean + forest palette, left-rail navigation, asymmetrical editorial hero with Langtang photography, numbered sections, source labels (Observed / Derived / Prototype / Simulated) on every stat and chart, animated risk ring, custom scenario sliders, command palette (Ctrl-K), dark theme, mobile bottom navigation, toasts and print handout.

Pages: **Home** (evidence stats, Quick Detector, featured habitats, species strip, real forest-loss + temperature charts), **Detector** (01 Species / 02 Habitat / 03 Scenario, risk ring, current-vs-future climate, 7 stress bars, ranger actions), **Alternatives** (ranked refuges + comparison table), **Map** (Leaflet real Nepal — geoBoundaries 75 districts/7 provinces + 1,142 GBIF points + risk markers — plus keyless Google Maps toggle), **Species/Habitats** explorers + detail profiles, **Discovery Board** (25 pins, save persisted), **Assistant** (bilingual EN / Roman Nepali / Devanagari, text + image + video, API-only — Groq → Gemini → NVIDIA → OpenRouter for text, Gemini for video, **Test API keys** button), **Methodology & Datasets**, **Report** (Text/JSON/CSV + print). Selection, scenario, theme and saved pins persist across pages (pins/predictions/chat logs in Supabase when connected). There is **no offline Assistant fallback** — without a working API key the Assistant shows an honest error; the local Detector model still runs.

The exact Google Stitch export screens remain in `frontend/stitch/` as design reference/backup, and the legacy Python backend in `backend/`.

## 🏗️ Architecture

```
PUBLIC DATA (GFW · GBIF · NASA POWER · FAO · geoBoundaries · ERA5)
        │  downloaded + documented in data/external/
        ▼
SUPABASE (Postgres)          schema: supabase/schema.sql (SQL Editor)
  species · habitats · datasets · predictions · board_pins · chat_messages
        ▲  service_role key — server-side only, never in browser
        │
SERVER  (Node + Express, server/)
  detector ───────── ecological stress model + alternatives + compare (local, no key)
  assistant ──────── retrieval-grounded bilingual assistant, API-only (no offline answers)
  providers ──────── text: Groq → Gemini → NVIDIA → OpenRouter
                     image: Gemini → Groq → OpenRouter · video: Gemini only
  health ─────────── /api/health (db: supabase) · /api/health/providers (key status)
        │  JSON API (keys never leave the server)
        ▼
CLIENT (React + Vite, client/)
  Leaflet real Nepal map · evidence charts · detector workspace
  discovery board · multimodal assistant chat · methodology · reports
```

```
wild-escape/
├── client/             # React premium UI (Vite)
├── server/             # Express API, detector, assistant, providers, setup-keys
├── supabase/
│   └── schema.sql      # already run for Wild Escape project (backup reference)
├── RUN_WILD_ESCAPE.bat # Windows: install/build/start + open localhost:5000
├── SETUP_KEYS.bat      # Windows: masked AI + Supabase key setup → server/.env
├── backend/            # legacy Python backend (reference/backup)
├── frontend/           # legacy Stitch screens (design reference/backup)
├── model/              # decision-tree training + metrics (91.89% prototype)
├── data/
│   ├── species_profiles.csv · nepal_habitats.csv · habitat_scenarios.csv
│   └── external/       # real downloaded datasets + README_DATASETS.md
├── docs/               # PRD, working mechanism, backend & AI, research plan
└── README.md           # you are here
```

## 🔧 Troubleshooting — "I applied the keys but it's not working"

1. **Check what the server sees:** open http://localhost:5000/api/health/providers (or Assistant → **Test API keys**). It tells you per provider whether a key is configured and whether a test call worked — without showing key values.
2. **`not configured`** — the key never reached `server/.env`. Re-run `SETUP_KEYS.bat`, paste carefully (right-click/Ctrl+V; stars `****` are normal), then **restart** with `RUN_WILD_ESCAPE.bat` (keys are read at startup). Make sure you extracted the ZIP and are running the BAT in the extracted folder, not inside the ZIP.
3. **`auth error` (401/403)** — key is wrong, revoked, copied with extra spaces, or pasted into the wrong provider's prompt. Regenerate/copy it again from that provider's console and re-run `SETUP_KEYS.bat`.
4. **`rate-limited` (429)** — free-tier quota hit. Wait a few minutes, or add another provider's key — the router falls back automatically. Video always needs Gemini, so a Gemini 429 blocks video until it resets.
5. **Assistant error but Detector works** — expected with no working key: the Assistant is API-only with no offline answers. Add/fix a key (steps above).
6. **`/api/health` database is not `supabase`** — re-run `SETUP_KEYS.bat` and check anon/service_role were pasted from **Project Settings → API Keys** of the Wild Escape project (not swapped), then restart with `RUN_WILD_ESCAPE.bat`; auto-seed runs on startup. Schema/SQL is already done — nothing to run manually.
7. Still stuck: screenshot the BAT window / health page (never screenshot your keys) and check `wild-escape-run.log` / `wild-escape-setup.log` next to the BAT files.

## 🧭 Who It's For

Rangers and park teams deciding where to patrol and protect next · conservationists and researchers testing climate scenarios · policymakers seeing habitat-level risk that national averages hide · students learning Nepal's biodiversity through real data · judges who want explainable AI, not a black box.

## 🛣️ Roadmap

1. **Now (hackathon):** detector + alternatives + real map/charts + bilingual multimodal assistant (API keys required) + Supabase persistence + reports.
2. **Next:** WDPA protected-area polygons, ICIMOD land-cover layers, district-level forest loss, WorldClim/CMIP6 future projections.
3. **Production:** field-verified habitat profiles with park authorities, seasonal updates, Nepali-first ranger mobile mode, corridor connectivity analysis between refuges.

## 📚 Documentation

- [`docs/FRONTEND_PRD.md`](docs/FRONTEND_PRD.md) — full product requirements, design system, real-data mandate
- [`docs/WORKING_MECHANISM.md`](docs/WORKING_MECHANISM.md) — end-to-end frontend/backend/AI mechanism
- [`docs/BACKEND_AND_AI.md`](docs/BACKEND_AND_AI.md) — backend architecture, key setup, assistant grounding & eval
- [`docs/RESEARCH_AND_IMPLEMENTATION_PLAN.md`](docs/RESEARCH_AND_IMPLEMENTATION_PLAN.md) — research and build plan
- [`data/external/README_DATASETS.md`](data/external/README_DATASETS.md) — dataset provenance and licences

## 🤖 AI Tools & Credits

Built during the hackathon build window with **Muse (Meta AI)** for research, planning and code assistance, as allowed by the hackathon rules. Assistant LLM providers (user-supplied API keys required — no offline Assistant): Groq, Google Gemini, NVIDIA NIM, OpenRouter. Database: Supabase (Postgres). Data: Global Forest Watch, Our World in Data, GBIF, NASA POWER, FAO, geoBoundaries, Open-Meteo/ERA5. UI: Leaflet, OpenStreetMap contributors, Chart.js, Lucide.

## ⚠️ Disclaimer

Wild Escape is a hackathon prototype for conservation decision support. Curated species/habitat profiles are prototype model inputs, not official real-time measurements. Predictions are model-based suitability and stress assessments under user-configured scenarios — not confirmed migration or survival forecasts, and not an official government alert system. Field verification by qualified conservation authorities is essential before real-world action.

---

**Team Stallion** 🐎 — *Understand the Risk. Discover the Refuge. Protect the Wild.* 🇳🇵
