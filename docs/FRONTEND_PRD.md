# Wild Escape — Frontend PRD (saved summary, 2026-12-20)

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


Full PRD text was provided by Aayush in chat on 2026-12-20 12:38 NPT (21 sections). This file records the binding requirements for implementation after he approves the Google Stitch design. Do not implement the new UI until he approves the Stitch design.

## Product
Wild Escape — Critical Habitat Detector & Alternative Finder for Nepal. Team Stallion, Himalayan White House Pre-Hackathon, AI for Climate Change. Responsive web app, HTML5/CSS3/vanilla JS, Python stdlib backend. Users: rangers, conservationists, researchers, park teams, students, judges.
Journey: pick species (e.g. Red Panda) + habitat (Langtang) + climate scenario (+3C, -30% rain, 40% forest loss, fire/flood/encroachment) -> Detector SAFE/WARNING/CRITICAL (demo CRITICAL 72/100) -> Alternative Finder (demo Makalu Barun 89% SAFE) -> map/charts/board update -> Assistant explains -> ranger report download. Must feel connected, not unrelated widgets.
Tagline: Understand the Risk. Discover the Refuge. Protect the Wild.

## Design system
Himalayan Editorial + Santorini-inspired + scientific dashboard, nature-first, human-designed, no generic AI SaaS look (no purple gradients, glow borders, glassmorphism everywhere, identical cards, emoji overload).
Colors: canvas #FAF6EF, surface #FFFFFF, navy #103A5C, Aegean #1B6FA8, sky #7FC3E8, forest #426B50, moss #82977A, gold #F4B942, pink #D94F7A (limited), text #263746, muted #78838B, border #E9E4DB. Risk: SAFE #347A58, WARNING #D99A32, CRITICAL #C94C4C (status only, always with text).
Fonts: DM Serif Display/Playfair (display), Inter/Manrope (UI), Caveat sparingly. clamp() responsive type. 8px spacing, max ~1500px, varied radii 8/14/20/24-28, subtle shadows.

## Libraries (selective, vendored, pinned, fallbacks, licenses credited)
Bootstrap 5 (grid/forms foundation, customized), Lucide icons, Leaflet map, Chart.js. Patterns only from shadcn/Mantine/Radix/Material/DaisyUI/Flowbite — no React libs in vanilla app, no duplicated-purpose libs.

## Screens (left rail desktop, bottom nav mobile; no empty pages)
Nav: Home, Detector, Map, Discovery Board, Species, Habitats, Assistant, Methodology + search (Ctrl/Cmd+K), theme toggle, help, profile.
1. Home #/home: editorial welcome, search, Langtang photo hero (organic, white frame, weather chip, annotation), conservation insight w/ source, 4 evidence stats (animated counters, real data, occurrence != population), quick detector, popular habitats (varied cards), 6-species carousel, latest insights, board/methodology/datasets/roadmap/Team Stallion/footer sources.
2. Detector #/detector (critical): 3-part workspace inputs/map+evidence/result+alternatives; searchable species (photo, scientific name, temp/elevation, min rain/forest) and habitat (region, elevation, climate, forest, water, fire/flood; map sync); sliders temp 0..+4C, rain -50..+20%, forest loss 0-60%, fire/flood/encroachment 0-50% with values/units/explanations/keyboard; presets Current/Moderate/Severe/Custom; Analyze Habitat w/ validation+loading; risk ring + score, future vs current temp/rain/forest, 7 stress bars from real output, ranger actions (not official instructions).
3. Alternatives: top 4 ranked, calculated not hardcoded; photo, match %, status, region, elevation, area, known badge, explanation, Compare + View on map; match != survival probability disclaimer; comparison table w/ difference column.
4. Map #/map (critical): Leaflet, district boundaries, risk habitat markers, GBIF points, legend, layers, search, zoom/reset, popups, sidebar details, SVG/tile fallbacks. GBIF points are records, not real-time locations.
5. Species #/species: 6 profiles + detail (requirements, sensitivity, known habitats, detector launch, datasets, related; sourced conservation status).
6. Habitats #/habitats: 13 profiles, search/filters/sort, detail fields, prototype-input disclaimer.
7. Board #/board: Pinterest masonry, variable heights, filters/search, hover Save, localStorage persistence + count, no fake social.
8. Assistant #/assistant: chat, suggested questions, prediction context, provider status + Test API keys button; POST /api/chat only (text + one image/video attachment), no keys in frontend; API-only, no offline answers — honest error if no key works; text router Groq -> Gemini -> NVIDIA NIM -> OpenRouter, image Gemini -> Groq -> OpenRouter, video Gemini only; no invented facts.
9. Methodology #/methodology: detector + formula risk=0.24heat+0.14rain+0.20forest+0.10water+0.10elevation+0.10threats+0.12scenario; SAFE<45, WARNING 45-<70, CRITICAL>=70; hard limits/squeeze; alternative method; dataset cards GFW/OWID, GBIF, NASA POWER, ERA5/Open-Meteo, geoBoundaries, FAO (+WDPA/ICIMOD/WorldClim per section 21); limitations, roadmap.
10. Reports: text/JSON/CSV download + print handout from same prediction state, with sources + prototype disclaimer.

