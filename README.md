# 🐼 Wild Escape — Critical Habitat Detector & Alternative Finder

### Understand the Risk. Discover the Refuge. Protect the Wild.

**Team Stallion** · Himalayan White House Pre-Hackathon · Theme: **AI for Climate Change** · Nepal 🇳🇵

> Climate change is shrinking and shifting wildlife habitat across Nepal — uphill in the Himalaya, under flood, fire and forest loss in the Terai. Rangers often learn a habitat has become critical **too late**, and don't know which alternative habitat to protect next.
>
> **Wild Escape answers both questions in seconds:** *How critical is this habitat becoming for this species — and where is the safest refuge?*

---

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

### 1. Detector AI (offline, no API key, always works)
An explainable ecological stress model. For any species × habitat × climate scenario it computes seven stress components — heat, rainfall, forest, water, elevation, threats (fire/flood/encroachment), scenario intensity — weighted by species sensitivity:

```
risk = 0.24·heat + 0.14·rain + 0.20·forest + 0.10·water
     + 0.10·elevation + 0.10·threats + 0.12·scenarioIntensity

SAFE < 45   ·   WARNING 45–69   ·   CRITICAL ≥ 70
```

Hard ecological limits (temperature far beyond species tolerance, elevation mismatch) and an *ecological squeeze* rule (forest far below species minimum under a strong scenario) can push a habitat to CRITICAL even when average stress looks moderate — because in nature, one broken limit is enough.

A companion decision-tree model (`model/train_model.py`, 2,280 scenario rows, **91.89% prototype test accuracy**) validates the detector logic offline.

### 2. Assistant AI (bilingual, grounded, multi-provider)
Ask anything about the project, species, habitats or the current result — in **English, Roman Nepali or Devanagari**:

> *"Why is Langtang critical for red panda?"* · *"red panda kina critical cha?"* · *"नेपालमा कति जङ्गल हरायो?"*

- **Grounded, not guessing:** retrieval over a knowledge base built from this repo's real datasets (49 sourced fact chunks), with strict rules — cite sources, distinguish observed vs prototype vs simulated, say "unknown" instead of inventing.
- **Provider fallback router:** Groq → Gemini → NVIDIA NIM → OpenRouter → **Offline grounded assistant** (answers with zero keys and zero internet).
- **Evaluation:** 31/31 judge-style questions passed offline, including 8 Nepali/Roman-Nepali questions (`backend/eval_assistant.py`).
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
| Species occurrences (tiger 316, rhino 803, elephant 195, red panda 35, snow leopard 12, gharial 428) | GBIF occurrence API, Nepal | Map points, species evidence |
| Temperature anomaly & CO₂ | Our World in Data | Warming chart (zero-baseline) |
| Monthly temperature/rainfall 1981–2025, 7 habitat points | NASA POWER | Climate trends per habitat |
| Daily climate 1990–2024 | Open-Meteo / ERA5 | Supporting climate series |
| Country / province / district boundaries | geoBoundaries gbOpen (CC BY 4.0) | Real Nepal map |
| Species & habitat profiles (13 habitats) | Curated prototype profiles, labelled as such | Detector model inputs |

Full provenance, licences, coverage and limitations: [`data/external/README_DATASETS.md`](data/external/README_DATASETS.md).
Pending (shown as unavailable, never invented): WDPA protected-area polygons, ICIMOD land cover, WorldClim surfaces, district-level GFW loss (needs a free GFW API key).

**Scientific honesty rules built into the product:** observed ≠ derived ≠ simulated ≠ prototype estimate, each labelled in the UI; tree cover loss ≠ deforestation; correlation ≠ causation; GBIF records ≠ population; demo scenario (CRITICAL 72 / Makalu 86%) is a labelled demonstration of the prototype model, not a validated ecological forecast; Wild Escape is decision support, not an official alert system.

## 🚀 Run It (2 minutes, zero installs)

Backend is **pure Python standard library** — no pip, no build step.

```bash
# 1. (Optional, for live LLM chat) set up API keys safely — masked input,
#    writes gitignored .env, keys never touch frontend/GitHub/chat:
python3 backend/setup_keys.py

# 2. Start everything (frontend + API, same origin):
python3 backend/app.py

# 3. Open:
#    http://localhost:8000
```

