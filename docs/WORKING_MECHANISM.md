# Wild Escape — Full Working Mechanism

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


Team Stallion · AI for Climate Change

Wild Escape: Critical Habitat Detector & Alternative Finder for Nepal.

---

## 1. One-line mechanism

User selects species + habitat only; Detector AI auto-fills the climate scenario → Detector AI scores
ecological stress → status SAFE / WARNING / CRITICAL → Alternative
Finder ranks safer habitats → map, charts, pins and explorer update →
Assistant AI explains → ranger report downloads.

Demo: Red Panda in Langtang, +3°C, -30% rainfall, 40% forest loss
= CRITICAL 72/100. Best alternative Makalu Barun, 89% match.

---

## 2. System architecture

```text
┌──────────────────────────────────────────────────────────────┐
│                        USER BROWSER                          │
│  Santorini dashboard UI · Motion animations · Pinterest board │
│                                                              │
│  index.html                                                  │
│  CSS: tokens/base/layout/components/library-patterns/pages/  │
│       utilities/responsive/pinterest/forms/animations/       │
│       theme/motion/santorini/print                           │
│  JS:  data/detector/map/charts/chat/report/ui/app/           │
│       motion/santorini                                       │
│  Vendor: Leaflet · Chart.js · Lucide                         │
└───────────────┬──────────────────────────┬───────────────────┘
                │ same-origin HTTP         │ offline logic
                ▼                          ▼
┌──────────────────────────────┐  ┌────────────────────────────┐
│  BACKEND  backend/app.py     │  │  DETECTOR AI (offline)     │
│  Python stdlib only          │  │  Ecological stress model   │
│  ThreadingHTTPServer         │  │  in frontend + backend     │
│                              │  │  No API key needed         │
│  GET  /                      │  └────────────────────────────┘
│  GET  /css/* /js/* /vendor/* │
│  GET  /api/species           │  ┌────────────────────────────┐
│  GET  /api/habitats          │  │  ASSISTANT AI ROUTER       │
│  GET  /api/stats             │  │  Groq → Gemini → NVIDIA    │
│  GET  /api/health            │  │  → OpenRouter → Offline FAQ│
│  POST /api/predict           │  │  Keys only in .env         │
│  POST /api/chat              │  └────────────────────────────┘
└───────────────┬──────────────┘
                ▼
┌──────────────────────────────────────────────────────────────┐
│                         DATA LAYER                           │
│  data/species_profiles.csv    6 species needs                │
│  data/nepal_habitats.csv      13 habitat profiles            │
│  data/external/               forest + GBIF datasets         │
│  data/external/maps/          75 districts + 1,142 points    │
│  data/external/climate/       anomaly, NASA POWER, ERA5      │
│  frontend/js/data.js          browser-ready data bundle      │
└──────────────────────────────────────────────────────────────┘
```

Frontend code: 11,504+ lines (HTML + 15 CSS files + 10 JS modules).
Backend: zero-dependency Python standard library, no pip install.

---

## 3. Frontend mechanism

### 3.1 Page structure

1. Banner: event, team, Ctrl+K hint
2. Left navigation rail: Home, Detector, Map, Board, Species,
   Habitats, Assistant, Help. Mobile: bottom navigation.
3. Dashboard header: greeting, pill habitat search, avatar
4. Organic blob hero: featured Langtang habitat, typewriter line,
   handwritten annotation, weather blob, habitat thumbnails,
   Upcoming Demo Patrol card
5. Motion ticker: forest/warming facts marquee
6. Evidence stats: animated counters
7. Detector workspace: inputs | map + charts | result + alternatives + chat
8. Popular Habitats destination cards
9. Inspiration card, player bar, quick actions, map promo
10. Species carousel
11. Insights, species profiles, habitat explorer, comparison tabs
12. Pinterest discovery board with Save pins
13. Methodology, datasets, roadmap, FAQ, team, footer
14. Overlays: command palette, help drawer, toast, snackbar, FAB, curtain

### 3.2 Design system

- Reference: Pinterest Santorini travel dashboard pin 279012139412462383,
  adapted to Nepal Himalaya. Style only, no copied assets.
- Canvas ivory #FAF6EF, navy #103A5C, Aegean blue #1B6FA8,
  sky #7FC3E8, gold #F4B942, pink accent #D94F7A.