## Global / technical
Command palette Ctrl/Cmd+K keyboard-accessible; toasts; light/dark theme (deep forest/navy dark, persisted); subtle motion (reveal, counters, typewriter, ticker, carousel) respecting prefers-reduced-motion. Responsive breakpoints >=1400 / 1180-1399 / 920-1179 / 680-919 / 460-679 / <460; mobile intentionally single-column, no horizontal overflow.
Structure: frontend/index.html, assets/images/{species,habitats,hero,team,illustrations}, css/{tokens,base,layout,components,library-patterns,pages,utilities,forms,animations,theme,motion,santorini,pinterest,responsive,print}.css, js/{data,detector,map,charts,chat,report,ui,app,motion,santorini}.js, vendor/{bootstrap,leaflet,chartjs,lucide}; backend/app.py; data CSVs + external/.
Central state in app.js (species, habitat, scenario, result, alternatives, savedPins, theme); single source of truth; debounced updates; localStorage only theme/pins/last selections — never keys.
API same-origin: GET /api/health, /api/stats, /api/species, /api/habitats; POST /api/predict {species,habitat,temp_rise,rain_change,forest_loss,fire,flood,encroachment}, POST /api/chat. Validate, honest errors, frontend offline detector numerically consistent with backend (test demo + validation cases).
Charts (Chart.js, titled, units, tooltips, mobile-readable, fallback): forest loss 2001-2024 ha highlight 2009 peak; temperature anomaly zero baseline; stress bars; habitat comparison. (+ rainfall/occurrence per section 21.)
Accessibility WCAG 2.2 AA practices; performance: lazy images, no layout shift, destroy old charts, usable if tiles fail. Error/fallback states for backend/predict/map/charts/chat/storage/report — never fabricate success. Security: no keys in frontend/storage/logs, escape chat HTML, .env out of git.

## Real data mandate (section 21 — mandatory)
Real traceable datasets only; no hardcoded demo stats or fabricated values. Sources: GFW forest loss, FAO forest cover, GBIF occurrence, NASA POWER + ERA5 climate, geoBoundaries, WDPA protected areas, ICIMOD land cover, WorldClim/CMIP6 projections. Document version/resolution/dates/limitations; raw vs processed separate; metadata per dataset. Stats/charts/map/detector populated from backend/data layer with source+period+unit near visualization. Distinguish observed / derived / projection / user scenario / prototype assumption; scenario never described as measured. No random species points; honest "Data currently unavailable for this location" / "Prototype estimate — not a verified field measurement" / "Climate scenario projection based on actual data" labels (projected, never an observed future). Demo Mode (Red Panda/Langtang 72, Makalu 89%) clearly separated from Real Data Mode and not a validated forecast. Validate missing values, coordinates, units, duplicates, taxonomy; occurrence record != viable population; outputs are model suitability/stress, not migration/survival predictions.
Honesty caveats near data: prototype profiles not real-time measurements; GBIF != population; tree cover loss != deforestation automatically; correlation != causation; match != survival probability; not an official alert system.

## Acceptance
Design system consistent, distinctive, responsive; species/habitat/sliders/presets work; demo result correct; alternatives dynamic; comparison/map/board/theme work; chat+provider status+honest no-key error; reports download/print; no JS errors, no broken nav, no duplicated state, no exposed keys, frontend/backend consistency, graceful failures, reduced motion, keyboard access. Every control works, every chart/map uses real project data, detector demo flow works without AI keys; Assistant requires a working provider key.
