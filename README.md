<div align="center">

# WILD ESCAPE
### Critical Habitat Risk Detector & Alternative Habitat Finder

**Understand the Risk. Discover the Refuge. Protect the Wild.**

## **TEAM STALLION**

**United Academy · Nepal**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20Website-1f8b62?style=for-the-badge)](https://wild-escape-team-stallion.vercel.app)
[![GitHub](https://img.shields.io/badge/GitHub-Source%20Code-24292f?style=for-the-badge&logo=github)](https://github.com/r0b0t1cc2393-tech/team-stallion-wild-escape)
[![React](https://img.shields.io/badge/Frontend-React-61dafb?style=for-the-badge&logo=react&logoColor=20232a)](https://react.dev)
[![Node.js](https://img.shields.io/badge/Backend-Node.js-43853d?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Database](https://img.shields.io/badge/Database-Supabase-3ecf8e?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)

</div>

---

## Project Overview

**Wild Escape** is a Nepal-focused wildlife conservation decision-support platform. It helps users explore how climate and environmental pressures may affect a species in a selected habitat, understand the factors contributing to that risk, and compare other protected areas that may offer more suitable conditions.

The platform brings together researched species and habitat profiles, public environmental datasets, an explainable ecological risk model, an alternative-habitat ranking system, interactive maps, and an AI-powered conservation assistant.

> **Our goal:** Make complex environmental information easier to understand so that conservation teams, students, researchers, and the public can make better-informed decisions about protecting wildlife habitats.

## The Problem

Nepal contains diverse ecosystems, from the lowland Terai to the high Himalayas. These ecosystems support wildlife with very different habitat requirements. However, climate change and land-use pressures are changing the conditions on which these species depend.

The project focuses on five connected problems:

1. **Changing climate conditions:** Rising temperatures and changing rainfall patterns can make a habitat less suitable for species adapted to particular environmental conditions.
2. **Forest loss and habitat fragmentation:** The loss and separation of forest areas can reduce shelter, food availability, breeding areas, and movement routes for wildlife.
3. **Multiple environmental pressures:** Forest degradation can occur alongside wildfire, flooding, water stress, and human encroachment. Looking at only one factor can miss the combined pressure on a habitat.
4. **Unclear species-distribution information:** A species should not be presented as resident in a protected area without supporting evidence. Potential habitat, historical records, corridors, and confirmed populations are not the same thing.
5. **Difficult conservation comparisons:** Even when a habitat appears to be under pressure, it can be difficult to compare other areas and identify where further monitoring or conservation attention may be useful.

### Why this matters

A national-level statistic can hide important differences between individual habitats. Conservation decisions need information that is specific to the **species, location, environmental conditions, and evidence available**. A general map or a single forest-loss number cannot answer all of these questions.

## How Wild Escape Addresses These Problems

| Problem | Wild Escape's approach |
|---|---|
| Climate and rainfall changes | Lets users explore climate scenarios and see how the selected conditions affect a species–habitat assessment. |
| Forest loss and environmental stress | Evaluates heat, rainfall, forest, water, elevation, fire, flood, encroachment, and scenario intensity together. |
| Difficult-to-interpret risk | Produces a risk score, a SAFE / WARNING / CRITICAL label, a stress breakdown, and plain-language explanations. |
| Uncertain species distribution | Separates confirmed resident populations, confirmed occurrences, corridors, historical records, and potential habitat. Unverified combinations are not labelled as confirmed presence. |
| Unclear alternative locations | Compares other included habitats for the same species and scenario, then ranks potential alternatives. |
| Research spread across multiple sources | Brings species profiles, habitat information, maps, charts, and documented public datasets into one platform. |

Wild Escape does **not** directly stop deforestation, restore habitats, or replace field monitoring. It provides an analytical prototype that can help users understand risks and explore where further conservation assessment may be useful.

## Main Features

### 1. Critical Habitat Detector

Users select a wildlife species, a Nepal habitat, and an environmental scenario. The detector evaluates seven weighted stress components and returns:

- A risk score from 0 to 100.
- A **SAFE**, **WARNING**, or **CRITICAL** classification.
- A breakdown of the contributing environmental stress factors.
- A comparison of current profile values and scenario-based values.
- Explanations and suggested conservation actions.

### 2. Alternative Habitat Finder

For the selected species and scenario, the platform evaluates the other included habitats and ranks potential alternatives. Results include suitability-match percentages, risk labels, comparisons, and map context.

**Important:** A match percentage is a prototype suitability-ranking score. It is not a probability of survival, a guarantee that a species will move to that location, or proof that the habitat can support a population.

### 3. AI Conservation Assistant

The assistant can answer questions about Wild Escape, its data, wildlife, habitats, and detector results. It supports:

- English, Roman Nepali, and Devanagari Nepali.
- Text questions and supported text-file attachments.
- Image analysis.
- Video analysis through a compatible provider.
- Context from the project's researched species, habitat, and environmental information.

The assistant uses external AI APIs. It requires at least one working AI provider key; it does not provide offline or canned chat answers. If no provider is available, the app reports that the assistant is unavailable rather than inventing a response.

### 4. Nepal Map and Species Distribution

The map uses Nepal's geographic boundary data, provincial and district layers, habitat markers, and mapped GBIF occurrence records. The current bundled map includes Nepal's 7 provinces, 75 districts, and 1,142 mapped occurrence points from a downloaded sample of 1,789 GBIF records.

Species-to-habitat relationships are evidence-labelled in `data/species_habitat_occurrence.json`:

- **Confirmed resident:** An established population is documented.
- **Confirmed occurrence:** A documented occurrence or sighting is available.
- **Corridor / surrounding habitat:** The area is part of a movement corridor or connected range; this does not automatically mean a separate resident population.
- **Historical:** Evidence is historical and is labelled as such.
- **Potential habitat (not confirmed):** A possible habitat, not confirmed presence.

When a species–habitat combination is not sufficiently verified, the project displays that limitation instead of treating the species as present. For example, the Bengal tiger's documented Nepal distribution is associated with the Terai protected areas listed in the research data, not with Sagarmatha National Park as a confirmed resident population.

### 5. Species and Habitat Explorers

The current research dataset covers six flagship species:

- Bengal Tiger (*Panthera tigris tigris*)
- Greater One-horned Rhinoceros (*Rhinoceros unicornis*)
- Asian Elephant (*Elephas maximus*)
- Red Panda (*Ailurus fulgens*)
- Snow Leopard (*Panthera uncia*)
- Gharial (*Gavialis gangeticus*)

It also includes thirteen protected areas:

1. Chitwan National Park
2. Bardia National Park
3. Parsa National Park
4. Banke National Park
5. Shuklaphanta National Park
6. Koshi Tappu Wildlife Reserve
7. Langtang National Park
8. Sagarmatha National Park
9. Makalu Barun National Park
10. Kanchenjunga Conservation Area
11. Annapurna Conservation Area
12. Manaslu Conservation Area
13. Shey Phoksundo National Park

Profiles include information such as conservation status, distribution, elevation, habitat characteristics, threats, and management context where the data is available.

### 6. Environmental Data and Reports

- Forest-loss and temperature evidence charts.
- Source and date labels for key datasets.
- Methodology and limitations pages.
- Downloadable reports in text, JSON, and CSV formats.
- A Discovery Board for saving selected habitat and wildlife references.

## How the Detector Works

The risk score is calculated by an explainable weighted ecological stress model. It is not generated by asking a language model to guess a score.

```text
Risk score =
    0.24 × Heat stress
  + 0.14 × Rainfall stress
  + 0.20 × Forest stress
  + 0.10 × Water stress
  + 0.10 × Elevation stress
  + 0.10 × Threat stress
  + 0.12 × Scenario intensity
```

| Classification | Score |
|---|---:|
| SAFE | Below 45 |
| WARNING | 45–69 |
| CRITICAL | 70 or above |

The model also applies additional ecological checks for selected hard limits and high-pressure combinations. These rules can raise a score when an important ecological constraint is exceeded.

### Typical workflow

1. Select one of the supported species.
2. Select a habitat and review the available distribution evidence.
3. Adjust scenario inputs such as temperature rise, rainfall change, forest loss, fire, flood, and encroachment.
4. Run the detector and review the score, status, and stress breakdown.
5. Open Alternative Finder to compare other habitats under the same scenario.
6. Use the AI assistant for an explanation, when an AI provider is configured.
7. Export a report for further review.

## AI Usage and Transparency

Wild Escape combines a local ecological calculation with API-based generative AI. These components have different responsibilities.

### AI inside the application

| Component | Technology / service | Purpose |
|---|---|---|
| Ecological risk calculation | Explainable JavaScript model in the client and Node.js server | Calculates the risk score from researched species and habitat inputs. Runs without an AI API key. |
| Detector explanation | External language-model APIs | Explains the already-calculated score, contributing factors, alternative rationale, actions, and uncertainty. It is instructed to use the supplied values rather than invent new scores. |
| Conservation Assistant | Groq, Google Gemini, NVIDIA NIM, and OpenRouter APIs | Answers text questions and supports image/video analysis where the selected provider has the required capability. |

Provider routing in the current code is:

- **Text:** Groq → Gemini → NVIDIA NIM → OpenRouter.
- **Images:** Gemini → OpenRouter → Groq vision.
- **Video:** Gemini only.

The exact model identifiers are configurable and may change as provider services evolve. The current defaults are documented in `server/src/assistant.js` and `server/.env.example`.

**The project does not train a foundation language model from scratch.** It uses pretrained models through external APIs and supplies them with relevant project context. The ecological score is calculated separately by the explainable detector; generative AI provides supporting interpretation, not the underlying numerical measurement.

### AI-assisted development

AI tools were also used to support parts of the project's research, planning, and development. The team reviewed and integrated the work into the project. Muse (Meta AI) is credited for research, planning, and coding assistance during development.

## Data Sources

Wild Escape uses public datasets and researched conservation references. The main sources include:

| Source | Used for |
|---|---|
| [Global Forest Watch](https://www.globalforestwatch.org/) | Tree-cover-loss datasets and related forest-change information. |
| [Our World in Data](https://ourworldindata.org/) | Temperature anomalies, forest statistics, and environmental indicators. |
| [GBIF](https://www.gbif.org/) | Downloaded species occurrence records for Nepal. |
| [NASA POWER](https://power.larc.nasa.gov/) | Climate data, including temperature and rainfall series for selected locations. |
| [Open-Meteo](https://open-meteo.com/) / ERA5 | Supporting climate data. |
| [FAO](https://www.fao.org/) | Forest-area statistics. |
| [IUCN Red List](https://www.iucnredlist.org/) | Species conservation status and assessment information. |
| Nepal DNPWC, WWF, NTNC, and UNESCO | Nepal wildlife, protected-area, and conservation research. |
| [geoBoundaries](https://www.geoboundaries.org/) | Nepal country, province, and district boundaries. |

Dataset details, date ranges, units, source links, and limitations are documented in:

- [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md)
- [`data/external/README_DATASETS.md`](data/external/README_DATASETS.md)
- [`data/species_habitat_occurrence.json`](data/species_habitat_occurrence.json)
- [`docs/IMAGE_CREDITS.md`](docs/IMAGE_CREDITS.md)

The project distinguishes **observed data**, **derived indicators**, and **scenario projections**. Tree-cover loss is not automatically equivalent to deforestation, GBIF records are not population estimates or live animal locations, and projected scenario outputs are not observations of the future.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, custom CSS |
| Backend | Node.js, Express |
| Database | Supabase (PostgreSQL) |
| AI integration | Groq, Google Gemini, NVIDIA NIM, OpenRouter |
| Mapping | Leaflet, OpenStreetMap, geoBoundaries, GBIF |
| Visualisation | Chart.js |
| Hosting configurations | Vercel, Render, Netlify |

## Architecture

```text
                         USER
                          │
                          ▼
                 React + Vite frontend
                   (client/ directory)
                          │
                     HTTP / JSON
                          │
                          ▼
                  Node.js + Express API
                   (server/ directory)
                    │       │       │
                    │       │       └── AI provider router
                    │       │           Groq / Gemini /
                    │       │           NVIDIA NIM / OpenRouter
                    │       │
                    │       └── Supabase (PostgreSQL)
                    │           reference data, pins,
                    │           prediction and chat metadata
                    │
                    └── Local data and model
                        CSV / JSON / GeoJSON
                        ecological risk calculation
```

The application can use the bundled data files when Supabase is not configured or is unreachable. In that case, database-dependent writes and features may be unavailable, but the app reports the database status instead of pretending that it is connected.

## Project Structure

```text
team-stallion-wild-escape/
├── client/                 # React + Vite application
│   ├── src/                 # App, detector, and client-side data
│   └── public/assets/       # Project photographs and static assets
├── server/                 # Express API and backend services
│   ├── src/                 # Detector, assistant, data, Supabase, API
│   └── tests/               # Node.js tests
├── data/                   # Species, habitats, research, and datasets
│   ├── external/            # Climate, forest, GBIF, and map datasets
│   └── daily/               # Latest refreshed data snapshot
├── supabase/               # Database schema and storage SQL
├── api/                    # Vercel serverless entry points
├── netlify/                # Netlify function configuration
├── scripts/                # Data update scripts
├── docs/                   # Research, methodology, deployment, and credits
├── model/                  # Experimental model training and metrics
├── backend/                # Legacy Python implementation/reference
├── frontend/               # Legacy frontend/reference files
├── package.json            # Root scripts
└── README.md
```

The standard application described in this README uses **`client/` and `server/`**. The `backend/` and `frontend/` directories are retained legacy/reference material and are not required for the normal Node.js startup commands below.

## Getting Started

### Requirements

- Node.js 20 or later recommended.
- npm (included with Node.js).
- Internet access for installing dependencies and using external APIs.
- API credentials only for the optional AI and Supabase-connected features.

### Option 1: Windows Quick Start

1. Download or clone the repository and extract it fully. Do not run the batch files from inside the ZIP preview.
2. Double-click `SETUP_KEYS.bat` to configure AI and Supabase credentials. You may press Enter to skip services you do not have credentials for.
3. Double-click `RUN_WILD_ESCAPE.bat`.
4. Open [http://localhost:5000](http://localhost:5000) if the browser does not open automatically.

Keep the terminal window open while using the local website. Close it with `Ctrl+C` when finished.

The habitat detector, map, charts, and alternative ranking use bundled data and do not require an AI key. The AI Assistant and AI-generated detector explanation require at least one working AI provider key.

### Option 2: Manual Installation

Clone the repository:

```bash
git clone https://github.com/r0b0t1cc2393-tech/team-stallion-wild-escape.git
cd team-stallion-wild-escape
```

Install root, server, and client dependencies:

```bash
npm install
npm install --prefix server
npm install --prefix client
```

Configure credentials (optional for the local detector, required for AI services and Supabase persistence):

```bash
npm run setup-keys
```

Build the frontend and start the server:

```bash
npm run build
npm start
```

Open [http://localhost:5000](http://localhost:5000).

### Development Mode

Run the frontend and backend with their development processes:

```bash
npm run dev
```

The Vite frontend runs at [http://localhost:5173](http://localhost:5173), while the API server uses port `5000` by default.

### Useful Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start frontend and backend in development mode. |
| `npm run build` | Build the React frontend. |
| `npm start` | Start the production Express server. |
| `npm test` | Run the Node.js server test suite. |
| `npm run setup-keys` | Configure API credentials through masked terminal prompts. |
| `npm run seed:supabase` | Manually seed an already-configured Supabase database. |
| `npm run update:daily` | Refresh supported daily data sources and the local data snapshot. |

## Environment Configuration

Credentials belong in `server/.env` or the hosting provider's server-side environment settings. Do not put secrets in frontend code.

| Variable | Purpose |
|---|---|
| `GROQ_API_KEY` | Groq text and supported vision requests. |
| `GEMINI_API_KEY` | Gemini text, image, and video requests. |
| `NVIDIA_API_KEY` | NVIDIA NIM text requests. |
| `OPENROUTER_API_KEY` | OpenRouter text and supported image requests. |
| `SUPABASE_URL` | Supabase project URL; the current project URL is preconfigured and can be overridden. |
| `SUPABASE_ANON_KEY` | Supabase public/anonymous key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase server-side privileged key. **Never expose this key publicly.** |
| `PORT` | Optional server port; defaults to `5000`. |

`SETUP_KEYS.bat` / `npm run setup-keys` writes the values to the git-ignored `server/.env` file. At least one working AI key is required for the Assistant. Gemini is required for video analysis. Supabase credentials enable database connectivity and server-side writes; without them, the app falls back to bundled data where supported.

### Supabase Setup

The repository includes `supabase/schema.sql` and `supabase/storage.sql`.

For a new Supabase project:

1. Create a Supabase project.
2. Open its SQL Editor and run `supabase/schema.sql`.
3. Add the project URL, anon key, and service-role key using the key setup script or server environment settings.
4. Start the server. The application attempts to seed empty reference tables when a service-role key is available. `npm run seed:supabase` is available for manual seeding.

The service-role key bypasses Row Level Security and must remain on the server. Never commit it to GitHub or share it in screenshots, chat, or documentation.

## API Overview

The Express backend exposes the following main endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Application and database health status. |
| `GET` | `/api/health/providers` | AI provider configuration and health checks. |
| `GET` | `/api/stats` | Environmental headline statistics. |
| `GET` | `/api/species` | Species profiles. |
| `GET` | `/api/habitats` | Protected-area and habitat profiles. |
| `GET` | `/api/datasets` | Dataset metadata and source information. |
| `GET` | `/api/map/:layer` | Country, province, district, and occurrence map layers. |
| `POST` | `/api/predict` | Calculate a habitat risk assessment and alternatives. |
| `POST` | `/api/compare` | Compare multiple environmental scenarios. |
| `POST` | `/api/report` | Generate a text, JSON, or CSV report. |
| `POST` | `/api/chat` | Ask the AI conservation assistant. |

For local health checks, open:

- [http://localhost:5000/api/health](http://localhost:5000/api/health)
- [http://localhost:5000/api/health/providers](http://localhost:5000/api/health/providers)

## Testing

Run the automated Node.js test suite from the project root:

```bash
npm test
```

The tests cover backend behaviour such as assistant provider routing and attachment handling, Supabase integration helpers, and related API logic. For the most accurate results, run the tests after installing dependencies and before deploying changes.

## Deployment

The repository includes configuration for:

- **Vercel:** `vercel.json` and `api/`.
- **Render:** `render.yaml`.
- **Netlify:** `netlify.toml` and `netlify/`.

Deployment instructions are available in:

- [`docs/DEPLOY_VERCEL.md`](docs/DEPLOY_VERCEL.md)
- [`docs/DEPLOY_PUBLIC.md`](docs/DEPLOY_PUBLIC.md)
- [`docs/DEPLOY_NETLIFY.md`](docs/DEPLOY_NETLIFY.md)

Set all required secrets in the hosting provider's server-side environment settings. GitHub repository secrets do not automatically become Vercel, Render, or Netlify environment variables. Serverless platforms may impose request-size and execution-time limits; use a full server deployment for larger video attachments.

## Limitations and Responsible Use

Wild Escape is an educational prototype and decision-support concept, not a validated ecological forecasting system or an official government alert service.

Current limitations include:

- Risk-model tolerances and some stress inputs are prototype parameters and require field validation with conservation experts.
- Habitat climate values may use station or grid proxies; authoritative park-wide climate normals are not available for every protected area.
- A scenario result is a **projection under user-selected assumptions**, not an observation of the future or a guaranteed forecast.
- Alternative match percentages are relative prototype rankings, not probabilities of survival or relocation.
- GBIF occurrence points represent recorded observations and sampling coverage, not live animal locations or population counts.
- Species-distribution evidence can be incomplete. The app labels uncertainty and does not treat an unverified location as confirmed presence.
- Some higher-resolution protected-area, land-cover, and district-level datasets are not yet integrated.
- The AI Assistant depends on external providers, network access, API availability, and configured credentials.
- Real-world conservation action must be based on field verification and expert assessment.

### Future Work

- Add more detailed satellite-derived land-cover and habitat-fragmentation layers.
- Integrate higher-resolution climate projections and protected-area boundaries.
- Improve corridor and landscape-connectivity analysis.
- Validate species and habitat parameters with field researchers and park authorities.
- Add seasonal monitoring and more frequent data updates.
- Expand Nepali-first tools for conservation teams and field use.

## Security and Privacy

- Keep all AI and Supabase secrets in `server/.env` or secure hosting environment variables.
- Never commit `.env` files, service-role keys, or private credentials.
- Supabase Row Level Security protects database access; privileged writes are performed by the backend.
- Uploaded attachments are sent to the selected external AI provider for processing. The application stores chat metadata, not the raw attachment files, in its chat-history table.
- Do not upload sensitive or confidential material to the AI assistant.
- Review provider privacy terms before using the assistant with non-public information.

## Team

**TEAM STALLION — United Academy**

| No. | Team member |
|---:|---|
| 1 | Abhinab Baskota |
| 2 | Prisam Bista |
| 3 | Eva Sah |
| 4 | Aayush Panthi |

## Acknowledgements and Credits

- **AI development assistance:** Muse (Meta AI) supported research, planning, and coding during project development.
- **AI services integrated into the application:** Groq, Google Gemini, NVIDIA NIM, and OpenRouter.
- **Data and research:** Global Forest Watch, Our World in Data, GBIF, NASA POWER, Open-Meteo / ERA5, FAO, IUCN Red List, Nepal DNPWC, WWF, NTNC, UNESCO, and geoBoundaries.
- **Technology:** React, Vite, Node.js, Express, Supabase, Leaflet, OpenStreetMap, and Chart.js.
- **Photography:** Real photographs sourced from Wikimedia Commons (unique real photo per species/habitat, no reuse — see docs/IMAGE_CREDITS.md). Individual authors, source pages, and licences are listed in [`docs/IMAGE_CREDITS.md`](docs/IMAGE_CREDITS.md). The project photographs are not AI-generated.

Please consult the referenced source files for attribution requirements and dataset-specific licences.

## License

No open-source license is currently included in this repository. Unless a license is added, please contact **Team Stallion** before reusing or redistributing the project. Third-party datasets, libraries, maps, and photographs remain subject to their respective licences and terms.

---

<div align="center">

**TEAM STALLION · UNITED ACADEMY · NEPAL**

*Understand the Risk. Discover the Refuge. Protect the Wild.*

</div>