- Serif display headings, clean sans UI, handwritten accent once.
- Organic blob hero, thick white frame, soft clay shadows, 20-28px
  card radius, pill buttons, circular chevrons, squircle nav tiles.
- Motion patterns from motion.dev/ui: ticker, typewriter, scramble
  text, animated numbers, carousel, curtains, cursor glow, magnetic
  buttons, scroll reveal, split-text title. Implemented in vanilla
  CSS/JS; Motion+ paid code is not copied.
- Component patterns from shadcn/ui, Mantine, Material UI, Ant Design,
  HeroUI/NextUI, daisyUI, Radix UI, Chakra UI, Flowbite, Uiverse,
  Opensource UI. Real vendored libraries: Leaflet, Chart.js, Lucide.
- Dark theme toggle, reduced-motion support, focus states, responsive
  breakpoints, print stylesheet for ranger handout.

### 3.3 Frontend modules

| File | Responsibility |
|---|---|
| `frontend/index.html` | Semantic page structure, all sections |
| `css/tokens.css` | Colour palettes, spacing, type, radius, shadows |
| `css/base.css` | Reset, typography, tables, forms, accessibility |
| `css/layout.css` | Nav, hero, stats, workspace grid, footer |
| `css/components.css` | Buttons, cards, badges, sliders, switch, toast, modal |
| `css/library-patterns.css` | shadcn/Mantine/MUI/Ant/daisy/Radix/Chakra/Flowbite patterns |
| `css/pages.css` | Species, map, detector, alternatives, chat, datasets |
| `css/utilities.css` | Systematic spacing/layout/text/colour utilities |
| `css/pinterest.css` | Masonry board, pins, Save button, filters |
| `css/forms.css` | Input groups, floating labels, validation, combobox |
| `css/animations.css` | Keyframes, reveal, hover motion utilities |
| `css/theme.css` | Dark theme variables and overrides |
| `css/motion.css` | Motion UI patterns and Himalayan Night layer |
| `css/santorini.css` | Final Santorini dashboard style layer |
| `css/responsive.css` | Breakpoints 1400/1180/920/680/460 |
| `css/print.css` | Print / ranger handout styles |
| `js/data.js` | Species, habitats, yearly series, districts, points |
| `js/detector.js` | Offline ecological stress model + alternatives |
| `js/map.js` | Leaflet map, district layer, points, risk markers, SVG fallback |
| `js/charts.js` | Chart.js evidence charts + fallback bars |
| `js/chat.js` | Assistant chat client + offline FAQ |
| `js/report.js` | Text / JSON / CSV report downloads |
| `js/ui.js` | Toast, snackbar, modal, drawer, accordion, tabs, keyboard |
| `js/app.js` | State, rendering, events, explorer, carousel, pins |
| `js/motion.js` | Typewriter, scramble, counters, reveal, magnetic, curtain |
| `js/santorini.js` | Greeting, popular habitats, player, quick actions, search |

### 3.4 Frontend state and event flow

State object in `js/app.js`:

```js
state = {
  species: 'Red Panda',
  habitat: 'Langtang National Park',
  scenario: { tempRise, rainChange, forestLoss, fire, flood, encroachment },
  result: null,
  alternatives: []
}
```

Every change runs one pipeline:

```text
user action
  → read species/habitat selection; AI auto-fills scenario
  → Detector.predict(species, habitat, scenario)
  → Detector.alternatives(...)
  → render result ring, gauge, future cells, stress bars, actions
  → render alternative cards
  → render comparison table
  → render habitat explorer with live risk
  → re-render Pinterest pins with current risk
  → redraw map habitat markers by status colour
  → save state to localStorage
  → optional toast announcement
```

Saved pins and theme also persist in localStorage. No account needed.

---

## 4. Detector AI mechanism

Offline, transparent, explainable. Same logic in frontend
`js/detector.js` and backend `backend/app.py` so UI and API agree.

### 4.1 Inputs

Species needs:
- temperature min/max °C
- elevation min/max m
- rainfall minimum mm
- forest minimum %
- water need 0-100
- heat sensitivity multiplier
- known habitats list

Habitat profile:
- region, latitude, longitude, elevation
- mean temperature, rainfall, forest cover, water score
- fire risk, flood risk, encroachment, area km²