No keys? Everything still works — detector, map, charts, alternatives, reports and the offline bilingual assistant are fully functional.

### Verify it yourself

```bash
python3 -m unittest discover -s backend/tests   # 12/12 tests: demo calibration,
                                                # real-data stats, bilingual chat,
                                                # map bounds, security, secret scan
python3 backend/eval_assistant.py               # 31/31 assistant eval questions
python3 model/train_model.py                    # retrain detector model + metrics
```

## 🔌 API

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/health` | GET | Status + configured providers (names only, never keys) |
| `/api/stats` | GET | Headline stats computed from real datasets, with sources |
| `/api/species` · `/api/habitats` | GET | 6 species / 13 habitat profiles |
| `/api/datasets` | GET | Dataset metadata: publisher, period, units, limitations |
| `/api/charts/forest-loss` · `/temperature` · `/climate` | GET | Chart series from real files |
| `/api/map/country` · `/provinces` · `/districts` · `/occurrences?species=` | GET | Real Nepal GeoJSON + GBIF points |
| `/api/predict` | POST | Risk score, status, stress breakdown, reasons, ranger actions, alternatives |
| `/api/compare` | POST | Current habitat vs alternative, with differences |
| `/api/report` | POST | Ranger report — `text` / `json` / `csv` |
| `/api/chat` | POST | Bilingual grounded assistant + provider/offline status |

Example:

```bash
curl -X POST http://localhost:8000/api/predict -H "Content-Type: application/json" -d '{
  "species": "Red Panda", "habitat": "Langtang National Park",
  "temp_rise": 3, "rain_change": -30, "forest_loss": 40,
  "fire": 10, "flood": 0, "encroachment": 10}'
# → {"status": "CRITICAL", "risk_score": 72, "alternatives":
#    [{"habitat": "Makalu Barun National Park", "match_pct": 86, "status": "SAFE"}, ...]}
```

## 🔐 Security by Design

- API keys live **only** in backend `.env` on the demo laptop (gitignored, `0600`, masked setup script). Never in frontend code, never in GitHub, never in chat, never returned by any API — health shows provider names/booleans only.
- Secret-pattern scan runs in the test suite over frontend + repo.
- Input validation with PRD slider ranges, 64 KB body cap, chat rate limiting, path-traversal/dotfile blocking, security headers, provider timeouts + cooldown on 429/5xx with automatic fallback, no key leakage in errors or logs.

## 🎨 Frontend

Approved Google Stitch design implemented: Himalayan Editorial × Santorini-inspired scientific dashboard — warm ivory canvas (#FAF6EF), deep navy, Aegean blue, forest green, DM Serif Display + Inter/Manrope + one Caveat hero annotation, flat hairline cards, numbered editorial sections, left navigation rail, Pinterest-style masonry discovery board, subtle counters/reveal with reduced-motion respect. Deliberately **not** a generic AI-SaaS look: no purple gradients, glow, glassmorphism or identical cards. Scenic panels are honest CSS illustrations, not fake-credited photos.

Open-source libraries (vendored locally for offline demo): **Leaflet + OpenStreetMap** (real Nepal data map: geoBoundaries districts/provinces + GBIF points + risk markers), **Chart.js** (evidence charts), **Lucide** (icons). The Map page also has a **Google Maps** toggle — keyless embed iframe (no API key), lazy-loaded only when opened, synced to the selected habitat's real coordinates, with an "Open in Google Maps" link for directions/satellite. Google Maps provides road/terrain context; Wild Escape risk/district/GBIF layers stay on the Leaflet Data Map, which remains fully functional offline. Component patterns adapted from shadcn/ui, Mantine, Radix, Material UI, daisyUI, Flowbite, Uiverse and Opensource UI; motion patterns referenced from Motion UI; layout inspiration from Pinterest editorial boards. Full specification: [`docs/FRONTEND_PRD.md`](docs/FRONTEND_PRD.md).

Screens (hash routes, all real): `#/home` · `#/detector` · `#/alternatives` · `#/map` (Data Map + Google Maps) · `#/species` + detail · `#/habitats` + detail · `#/board` · `#/assistant` · `#/methodology` · `#/report` — responsive desktop/tablet/mobile with bottom navigation, persisted light/dark themes and saved pins, Ctrl/⌘+K command palette. Central state syncs species/habitat/scenario/result across detector, map, charts, board and assistant; backend APIs are used first with verified offline fallbacks (demo CRITICAL 72 / Makalu Barun 86% on both paths).

