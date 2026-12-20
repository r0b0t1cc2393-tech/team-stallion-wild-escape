# Wild Escape — Backend & AI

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


Team Stallion · Himalayan White House Pre-Hackathon · AI for Climate Change.
Zero-dependency Python 3 stdlib backend. No pip install needed for the demo.
The approved Google Stitch frontend is implemented against these APIs. Backend CSP allows `frame-src https://www.google.com` for the keyless Google Maps embed on the Map page (no Google API key anywhere) and Google Fonts with system-font offline fallback.

## Run

```bash
python3 backend/app.py
# open http://localhost:8000
```

Optional port: `PORT=8765 python3 backend/app.py`.

## API keys — one safe command on the demo laptop

Keys live **only** in the backend environment / repo-root `.env` on the demo
laptop. They are never in the frontend, never returned by any API, never
logged, and never committed to GitHub. Nobody pastes a real key into chat.

```bash
python3 backend/setup_keys.py
```

That prompts with masked input (no echo) for Groq, Gemini, NVIDIA NIM and
OpenRouter keys, writes repo-root `.env` with restricted permissions where
supported, and confirms only provider **names** configured. Press Enter to
skip a provider or keep an existing key; safe to re-run.
Check without changing anything: `python3 backend/setup_keys.py --check`.
The backend auto-loads `.env` at startup. `.env` is in `.gitignore`;
`.env.example` contains placeholders only. Detector AI and the offline
assistant work fully with **no key at all**.

Provider order (confirmed by Aayush): **Groq → Gemini → NVIDIA NIM →
OpenRouter → Offline grounded assistant**. On 429 / 5xx / timeout / network
error the backend cools that provider down (default 120 s,
`LLM_COOLDOWN_SECONDS`) and tries the next; timeout default 20 s
(`LLM_TIMEOUT_SECONDS`). Models are configurable via `GROQ_MODEL`,
`GEMINI_MODEL`, `NVIDIA_MODEL`, `OPENROUTER_MODEL` with free-tier defaults.
Responses include the provider name and an `offline` flag, never a key.
Groq / NVIDIA NIM / OpenRouter share the OpenAI-compatible code path;
Gemini has a small adapter. Chat is rate-limited per IP
(`CHAT_RATE_LIMIT_PER_MINUTE`, default 30).

## Architecture

| File | Responsibility |
|---|---|
| `backend/app.py` | HTTP server, routing, static frontend serving, security headers, body-size limit, chat rate limit, JSON error shape |
| `backend/config.py` | Env/.env loading, provider specs/order, public provider booleans (never values) |
| `backend/data_service.py` | Computes stats/charts from `data/external/` real datasets; species/habitat profiles; map GeoJSON; dataset metadata |
| `backend/detector.py` | Detector AI: stress model, formula, hard limits, ecological squeeze, alternatives, compare |
| `backend/providers.py` | LLM router with timeouts + cooldown, OpenAI-compatible + Gemini adapters |
| `backend/assistant.py` | Grounded assistant: retrieval, bilingual (English / Roman Nepali / Devanagari), offline answers, system prompt |
| `backend/build_knowledge.py` | Regenerates `backend/assistant_knowledge.json` (49 chunks) from real project data |
| `backend/report.py` | Ranger report text / JSON / CSV from prediction state |
| `backend/setup_keys.py` | Masked one-step key setup writing gitignored `.env` |
| `backend/eval_assistant.py` + `assistant_eval.json` | 31-question assistant evaluation (EN + Roman Nepali + Devanagari) |
| `backend/tests/test_backend.py` | 12 stdlib unittests booting the real server |

## Endpoints

| Method | Endpoint | Returns |
|---|---|---|
| GET | `/api/health` | status, version, detector/assistant ready, provider names/booleans only, dataset counts |
| GET | `/api/stats` | Computed real stats + sources (forest loss 52,133 ha 2001–2024, agriculture 23,320 ha, wildfire 4,845 ha, anomaly +0.87 °C 2024, forest share 43.71% 2025, 1,142 GBIF points, 75 districts, correlations) |
| GET | `/api/species` | 6 species profiles (prototype-labelled) + GBIF record counts |
| GET | `/api/habitats` | 13 Nepal habitat profiles (prototype-labelled) |
| GET | `/api/datasets` | Metadata per dataset: publisher, period, coverage, units, limitations, source, status |
| GET | `/api/charts/forest-loss` | Annual total/agriculture/wildfire ha 2001–2024, 2009 peak |
| GET | `/api/charts/temperature` | Temperature anomaly 1940–2025 + forest share + CO₂ series |
| GET | `/api/charts/climate?place=sagarmatha` | NASA POWER annual temp/rain per place + trend per decade |
| GET | `/api/map/country` · `/provinces` · `/districts` | Real geoBoundaries Nepal GeoJSON (1 / 7 / 75 features) |
| GET | `/api/map/occurrences?species=Red%20Panda&limit=2000` | Real GBIF points GeoJSON (1,142 total, capped, caveated) |
| POST | `/api/predict` | `{species, habitat, temp_rise, rain_change, forest_loss, fire, flood, encroachment}` → status, risk, 7-stress breakdown, future vs current, reasons, ranger actions, alternatives, disclaimers. Strict range validation |
| POST | `/api/compare` | Current vs alternative habitat comparison table + summary |
| POST | `/api/report` | `{...prediction fields, format: text\|json\|csv}` → downloadable filename/content |
| POST | `/api/chat` | `{question, context, history}` → `{answer, provider, offline, language, sources}` |