Climate scenario:
- temperature rise 0 to +4°C
- rainfall change -50% to +20%
- forest loss 0-60%
- extra fire / flood / encroachment 0-50 each

### 4.2 Projected future climate (scenario projection, not observed)

```text
futureTemp   = habitatTemp + tempRise
futureRain   = habitatRain × (1 + rainChange/100)
futureForest = habitatForest × (1 - forestLoss/100)
```

### 4.3 Stress components, each 0-100

1. Heat stress: position inside species temperature range, squared,
   scaled by heat sensitivity. Above maximum rises fast.
2. Rainfall stress: shortfall below species rainfall minimum.
3. Forest stress: shortfall below species forest minimum.
4. Water stress: species water need vs habitat water score + drought.
5. Elevation stress: distance outside species elevation band.
6. Threat stress: fire, flood, encroachment baseline + scenario extra.
7. Scenario intensity: combined warming, drying and forest loss,
   weighted by heat sensitivity.

### 4.4 Risk score

```text
risk = 0.24·heat + 0.14·rain + 0.20·forest + 0.10·water
     + 0.10·elevation + 0.10·threats + 0.12·scenarioIntensity

SAFE     risk < 45
WARNING  45 ≤ risk < 70
CRITICAL risk ≥ 70
```

Hard ecological limits:
- Future temperature more than 2°C above species maximum, or severe
  elevation mismatch, forces score at least 76.
- Ecological squeeze: forest stress > 55, scenario intensity > 50,
  heat sensitivity ≥ 1.4 forces score at least 72. This fixed the
  early calibration bug where the demo wrongly returned SAFE.

### 4.5 Outputs

- status, risk score, future temperature/rainfall/forest
- ranked stress reasons with bars
- plain-English explanation
- ranger actions by status
- known-habitat flag

Validation:
- Demo Red Panda Langtang severe = CRITICAL 72
- Bengal Tiger Chitwan mild = SAFE
- Today scenario: all 28 known species-habitat pairs SAFE
- 2050 severe: 8 of 28 known pairs CRITICAL

An earlier pure-Python decision-tree prototype also exists in
`model/train_model.py` (2,280 model training scenarios generated
from actual researched species/habitat profile ranges — not observed
ecological data — 91.89% test accuracy). The shipped detector uses the transparent stress model
because judges and rangers can inspect every reason.

---

## 5. Alternative Finder mechanism

```text
for every habitat except current:
    result = predict(species, habitat, same scenario)
    match = 100 - result.riskScore
    if habitat is known for species: match += 8
    if elevation inside species band: match += 5
    match = clamp(match, 1, 98)
rank by match descending, show top 4
```

Each alternative shows match %, status, risk, region, elevation,
area and known-habitat badge. Demo ranking: Makalu Barun 89% SAFE,
then Sagarmatha, Kanchenjunga, Annapurna at 41% CRITICAL.

---

## 6. Backend mechanism

File: `backend/app.py`. Python standard library only.
Run: `python3 backend/app.py` then open `http://localhost:8000`.
Port override: `PORT=8765 python3 backend/app.py`.

### 6.1 Static serving

- `GET /` and `/index.html` → `frontend/index.html`
- `GET /css/<file>`, `/js/<file>`, `/vendor/<file>` → frontend assets
- Basename-only file lookup prevents path traversal outside frontend.

### 6.2 API endpoints

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/health` | GET | status + configured provider names, never key values |
| `/api/stats` | GET | headline forest/climate/species statistics |
| `/api/species` | GET | six species profiles as JSON |
| `/api/habitats` | GET | thirteen habitat profiles as JSON |
| `/api/predict` | POST | detector + alternatives as JSON |
| `/api/chat` | POST | assistant answer + provider name |

Example predict request:

```json
{
  "species": "Red Panda",
  "habitat": "Langtang National Park",
  "temp_rise": 3,
  "rain_change": -30,
  "forest_loss": 40,
  "fire": 10,
  "flood": 0,
  "encroachment": 10
}
```

Response includes species, habitat, status, risk_score, future_temp_c,
future_rain_mm, future_forest_pct, ranked reasons, known_habitat and
alternatives with match_pct.

### 6.3 Configuration and secrets

- `.env.example` lists empty variables only.
- Real keys live only in local `.env` on the demo laptop and/or
  Secure Vault. `.gitignore` blocks `.env`.
- Keys never go in frontend code, GitHub, chat, memory or reports.
- `/api/health` returns provider names only, never values.
- A Groq key pasted in chat during setup must be rotated after the
  hackathon.

---

## 7. Assistant AI mechanism

Open question answering about Wild Escape, Nepal wildlife, habitats,
forest loss and climate. Not trained from zero, not fine-tuned.
Pretrained LLM + system prompt + verified project facts + current
prediction context + offline FAQ fallback.

Provider fallback router:

```text
question + current result context
  → Groq
  → Gemini
  → NVIDIA NIM
  → OpenRouter
  → Offline FAQ