## 🏗️ Architecture

```
PUBLIC DATA (GFW · GBIF · NASA POWER · FAO · geoBoundaries · ERA5)
        │  downloaded + documented in data/external/
        ▼
BACKEND  (Python stdlib, backend/)
  data_service.py ── computes stats/charts from real files
  detector.py ────── ecological stress model + alternatives + compare
  assistant.py ───── retrieval-grounded bilingual assistant
  providers.py ───── Groq → Gemini → NVIDIA → OpenRouter → Offline
  report.py ──────── ranger reports (text/JSON/CSV)
  app.py ─────────── same-origin server, security, API routing
        │  JSON API (keys never leave the backend)
        ▼
FRONTEND (HTML/CSS/vanilla JS, frontend/)
  Leaflet real Nepal map · Chart.js evidence · detector workspace
  discovery board · assistant chat · methodology · reports
```

```
wild-escape/
├── backend/            # app, detector, data service, assistant, providers,
│                       # reports, setup_keys, eval, tests (12/12 passing)
├── frontend/           # index.html + css/ + js/ + vendor/ (Leaflet, Chart.js, Lucide)
├── model/              # decision-tree training + metrics (91.89% prototype)
├── data/
│   ├── species_profiles.csv · nepal_habitats.csv · habitat_scenarios.csv
│   └── external/       # real downloaded datasets + README_DATASETS.md
├── docs/               # PRD, working mechanism, backend & AI, research plan
├── .env.example        # placeholders only — real keys via setup_keys.py
└── README.md           # you are here
```

## 🧭 Who It's For

Rangers and park teams deciding where to patrol and protect next · conservationists and researchers testing climate scenarios · policymakers seeing habitat-level risk that national averages hide · students learning Nepal's biodiversity through real data · judges who want explainable AI, not a black box.

## 🛣️ Roadmap

1. **Now (hackathon):** detector + alternatives + real map/charts + bilingual assistant + reports, fully offline-capable.
2. **Next:** WDPA protected-area polygons, ICIMOD land-cover layers, district-level forest loss, WorldClim/CMIP6 future projections.
3. **Production:** field-verified habitat profiles with park authorities, seasonal updates, Nepali-first ranger mobile mode, corridor connectivity analysis between refuges.

## 📚 Documentation

- [`docs/FRONTEND_PRD.md`](docs/FRONTEND_PRD.md) — full product requirements, design system, real-data mandate
- [`docs/WORKING_MECHANISM.md`](docs/WORKING_MECHANISM.md) — end-to-end frontend/backend/AI mechanism
- [`docs/BACKEND_AND_AI.md`](docs/BACKEND_AND_AI.md) — backend architecture, key setup, assistant grounding & eval
- [`docs/RESEARCH_AND_IMPLEMENTATION_PLAN.md`](docs/RESEARCH_AND_IMPLEMENTATION_PLAN.md) — research and build plan
- [`data/external/README_DATASETS.md`](data/external/README_DATASETS.md) — dataset provenance and licences

## 🤖 AI Tools & Credits

Built during the hackathon build window with **Muse (Meta AI)** for research, planning and code assistance, as allowed by the hackathon rules. Assistant LLM providers (optional, user-supplied keys): Groq, Google Gemini, NVIDIA NIM, OpenRouter. Data: Global Forest Watch, Our World in Data, GBIF, NASA POWER, FAO, geoBoundaries, Open-Meteo/ERA5. UI: Leaflet, OpenStreetMap contributors, Chart.js, Lucide.

## ⚠️ Disclaimer

Wild Escape is a hackathon prototype for conservation decision support. Curated species/habitat profiles are prototype model inputs, not official real-time measurements. Predictions are model-based suitability and stress assessments under user-configured scenarios — not confirmed migration or survival forecasts, and not an official government alert system. Field verification by qualified conservation authorities is essential before real-world action.

---

**Team Stallion** 🐎 — *Understand the Risk. Discover the Refuge. Protect the Wild.* 🇳🇵
