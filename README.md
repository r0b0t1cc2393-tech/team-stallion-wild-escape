# 🐼 Wild Escape — Critical Habitat Detector & Alternative Finder

### Understand the Risk. Discover the Refuge. Protect the Wild.

**Team Stallion** · Hackathon · Theme: **AI for Climate Change** · Nepal 🇳🇵

## 🌐 Live Website — Open Here (No Download Needed)

### 👉 https://wild-escape-team-stallion.vercel.app

**Everyone can open the live web app directly in the browser — no need to download all files.** Download/ZIP/BAT instructions below are only for running locally or reviewing the full code.

[![Node](https://img.shields.io/badge/Node.js-20-green)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-Vite-61dafb)](https://vite.dev)
[![Supabase](https://img.shields.io/badge/Database-Supabase-3ecf8e)](https://supabase.com)
[![License](https://img.shields.io/badge/License-Prototype%20%2F%20Educational-lightgrey)](#license)

> Climate change is shrinking and shifting wildlife habitat across Nepal — uphill in the Himalaya, under flood, fire and forest loss in the Terai. Rangers often learn a habitat has become critical **too late**, and do not know which alternative habitat to protect next.
>
> **Wild Escape answers both questions in seconds:** *How critical is this habitat becoming for this species — and where is the safest refuge?*

| Link | Status |
|---|---|
| 💻 GitHub repository | https://github.com/r0b0t1cc2393-tech/team-stallion-wild-escape |
| 🌐 **Live website** | **https://wild-escape-team-stallion.vercel.app** — open directly, no download needed |
| 🗄️ Supabase project | Wild Escape, Mumbai `ap-south-1` — `https://qimzttezwjptoxrjznjj.supabase.co` (URL is public; keys are never in this repo) |
| 📦 Full code ZIP | `wild-escape-full-code.zip` — includes photos + prebuilt client + BAT files (see [Quick Start](#quick-start-windows--3-steps)) |

---

## Table of Contents

- [Problem](#problem)
- [Solution](#solution)
- [Demo Scenario](#demo-scenario-30-seconds)
- [Features by Page](#features-by-page)
- [How the Detector Works](#how-the-detector-works)
- [Alternative Finder](#alternative-finder)
- [Species — Researched Data](#species--researched-data)
- [Habitats — Researched Data](#habitats--researched-data)
- [Datasets, Sources & Honesty Limits](#datasets-sources--honesty-limits)
- [Tech Stack](#tech-stack)
- [External APIs Used](#external-apis-used)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Quick Start (Windows — 3 Steps)](#quick-start-windows--3-steps)
- [Update from GitHub](#update-from-github--update_and_runbat)
- [Manual Local Run (Any OS)](#manual-local-run-any-os)
- [Environment Variables](#environment-variables)
- [Supabase Setup](#supabase-setup-automatic)
- [AI Assistant — Providers & Multimodal](#ai-assistant--providers--multimodal)
- [Public Hosting — Vercel / Render / Netlify](#public-hosting--vercel--render--netlify)
- [GitHub Secrets — What They Can and Cannot Do](#github-secrets--what-they-can-and-cannot-do)
- [API Reference](#api-reference)
- [Testing & QA](#testing--qa)
- [Demo / Pitch Flow (3 Minutes)](#demo--pitch-flow-3-minutes)
- [Security & Privacy](#security--privacy)
- [Troubleshooting](#troubleshooting)
- [Limitations & Future Work](#limitations--future-work)
- [Team & Hackathon Context](#team--hackathon-context)
- [Credits & Sources](#credits--sources)
- [License](#license)

---

## Problem

Nepal spans ~60 m Terai grasslands to 8,848 m Himalayan peaks in about 200 km. That vertical world is warming fast:

- 🌡️ Temperature anomaly rose from **−0.02 °C (2001)** to **+0.87 °C (2024)** — Our World in Data.
- 🏔️ Mountain points warm **+0.22 °C/decade at Sagarmatha**, +0.20 °C/decade at Kanchenjunga — NASA POWER.
- 🌲 **52,133 ha of tree-cover loss (2001–2024)**; 23,320 ha agriculture-driven, 4,845 ha wildfire-driven; peak 2009 = 5,028 ha; 2024 = 2,579 ha — Global Forest Watch.
- 🔥 Hotter years correlate with more wildfire loss (**r = 0.49**, computed in this repo). Correlation is not causation — the UI says so.
- 📈 National forest share recovered 40.10% → 43.71% (FAO), so **national averages hide local habitat collapse**. A habitat-level detector is needed.

Six flagship species are caught in this squeeze — **Bengal Tiger, Greater One-horned Rhino, Asian Elephant, Red Panda, Snow Leopard, Gharial** — across **13 Nepal habitats** from Chitwan to Kanchenjunga.

**Who it is for:** rangers and park teams deciding where to patrol/protect next · conservationists reviewing AI auto-filled climate scenarios · policymakers who need habitat-level risk · students learning Nepal biodiversity from real data · judges who want explainable AI, not a black box.

## Solution

Three working parts, one mission:

1. **Detector AI model through external API** — species × habitat only → Detector AI automatically fills the six future pressures from actual data → grounded ecological score from actual data (SAFE / WARNING / CRITICAL, 0–100 risk, 7-part stress breakdown, alternatives), then an external AI model via API validates/explains the auto-filled scenario and that exact result: verdict summary, key drivers, alternative-refuge rationale, ranger actions, uncertainty. The AI must not invent numbers; if every AI API fails, the score still shows with an honest AI-unavailable message.
2. **Alternative Finder** — rescores every other habitat for the same species under the same AI auto-filled scenario and ranks safer refuges with match %, status, comparison and map.
3. **Assistant AI (API-only, bilingual, multimodal)** — English / Roman Nepali / Devanagari answers grounded in this repo's real data, with text + image + video attachments, routed across Groq → Gemini → NVIDIA NIM → OpenRouter. There is **no offline/canned assistant**: without a working API key it shows an honest error.

Plus: a **real Nepal map** (geoBoundaries 7 provinces + 75 districts + 1,142 GBIF occurrence points), evidence charts computed from downloaded datasets, species/habitat explorers, a discovery board, methodology pages, and ranger reports (text / JSON / CSV / print).

## Demo Scenario (30 Seconds)

| Step | Action | Result |
|---|---|---|
| 1 | Select **Red Panda** + **Langtang National Park** | Researched species & habitat profiles load |
| 2 | Click **Analyze with Detector AI** — no sliders to manage | AI auto-fills **+3 °C, −30% rainfall, 40% forest loss, fire +10%, flood +0%, encroachment +10%**; each row shows **Projection** type with Observed/Derived source basis |
| 3 | Run Detector | 🔴 **CRITICAL — 72/100** with stress reasons |
| 4 | Open Alternative Finder | 🟢 **Makalu Barun — 89% match, SAFE**, ranked #1 |
| 5 | Ask Assistant (EN / नेपाली / Roman Nepali), attach photo/video | Grounded explanation from real API |
| 6 | Download ranger report | Text / JSON / CSV / print handout |

This exact result is verified by automated tests and `POST /api/predict` (see [API Reference](#api-reference)).

## Features by Page

| Page | What it does |
|---|---|
| **Home** | Evidence stats with source labels, Quick Detector, featured habitats, species strip, real forest-loss + temperature charts |
| **Detector** | 01 Species → 02 Habitat → 03 AI auto-filled scenario table (Pressure | AI-filled value | Data type | Source/basis; no manual sliders/presets); animated risk ring, current-vs-projected-future climate, 7 stress bars, reasons, ranger actions |
| **Alternatives** | Ranked refuges with match % + status, current-vs-alternative comparison table, map view |
| **Map** | Leaflet real Nepal: country/province/district boundaries, 1,142 GBIF points, habitat risk markers; keyless Google Maps toggle for roads/terrain context (Data Map remains authoritative for risk/GBIF/districts) |
| **Species** | Explorer + detail for 6 species: IUCN status, Nepal/global population, distribution, elevation, diet, size, lifespan, threats, conservation, climate sensitivity, source links |
| **Habitats** | Explorer + detail for 13 habitats: category, area, established year, elevation range, districts, key species, threats, management, climate note |
| **Discovery Board** | 25 curated pins; saving persists (Supabase when connected) |
| **Assistant** | Bilingual chat, attach/drag-drop/paste image, video, text files; honest error if assistant unavailable; provider details hidden for security |
| **Methodology & Datasets** | Formula, datasets, sources, observed/derived/projection labelling, limitations |
| **Report** | Ranger report download (text/JSON/CSV) + print handout |

UI: premium Himalayan-editorial design (warm ivory, deep navy, Aegean, forest, gold), DM Serif Display / Inter / Caveat, custom CSS (no Tailwind CDN), inline SVG icons, left-rail navigation, Ctrl-K command palette, dark theme, mobile bottom navigation, toasts. No prediction, top refuge or Assistant prediction context is shown by default — results appear only after the user explicitly runs Detector AI; changing species/habitat clears the old result across pages.

> 📷 **Photos note:** the 17 species/habitat `.webp` photos are included in `wild-escape-full-code.zip`. They could not be pushed to GitHub through the text-only push tool, so a GitHub/Vercel/Render/Netlify deploy may show gradient placeholders until the photos are uploaded once to Supabase Storage bucket `wild-escape-photos` (run `supabase/storage.sql`, upload the 17 `img-*.webp` files) or via GitHub web UI into `client/public/assets/`. The client tries Supabase Storage public URLs first, then local `/assets/`, then a gradient placeholder. The local ZIP demo always shows real photos.

## How the Detector Works

Explainable weighted ecological stress model. Seven components — heat, rainfall, forest, water, elevation, threats (fire/flood/encroachment), scenario intensity — weighted by species sensitivity:

```text
risk = 0.24·heat + 0.14·rain + 0.20·forest + 0.10·water
     + 0.10·elevation + 0.10·threats + 0.12·scenarioIntensity

SAFE < 45   ·   WARNING 45–69   ·   CRITICAL ≥ 70
```

- **Hard ecological limits** (temperature far beyond tolerance, elevation mismatch) and an **ecological squeeze rule** (forest far below species minimum under a strong scenario) can force CRITICAL even when average stress looks moderate — in nature, one broken limit is enough.
- Output includes the score, status, per-component stress, plain-language reasons, current-vs-projected-future comparison and ranger actions.
- A companion decision-tree model (`model/train_model.py`, **91.89% prototype test accuracy**) validates detector logic locally. Its 2,280 training rows are model training scenarios generated from actual researched species/habitat profile ranges — not observed ecological data. It is a prototype validation, not a field-validated ecological forecast.
- Detector tolerances/threat scores are **Team Stallion prototype inputs**, labelled separately from researched facts in the UI and docs.

## Alternative Finder

For the same species and scenario, every other habitat is rescored, with bonuses for known species habitat and correct elevation. Results show match %, SAFE/WARNING/CRITICAL status, a comparison table against the current habitat, and map positions.

> Match % is a **prototype suitability ranking — not a probability of survival**. The UI states this. Under the locked demo, alternatives after Makalu Barun (89% SAFE) score far lower (approx. Sagarmatha 41, Kanchenjunga 39, Annapurna 37) — honest output of the model, not a polished mock.

## Species — Researched Data

Researched 2026-12-20 from IUCN Red List, Nepal DNPWC, WWF/NTNC and GBIF. Full per-value citations: [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md) and [`data/research_profiles.json`](data/research_profiles.json).

| Species | IUCN | Nepal population | Global population | GBIF Nepal records |
|---|---|---|---|---|
| Bengal Tiger | Endangered (2021) | **429** estimated (2026 survey; 355 in 2022) | 2,608–3,905 mature | 316 |
| Greater One-horned Rhino | Vulnerable (2018) | **752** (2021 count; Chitwan 694) | ~4,075 total (2025) | 803 |
| Asian Elephant | Endangered (2019) | ~200 resident + 130–150 migrants/yr | ~48,000–52,000 | 195 |
| Red Panda | Endangered (2015) | **317–552 estimate, no census** | <10,000 mature, no reliable count | 35 |
| Snow Leopard | Vulnerable (2026) | **397** (CI 331–476, 2025) | 5,352–7,006 mature | 12 |
| Gharial | Critically Endangered (2017) | 366 counted Rapti + Narayani, Dec 2025 (not a national total) | 300–900 mature | 428 |

Total GBIF records: **1,789**, of which **1,142** are mapped (tiger/rhino/gharial capped at 300 mapped each). GBIF records are occurrence evidence — **not** population size and **not** live animal locations.

Unavailable values are labelled unavailable, never invented: exact red panda count, gharial national total, elephant mature-individual count.

## Habitats — Researched Data

All 13 habitats carry researched category, established year, official area, elevation range, districts, key species, threats and management (DNPWC ×9, NTNC for Annapurna/Manaslu, community council for Kanchenjunga):

| Habitat | Region | Area | Established |
|---|---|---|---|
| Chitwan National Park | Central Terai | 952.63 km² | 1973 |
| Bardia National Park | Western Terai | 968 km² | 1988 |
| Parsa National Park | Central Terai | 627.39 km² | 2017 (reserve 1984) |
| Banke National Park | Western Terai | 550 km² | 2010 |
| Shuklaphanta National Park | Far-western Terai | 305 km² | 2017 (reserve 1976) |
| Koshi Tappu Wildlife Reserve | Eastern Terai | 175 km² | 1976 |
| Langtang National Park | Central Himalaya | 1,710 km² | 1976 |
| Sagarmatha National Park | Eastern Himalaya | 1,148 km² | 1976 |
| Makalu Barun National Park | Eastern Himalaya | 1,500 km² | 1992 |
| Kanchenjunga Conservation Area | Eastern Himalaya | 2,035 km² | 1997 |
| Annapurna Conservation Area | Western Himalaya | 7,629 km² | 1992 |
| Manaslu Conservation Area | Central Himalaya | 1,663 km² | 1998 |
| Shey Phoksundo National Park | Trans-Himalaya | 2,712 km² *(843 km² split to Chhayanath NP in 2025; was 3,555 km²)* | 1984 |

No park-wide climate normals exist for these areas; station proxies are labelled as proxies and mountain normals are marked unavailable rather than invented.

## Datasets, Sources & Honesty Limits

Every headline statistic and chart is **computed from downloaded public datasets in this repo**, with source/period/unit shown near the visual.

| Dataset | Source | Powers |
|---|---|---|
| Tree-cover loss 2001–2024 (total/agriculture/wildfire) | Global Forest Watch via Our World in Data (CC BY 4.0) | Forest-loss chart, headline stats |
| Forest area share 1990–2025 | FAO via Our World in Data | National recovery context |
| Temperature anomaly, CO₂ (16.1 Mt, 2025) | Our World in Data | Warming chart |
| Species occurrences (1,789 records, 1,142 mapped) | GBIF, Nepal | Map points, species evidence |
| Monthly temperature/rainfall 1981–2025, 7 habitat points | NASA POWER | Habitat climate trends |
| Daily climate 1990–2024 | Open-Meteo / ERA5 | Supporting climate series |
| Country / 7 provinces / 75 districts | geoBoundaries gbOpen (CC BY 4.0) | Real Nepal map |
| Species status & Nepal censuses | IUCN, DNPWC, WWF/NTNC | Species details |
| Protected-area profiles | DNPWC, UNESCO, NTNC | Habitat details |
| Detector tolerances & threat scores | Team Stallion prototype inputs, labelled | Detector only |

Provenance/licences: [`data/external/README_DATASETS.md`](data/external/README_DATASETS.md). Pending and shown as unavailable: WDPA polygons, ICIMOD land cover, WorldClim/CMIP6 surfaces, district-level GFW loss (needs a GFW API key).

**Honesty rules in the product:** observed ≠ derived ≠ projection, each labelled · tree-cover loss ≠ deforestation automatically · correlation ≠ causation · GBIF records ≠ population · match % ≠ survival probability · scenario output = climate scenario projection based on actual researched inputs (projected, never an observed future), not a validated forecast · decision support, **not** an official alert system.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite (`client/`), custom CSS design system, Leaflet + OpenStreetMap, Chart.js, inline SVG icons |
| Backend | Node.js + Express (`server/`), detector model, grounded assistant, provider routing |
| Database | **Supabase (Postgres)** — species, habitats, datasets, board pins, predictions, chat metadata; auto-seed on startup |
| AI providers | Groq `openai/gpt-oss-120b` (vision preview `qwen/qwen3.8-27b`) · Gemini `gemini-3.6-flash` · NVIDIA NIM `nvidia/nemotron-3.5-lightning-30b-a3b` (text-only) · OpenRouter `openrouter/free` router |
| Maps/data | geoBoundaries GeoJSON, GBIF, NASA POWER, Global Forest Watch, FAO, Our World in Data |
| Hosting configs | Vercel (`vercel.json` + `api/[...path].js`), Render (`render.yaml`), Netlify (`netlify.toml` + `netlify/functions/api.js`) |
| Legacy/backup | Python stdlib backend (`backend/`, 12/12 tests), Google Stitch screens (`frontend/stitch/`), MongoDB models (superseded by Supabase) |

> Model defaults were updated Dec 2026 after provider shutdowns (Groq Llama 3.3 retired 2026-08-16, Gemini 2.0 Flash shut down 2026-06-01, OpenRouter Llama 3.3 free retired Nov 2026). Delete any old `*_MODEL=` lines from `server/.env`.

## External APIs Used

**Yes — external APIs were used in this project.** The web UI does not display provider/model details for security, but the backend uses these external services (keys stay server-side only, never in the browser/GitHub/ZIP):

| External API / service | Used for | When it is called |
|---|---|---|
| AI assistant APIs (multiple providers with automatic fallback) | Bilingual text answers, image understanding, video understanding, grounded in Wild Escape data | When a user asks the Assistant; text/image/video routed to a working provider automatically |
| Detector AI model API (same external AI routing) | AI validates/explains the auto-filled scenario + grounded detector result: summary, drivers, refuge rationale, ranger actions, uncertainty — no invented numbers | `POST /api/predict` with `auto_scenario:true` (cached 10 min per scenario) |
| GBIF API | Nepal species occurrence record counts (daily update) | Daily GitHub Action + manual `npm run update:daily` |
| Open-Meteo API | Current temperature/weather across 13 habitats (daily update) | Daily GitHub Action |
| NASA POWER API | Climate data / Nepal grid temperature + rainfall | Daily update + bundled climate datasets |
| Supabase API (Postgres + Storage) | Database tables (species, habitats, datasets, pins, predictions, chat metadata) + real photo storage | Every API request / photo load |
| OpenStreetMap tiles + Google Maps embed | Real Nepal map basemap / roads-terrain context | Map page |
| Global Forest Watch / FAO / Our World in Data datasets | Tree-cover loss, forest share, temperature anomaly, CO₂ evidence charts | Downloaded, documented in `data/` with sources |
| geoBoundaries | Nepal country/province/district GeoJSON boundaries | Map page (bundled files) |
| Wikimedia Commons | Real searched species/place photographs with credits in `docs/IMAGE_CREDITS.md` | Photos bundled + stored in Supabase Storage |

No external API key is exposed in the frontend. AI/data keys live only in backend environment variables on the host (or local `server/.env`).

## Architecture

```text
PUBLIC DATA (GFW · GBIF · NASA POWER · FAO · geoBoundaries · ERA5 · IUCN/DNPWC)
        │  downloaded + documented in data/ and docs/DATA_SOURCES.md
        ▼
SUPABASE (Postgres, Mumbai)     supabase/schema.sql — already run
  species · habitats · datasets · board_pins · predictions · chat_messages
        ▲  service-role key — server-side only, never in browser/GitHub/ZIP
        │
SERVER (Node + Express, server/)
  detector    grounded ecological score + alternatives + external AI API analysis
  assistant   retrieval-grounded bilingual assistant, API-only (no offline answers)
  providers   text: Groq → Gemini → NVIDIA → OpenRouter
              image: Gemini → OpenRouter → Groq · video: Gemini only
  health      /api/health (db status + counts) · /api/health/providers (key status)
        │  JSON API — keys never leave the server
        ▼
CLIENT (React + Vite, client/)
  Leaflet real Nepal map · evidence charts · detector workspace
  discovery board · multimodal assistant · methodology · reports
```

If Supabase is not configured, the server runs on the same real data files in this repo and `/api/health` honestly reports `db: "not-configured"` / `"unreachable"` with bundled-fallback labelling. It never fakes a connection.

## Project Structure

```text
wild-escape/
├── client/                  # React premium UI (Vite)
│   ├── src/                 # App.jsx, premium.css, detector.js, offline-data.json
│   └── public/assets/       # species/habitat photos (.webp, in ZIP)
├── server/                  # Express API
│   ├── src/                 # index, detector, assistant, supabase, seed-data, data
│   ├── setup-keys.js        # masked key setup → server/.env
│   ├── seed-supabase.js     # manual seed backup (auto-seed is default)
│   └── tests/               # node --test suite
├── api/[...path].js         # Vercel serverless function wrapping Express
├── netlify/functions/api.js # Netlify function wrapping Express
├── supabase/schema.sql      # 6 tables + RLS (already run for Wild Escape)
├── data/                    # species/habitat CSVs, research_profiles.json, external datasets
├── docs/                    # PRD, mechanism, deploy guides, data sources, pitch
├── model/                   # decision-tree training + metrics
├── backend/                 # legacy Python backend (reference)
├── frontend/                # legacy Stitch screens (design reference)
├── RUN_WILD_ESCAPE.bat      # Windows: install/build/start + open localhost:5000
├── SETUP_KEYS.bat           # Windows: masked key setup (once)
├── UPDATE_AND_RUN.bat       # Windows: download latest GitHub code + run, keys preserved
├── vercel.json · render.yaml · netlify.toml
└── README.md
```

## Quick Start (Windows — 3 Steps)

1. **Extract** `wild-escape-full-code.zip` fully. Never run BAT files inside the ZIP.
2. Double-click **`SETUP_KEYS.bat`** — paste 6 keys once (right-click/Ctrl+V, stars `****` show, Enter skips): 4 AI keys + Supabase anon (Publishable) + service_role (Secret). Supabase URL is prefilled. Keys save only to gitignored `server/.env` on that computer.
3. Double-click **`RUN_WILD_ESCAPE.bat`** — installs/builds if needed, auto-seeds Supabase, opens http://localhost:5000. Keep the black window open; Ctrl+C stops.

Verify: http://localhost:5000/api/health → expect `db: "supabase"` with counts. Assistant answers from external AI APIs (provider details hidden in UI for security).

> Why aren't keys already in the code/ZIP/GitHub? The Supabase service-role key bypasses all database security, and AI keys carry your quota. In a public repo/ZIP they would be stolen/revoked within minutes. Paste-once into local `.env` is the safe design — see [Security](#security--privacy).

## Update from GitHub — `UPDATE_AND_RUN.bat`

Double-click **`UPDATE_AND_RUN.bat`** to download the newest code from GitHub (git clone/pull if git exists, otherwise PowerShell ZIP — no git needed) into `%USERPROFILE%\Wild-Escape-Latest`, install/build and run. Your `server/.env` is backed up and restored, so keys survive every update. First run on a new PC still needs `SETUP_KEYS.bat` once. Internet is required for download + first install/build. Note the photos caveat above: GitHub downloads may show placeholder images; the ZIP has real photos.

## Manual Local Run (Any OS)

```bash
# Install root + server + client
npm install && npm install --prefix server && npm install --prefix client

# Masked key setup → gitignored server/.env (URL prefilled)
npm run setup-keys

# Build React + start Express on http://localhost:5000
npm run build
npm start

# …or dev mode with hot reload (Express :5000 + Vite :5173)
npm run dev

# Tests
npm test                                        # server suite
python3 -m unittest discover -s backend/tests   # legacy Python: 12/12
```

## Environment Variables

Names only — **never commit real values**. Locally they live in `server/.env`; on hosting they live in the host's Environment settings.

| Variable | Needed for | Where to get it |
|---|---|---|
| `GROQ_API_KEY` | Assistant text + image | https://console.groq.com/keys |
| `GEMINI_API_KEY` | Assistant text + image + **video** | https://aistudio.google.com/apikey |
| `NVIDIA_API_KEY` | Assistant text (text-only model) | https://build.nvidia.com |
| `OPENROUTER_API_KEY` | Assistant text + image | https://openrouter.ai/keys |
| `SUPABASE_URL` | Database | Prefilled `https://qimzttezwjptoxrjznjj.supabase.co` (override only for another project) |
| `SUPABASE_ANON_KEY` | Database public/anon (= Publishable key) | Supabase → Project Settings → API Keys |
| `SUPABASE_SERVICE_ROLE_KEY` | Database writes, **server-only secret** (= Secret key) | Supabase → Project Settings → API Keys |
| `GROQ_MODEL` / `GEMINI_MODEL` / `NVIDIA_MODEL` / `OPENROUTER_MODEL` | Optional model overrides | Defaults in [Tech Stack](#tech-stack) |
| `PORT` | Optional | Default 5000; hosts assign their own |
| `NODE_ENV` | Hosting | `production` on Vercel/Render/Netlify |

At least one AI key is required for the Assistant (Gemini for video). Detector, map, charts, alternatives and reports work without AI keys.

## Supabase Setup (Automatic)

Already done for this project: organisation **Team Stallion** (Free), project **Wild Escape**, Mumbai `ap-south-1`, status Healthy, and `supabase/schema.sql` already run — 6 tables (`species`, `habitats`, `datasets`, `board_pins`, `predictions`, `chat_messages`) with row-level security: public read for reference tables, service-role-only writes for predictions/chat.

On every server start, if a seed table is empty and the service-role key is configured, the backend **auto-seeds** researched data (6 species, 13 habitats, 11 datasets, 25 board pins) and logs `[Supabase] Auto-seeded…`. No SQL or seed command for the user. `npm run seed:supabase` exists only as a manual backup, e.g. after researched data updates.

For a fresh Supabase project: create project → SQL Editor → run `supabase/schema.sql` → copy URL/anon/service-role into setup/host env → start server (auto-seed).

## AI Assistant — Providers & Multimodal

- **Grounded:** retrieval over 49 sourced fact chunks from this repo's datasets + current prediction context; cite sources, label observed/derived/projection, say "unknown" instead of inventing. Retrieval-grounded assistance, not LLM fine-tuning.
- **Languages:** answers in the user's language — English, Roman Nepali, Devanagari.
- **Routing:** text Groq → Gemini → NVIDIA NIM → OpenRouter · image Gemini → OpenRouter → Groq vision · **video Gemini only** · text files extracted into the prompt.
- **Attachments:** paperclip / drag-drop / paste; max 4 per message; image ≤10 MB (auto-resized over 2 MB), video ≤50 MB locally (short clips recommended), text `.txt/.md/.csv/.json` ≤1 MB. Media is sent to the provider for that answer only; chat metadata (not raw media) may be saved to Supabase.
- **Failure behaviour:** no key / all providers fail → `503` with a clear error and UI guidance. Never a fabricated offline answer.
- **Key verification:** Assistant **Test API keys** button / `GET /api/health/providers` reports per provider: configured, working, `error_category` (`auth` / `model-not-found` / `rate-limit` / `timeout` / `network` / `provider`), HTTP status and sanitized message — never key values.

**Hosting limits for attachments:** local/Render full backend accepts the limits above. Vercel Functions (~4.5 MB payload) and Netlify Functions (~6 MB, ~10 s free timeout) suit text + small/resized images; **large video will fail there** — use local or Render for video demo.

## Public Hosting — Vercel / Render / Netlify

All three configs are in the repo. In every case: connect/import this GitHub repo, paste the [environment variables](#environment-variables) once in the host dashboard, deploy, then verify `/api/health` + **Test API keys**. GitHub Secrets do **not** flow into any host.

| Host | How it runs | Strengths | Limits |
|---|---|---|---|
| **Render** ⭐ best for full demo | Full Express server (`render.yaml` Blueprint, free plan) | Video upload works, no per-request cap, auto-deploy on push | Free tier sleeps — wake link ~1 min before demo |
| **Vercel** | Static client + serverless API (`vercel.json`, `api/[...path].js`) | Fast GitHub deploy, preview links | ~4.5 MB payload, 60 s function cap; video fails |
| **Netlify** | Static client + function (`netlify.toml`, `netlify/functions/api.js`) | Simple import, env UI | ~6 MB payload, ~10 s free timeout; video fails |

Step-by-step guides: [`docs/DEPLOY_VERCEL.md`](docs/DEPLOY_VERCEL.md) · [`docs/DEPLOY_PUBLIC.md`](docs/DEPLOY_PUBLIC.md) (Render) · [`docs/DEPLOY_NETLIFY.md`](docs/DEPLOY_NETLIFY.md).

Current Vercel project: `wild-escape-team-stallion` → https://wild-escape-team-stallion.vercel.app *(deployment being fixed/verified as of 2026-12-20 — check before sharing; local ZIP run is the guaranteed demo)*.

## GitHub Secrets — What They Can and Cannot Do

Repository **Settings → Secrets and variables → Actions** holds encrypted secrets for GitHub Actions workflows only. They are **write-only**: after saving, nobody — not even the owner, no BAT file, no local app — can read or download them back. They do not host the website and do not reach Vercel/Render/Netlify/localhost.

Correct key locations:

| Place | Keys live in |
|---|---|
| Local laptop | `server/.env` via `SETUP_KEYS.bat` (once) |
| Vercel / Render / Netlify | Host dashboard Environment Variables (once) |
| GitHub Actions workflows | Repository Secrets |
| Code / ZIP / frontend / chat | **Never** |

## API Reference

Base URL locally: `http://localhost:5000`. All responses JSON unless noted. Keys are never returned.

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/photos` | GET | Supabase Storage photo URLs (17) + local fallback paths |
| `/api/health` | GET | Status, `db` (`supabase` / `not-configured` / `unreachable`), `auto_seed`, counts, Supabase URL |
| `/api/health/providers` | GET | Per-provider configured/working/error status (rate-limited) |
| `/api/stats` | GET | Headline stats computed from real datasets, with sources |
| `/api/species` · `/api/species/:name` | GET | 6 species profiles incl. researched data |
| `/api/habitats` · `/api/habitats/:name` | GET | 13 habitat profiles incl. researched data |
| `/api/datasets` | GET | Dataset metadata: publisher, period, units, limitations |
| `/api/charts/forest-loss` · `/api/charts/temperature` · `/api/charts/climate` | GET | Chart series from real files |
| `/api/map/:layer` | GET | Real Nepal GeoJSON layers + GBIF occurrences |
| `/api/board` | GET / POST | Discovery board pins (validated writes via service role) |
| `/api/predict` | POST | Detector AI: send species + habitat + `auto_scenario:true`; returns AI-filled scenario rows (Projection type, Observed/Derived basis), grounded score + `ai_analysis` from external AI API (`include_ai_analysis:false` skips AI explanation) |
| `/api/predictions` | GET / POST | Recent saved predictions / save prediction |
| `/api/compare` | POST | Current baseline vs AI auto-filled scenario comparison; `include_ai_analysis:true` adds Detector AI analysis |
| `/api/report` | POST | Ranger report text/JSON/CSV incl. AI model analysis when available |
| `/api/chat` | POST | Bilingual multimodal assistant (API-only); honest `503` if no provider works |
| `/api/chat/history` | GET | Recent chat metadata only (no raw media) |

```bash
curl http://localhost:5000/api/health
curl http://localhost:5000/api/health/providers

curl -X POST http://localhost:5000/api/predict -H "Content-Type: application/json" -d '{
  "species": "Red Panda", "habitat": "Langtang National Park",
  "auto_scenario": true}'
# → AI auto-fills +3°C/-30%/40%/+10%/0%/+10% with Projection rows + basis; CRITICAL 72, top alternative Makalu Barun SAFE

curl -X POST http://localhost:5000/api/chat -H "Content-Type: application/json" -d '{
  "question": "Why is Langtang critical for red panda?"}'
# → grounded answer + provider, or honest 503 if no key works
```

Image chat uses `attachments: [{ "name": "photo.jpg", "mime": "image/jpeg", "dataBase64": "…" }]`; video attachments route to Gemini only.

## Testing & QA

- Server unit tests: `npm test` — **16/16 pass** (attachment limits/MIME, provider routing, no-provider error, Gemini/OpenAI payload shapes, error categories, model defaults, mocked Supabase auto-seed/API helpers).
- Legacy Python backend: **12/12 pass**.
- API QA sprint: **114 pass / 0 fail**; interaction QA **176/177** (only external map tiles blocked by sandbox proxy; offline-basemap notice added); 36 screenshots reviewed.
- Assistant evaluation: **31/31** judge-style questions incl. 8 Nepali/Roman-Nepali (legacy harness).
- Detector validation: decision tree **91.89%** prototype test accuracy on 2,280 model training scenarios generated from actual researched profile ranges (not observed ecological data).
- Fresh-extract ZIP verification: install OK, home 200, health honest, demo predict exact CRITICAL 72 / Makalu 89, secret scan clean, no `.env` in ZIP.
- Not live-verified in the build VM (no real keys there): real provider answers incl. video, and Supabase seed/query against the live project — verify on the demo laptop/host with `/api/health`, **Test API keys**, and one text/image/video chat.

## Demo / Pitch Flow (3 Minutes)

1. **Problem (30 s):** warming + forest loss numbers; national average hides local collapse.
2. **Detector (60 s):** Red Panda + Langtang, +3 °C / −30% rain / 40% forest loss → CRITICAL 72, stress bars + reasons.
3. **Refuge (45 s):** Alternative Finder → Makalu Barun 89% SAFE, comparison + real Nepal map with GBIF points.
4. **Assistant (30 s):** ask in Nepali/Roman Nepali, attach a habitat photo; show grounded answer (provider details hidden for security).
5. **Action (15 s):** ranger report download; honesty line — real data, labelled prototype, decision support not official alert.

Submission context: build window 2026-12-20 11:00–17:00 NPT, feature freeze 16:30, GitHub + Drive submission by 16:50, top teams pitch next day (3 min pitch + 3 min demo + 1 min Q&A). AI tools and public data allowed when named — see Credits.

## Security & Privacy

- Keys only in backend `server/.env` or host environment settings. Never frontend, GitHub, ZIP, chat, screenshots, logs, or API responses.
- Supabase service-role/Secret key bypasses row-level security — server-only. Anon/Publishable key is the public part, protected by RLS policies.
- `.env` is gitignored; secret-pattern scans run before pushes and in QA.
- Input validation with scenario ranges, body size caps (chat attachments excepted), rate limiting, security headers, path-traversal/dotfile blocking, provider timeouts + fallback, sanitized provider errors.
- Uploaded media goes to the chosen AI provider for that answer; it is not stored in Supabase. Chat/prediction metadata may be stored for history.
- Rotate any key that was ever pasted into chat or shared publicly.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Assistant unavailable / `NO_PROVIDER` | Run `SETUP_KEYS.bat`, paste at least one AI key (Gemini for video), restart BAT |
| Provider `auth` error | Wrong/revoked/swapped key — recopy from provider console, re-run setup, restart |
| Provider `model-not-found` | Old `*_MODEL=` line in `server/.env` — delete it, restart |
| Provider `rate-limit` | Free quota hit — wait or rely on fallback provider; video needs Gemini quota |
| `/api/health` db not `supabase` | Check anon/service-role pasted correctly (not swapped), restart; auto-seed runs on startup |
| BAT window closes / nothing happens | Extract ZIP first; run BAT in extracted folder; read pause message + `wild-escape-run.log` / `wild-escape-setup.log` |
| Port 5000 busy | Close previous server window or set `PORT` |
| Photos missing on hosted/GitHub version | Run `supabase/storage.sql` + upload 17 photos to bucket `wild-escape-photos`, or upload via GitHub web UI, or demo from ZIP |
| Vercel/Netlify video fails | Payload limit — use local/Render for video, small image/text on serverless |
| Render first load slow | Free-tier sleep — open link ~1 min before demo |

Never screenshot or share key values when asking for help — health/provider JSON and BAT log text are safe to share.

## Limitations & Future Work

**Limitations:** prototype detector inputs are not field-validated · match % is suitability ranking, not survival probability · no park-wide climate normals · WDPA/ICIMOD/WorldClim/district-GFW data pending · serverless hosting limits video · GitHub deploy lacks photos until manual upload · live provider/Supabase verification must happen on the demo machine/host with real keys.

**Future:** WDPA protected-area polygons · ICIMOD land cover · district forest loss · WorldClim/CMIP6 projections · field-verified profiles with park authorities · seasonal updates · corridor connectivity between refuges · Nepali-first ranger mobile mode.

## Team & Hackathon Context

**Team Stallion** — Theme **AI for Climate Change**, project **Wild Escape: Critical Habitat Detector & Alternative Finder for Nepal**. Built during the hackathon build window on 2026-12-20 with AI assistance and public data, as allowed by the rules and credited below.

## Credits & Sources

- **AI assistance:** Muse (Meta AI) for research, planning and code assistance during the hackathon.
- **AI providers (user keys required):** Groq, Google Gemini, NVIDIA NIM, OpenRouter.
- **Database/hosting:** Supabase, Vercel, Render, Netlify configurations included.
- **Data:** Global Forest Watch, Our World in Data, GBIF, NASA POWER, FAO, geoBoundaries, Open-Meteo/ERA5, IUCN Red List, Nepal DNPWC, WWF/NTNC, UNESCO.
- **Libraries/maps:** React, Vite, Express, Leaflet, OpenStreetMap contributors, Chart.js.
- **Photos:** real photographs from Wikimedia Commons (freely licensed, mostly CC BY-SA) — no AI-generated images. Per-photo author/license/source: [`docs/IMAGE_CREDITS.md`](docs/IMAGE_CREDITS.md).
- Detailed citations: [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md), [`data/external/README_DATASETS.md`](data/external/README_DATASETS.md).
- Docs: [`docs/FRONTEND_PRD.md`](docs/FRONTEND_PRD.md) · [`docs/WORKING_MECHANISM.md`](docs/WORKING_MECHANISM.md) · [`docs/BACKEND_AND_AI.md`](docs/BACKEND_AND_AI.md) · [`docs/RESEARCH_AND_IMPLEMENTATION_PLAN.md`](docs/RESEARCH_AND_IMPLEMENTATION_PLAN.md) · [`docs/PITCH_AND_SUBMISSION.md`](docs/PITCH_AND_SUBMISSION.md)

## License

Hackathon prototype for education and conservation decision support. No open-source licence is granted yet — ask Team Stallion before reuse. Dataset licences remain with their publishers (see dataset docs; e.g. CC BY 4.0 where noted). Wild Escape is not an official government alert system; field verification by qualified conservation authorities is essential before real-world action.

---

**Team Stallion** 🐎 — *Understand the Risk. Discover the Refuge. Protect the Wild.* 🇳🇵


## Species–location accuracy rule

Animals are displayed **only** where reliable scientific/official records establish occurrence (`data/species_habitat_occurrence.json`, verified 2026-12-20; DNPWC/NTNC/IUCN/peer-reviewed sources per record). Categories are shown separately: confirmed resident, confirmed occurrence, corridor/surrounding, historical, and potential habitat (not confirmed). Potential/historical/corridor is never presented as confirmed presence. No record means: **"Distribution information not sufficiently verified."** Examples: Bengal tiger only Chitwan/Bardia/Parsa/Banke/Shuklaphanta (not Sagarmatha/Langtang resident); snow leopard high Himalaya only (not Terai); rhino Chitwan/Bardia/Shuklaphanta/Parsa; gharial resident Chitwan/Bardia, Koshi historical, Shuklaphanta translocated occurrence; red panda Shey Phoksundo potential only. Uncertain assignments are excluded rather than invented.