answer + provider name shown in chat
```

- Groq, NVIDIA NIM, OpenRouter: OpenAI-compatible chat endpoints.
- Gemini: generateContent endpoint with API-key header.
- On error, timeout or rate limit, router tries the next provider.
- If no provider is configured or all fail, offline FAQ answers from
  verified project facts. Detector AI analysis uses the same external AI API routing; ecological score remains if APIs fail.
- Scope rule: answer project/wildlife/climate questions; say unknown
  instead of inventing facts.
- AWS Kiro is a coding IDE, not an app chat API, so it is not a
  runtime provider.

Current verified state: all four provider credentials are stored in
Secure Vault. The VM backend has no `.env`, so chat tests there return
Offline FAQ. Demo laptop needs the same keys in local `.env` for live
provider answers. That step is still unconfirmed.

---

## 8. Data mechanism

### 8.1 Curated prototype profiles

- `data/species_profiles.csv`: 6 species needs and known habitats.
- `data/nepal_habitats.csv`: 13 habitats with climate and threat values.
- These are curated prototype values from public sources, labelled
  honestly. They are not official real-time ranger measurements.

### 8.2 Real public datasets in repo

Forest:
- Nepal tree cover loss 2001-2024: 52,133 ha total, peak 5,028 ha
  in 2009, 2,579 ha in 2024.
- Agriculture-driven loss: 23,320 ha. Wildfire loss: 4,845 ha.
- Source: Global Forest Watch (2025) via Our World in Data;
  Hansen/UMD/Google/USGS/NASA underlying data.
- FAO forest share: 40.10% in 1990 to 43.71% in 2025.
- Definition caution: tree cover loss is not identical to
  deforestation; it includes fire, harvest and natural disturbance.

Species occurrence:
- GBIF Nepal records with coordinates: tiger 316, rhino 803,
  elephant 195, red panda 35, snow leopard 12, gharial 428.
- Downloaded sample capped at 300 per species; map shows 1,142 points.
- Caution: occurrence count is recorded presence, not population size.

Maps:
- geoBoundaries Nepal ADM0/ADM1/ADM2 GeoJSON, 75 districts.
- Species occurrence points GeoJSON, 1,142 points.
- Pattern: tiger/rhino/elephant/gharial in Terai, red panda in
  eastern hills, snow leopard in high Himalaya.

Climate:
- Nepal temperature anomaly -0.02°C in 2001, +0.87°C in 2024,
  +0.96°C in 2025. CO2 emissions 16.1 Mt in 2025.
- NASA POWER monthly 1981-2025 for 7 habitat points.
  Sagarmatha +0.22°C/decade, Kanchenjunga +0.20°C/decade.
- Open-Meteo/ERA5 daily 1990-2024, with mountain grid artefacts
  flagged and not used as headline claims.
- Computed link 2001-2024: temperature anomaly vs wildfire loss
  r = 0.49; vs total tree loss r = 0.13. Hotter years correlate with
  fire loss; agriculture drives total loss. Correlation ≠ causation.

Pending production data:
- Global Forest Watch district/protected-area API, needs free key.
- GISGeeks district forest-loss CSV/GeoJSON, browser download needed.
- ICIMOD land cover, WDPA protected-area boundaries, WorldClim rasters.

### 8.3 Data flow into UI

```text
public datasets
  → cleaned CSV/JSON/GeoJSON in data/external/
  → curated profiles in data/*.csv
  → frontend/js/data.js browser bundle
  → detector, map, charts, pins, explorer, profiles
backend reads data/*.csv directly for /api/predict
```

---

## 9. Map, charts, board, report

Map:
- Leaflet + OpenStreetMap tiles, district polygons with tooltips,
  1,142 species points, 13 habitat markers coloured by status,
  click marker to select habitat, points switch, focus/reset buttons.
- Fallback SVG map if Leaflet library cannot load. Tiles need internet.

Charts:
- Chart.js forest-loss bars 2001-2024, 2009 peak highlighted.
- Warming anomaly line 1990-2025.
- Fallback bars if Chart.js cannot load. Source notes under charts.

Pinterest board:
- Masonry pins for 6 species + 13 habitats, variable heights,
  filter pills, search, hover Save, saved board count, localStorage.
- Habitat pin risk updates with current species and scenario.

Report:
- Text ranger report, JSON result, alternatives CSV.
- Includes scenario, future climate, explanation, stress factors,
  ranger actions, alternatives, sources and prototype disclaimer.

---

## 10. Error handling and offline behaviour

- Detector, alternatives, explorer, pins, report and offline FAQ work
  without internet and without API keys.
- Map tiles and cloud chat need internet; fallbacks cover demo.
- Unknown species/habitat in detector throws a clear error.
- Scenario values are clamped to safe ranges.
- Chat fetch failure falls back to offline FAQ.
- Storage failure is caught; app continues without persistence.
- Reduced-motion users get no ticker/typewriter/curtain animation.
- Tested: JS syntax all modules, CSS brace balance, duplicate IDs,
  missing element references, HTML tag balance, backend asset routes,
  predict API demo, chat offline fallback, today/severe validation.

---

## 11. Security and honesty rules

- No API keys in frontend, GitHub, chat, memory, logs or reports.
- `.env` gitignored; `.env.example` empty.
- Static file serving uses basename lookup only.
- No fake readings presented as real. Curated profiles labelled.
- Labels are observed / derived / projection: Detector output is a
  climate scenario projection based on actual researched inputs,
  never presented as an observed future.
- Occurrence ≠ population. Correlation ≠ causation.
- Prototype is decision support, not an official ranger alert.
- Library and data credits in footer, README and dataset README.
- Paid Motion+ components are not copied; patterns reimplemented.

---

## 12. How to run

```bash
git clone https://github.com/r0b0t1cc2393-tech/team-stallion-wild-escape
cd team-stallion-wild-escape
cp .env.example .env   # optional, add LLM keys locally only
python3 backend/app.py
# open http://localhost:8000
```

Demo script:
1. Select Red Panda + Langtang (default) and press Analyze with Detector AI.
2. Red Panda Langtang becomes CRITICAL 72.
3. Show Makalu Barun alternative 86%.
4. Change species/habitat — AI refills the scenario; watch map markers and pins change.
5. Ask assistant why red pandas are at risk.
6. Download ranger report.

---

## 13. Submission and production roadmap

Hackathon submission:
- Public GitHub repo with code, data, README.
- Upload every 45 minutes during build.
- Drive Doc with team name Stallion and GitHub link by 16:50.
- Feature freeze 16:30. Slides and demo on laptop.
- Day 2: 3 min pitch, 3 min demo, 1 min questions.
- Judging: problem/impact, innovation, technical/AI, presentation.

Production next steps:
1. District forest-loss layer per habitat.
2. WDPA protected-area polygons instead of point profiles.
3. WorldClim + ICIMOD raster climate/land-cover layers.
4. Ranger field reports and camera-trap validation.
5. Learn risk weights from validated outcomes.
6. Alerts, accounts, database history, mobile ranger app.

---

## 14. Current status and open items

Done and verified:
- Full frontend 11,504+ lines, Santorini + Motion + Pinterest style.
- Backend stdlib API, detector agreement frontend/backend.
- Datasets, maps, climate series downloaded and documented.
- Demo CRITICAL 72, Makalu Barun 86%, today all SAFE.
- GitHub repo created; README and research plan pushed earlier.

Still open:
- Push latest frontend/backend/data/docs to GitHub and verify.
- Confirm four LLM keys in demo laptop `.env`, test live chat provider.
- Team members and roles for README/slides.
- Slides, 3-minute pitch, 3-minute demo script, judge Q&A.
- Drive submission Doc by 16:50.
- Rotate Groq key that was pasted in chat after hackathon.