Errors use `{"error": {"code", "message", "field"}}`. Static serving is
confined to `frontend/` (path traversal and dotfiles blocked) with CSP and
other security headers. Request bodies are capped at 64 KB.

## Detector AI vs Assistant AI (honest judge explanation)

- **Detector AI model through external API**: grounded ecological stress score computed from actual data (formula below), then external AI API analysis explains only supplied values (summary, drivers, refuge rationale, ranger actions, uncertainty). Formula:
  `risk = 0.24·heat + 0.14·rain + 0.20·forest + 0.10·water +
  0.10·elevation + 0.10·threats + 0.12·scenario`; SAFE <45, WARNING
  45–<70, CRITICAL ≥70, plus hard ecological limits and the ecological
  squeeze rule. AI analysis needs a configured AI API key (same keys as Assistant); score is numerically identical in
  `backend/detector.py` and `frontend/js/detector.js` (verified on 6 cases).
  A pure-Python decision tree trained on 2,280 model training
  scenarios generated from actual researched species/habitat profile
  ranges (`model/train_model.py`; not observed ecological data) reaches
  91.89% test accuracy at
  reproducing the prototype labelling — that is **not** field-validated
  ecological accuracy, and we say so.
- **Assistant AI** is a pretrained LLM via the provider router, **grounded**
  by retrieval over a knowledge base generated from real project data
  (species/habitats, computed forest/climate facts, dataset metadata,
  methodology, demo, limitations). It is **not fine-tuned** and no LLM was
  trained from zero — grounding + retrieval + evaluation is the honest
  one-day method. With no key, the same retrieval composes offline answers.
- **Bilingual:** the assistant detects English, Roman Nepali
  ("red panda kina critical cha?") and Devanagari Nepali, and answers in the
  same language/script, keeping source labels clear. Offline core intents
  (why critical, alternatives, forest loss, warming, methodology, ranger
  actions, species) are answered in all three.

Demo calibration (labelled scenario-projection demo, based on actual researched inputs): Red Panda + Langtang,
+3 °C / −30% rain / 40% forest loss / fire 10 / encroachment 10 →
**CRITICAL 72/100**; top alternative **Makalu Barun 89% match, SAFE**,
then Sagarmatha, Kanchenjunga, Annapurna.

## Real data, labels, limits

Headline stats/charts are computed at startup from downloaded files in
`data/external/` (GFW/OWID forest loss, FAO forest share, OWID anomaly/CO₂,
GBIF occurrences, geoBoundaries maps, NASA POWER points annualised with
least-squares trends: Sagarmatha +0.22 °C/decade, Kanchenjunga +0.20).
Every response labels **Observed dataset / Derived indicator /
Climate scenario projection** (projected from actual researched
inputs, never presented as an observed future). Curated species/habitat profiles are
prototype model inputs, not real-time measurements. GBIF records are not
population size or real-time locations. Tree cover loss ≠ deforestation.
Match ≠ survival probability. Pending (shown unavailable, never invented):
WDPA protected-area boundaries, ICIMOD land cover, WorldClim surfaces,
district-level GFW loss (needs free GFW API key).

## Tests & evaluation (run 2026-12-20)

```bash
python3 -m unittest discover -s backend/tests -v   # 12 tests, OK
python3 backend/eval_assistant.py                  # 31/31 (100%) offline
python3 backend/build_knowledge.py                 # 49 knowledge chunks
python3 model/train_model.py                       # 91.89% prototype test accuracy
python3 backend/setup_keys.py --check              # provider names only
```

Tests cover health/no-key-reveal, computed stats, counts, charts, demo
72/86, validation errors, compare/report formats, offline + bilingual
chat, map GeoJSON + occurrence bounds inside Nepal, static traversal
blocking, repo-wide secret-pattern scan (clean, excluding `.env`), and
setup-script permissions. A live curl smoke test (health, predict, Roman
Nepali chat, home, districts) also passed.
