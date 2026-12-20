# Wild Escape — Research & Implementation Plan
Team Stallion | Himalayan White House Pre-Hackathon | Theme: AI for Climate Change
Topic: Wild Escape: Critical Habitat Detector & Alternative Finder
Date: 2026-12-20 | Status: PLAN ONLY — project build not started on Aayush's instruction

## 1. Confirmed decisions (Aayush)
- Team name: Stallion (members/roles still to confirm)
- Multi-species selector
- Nepal only
- Alternative = alternative habitat (not escape route)
- GitHub connected (r0b0t1cc2393-tech); create a new repo for all hackathon work
- Find public data
- No extra mentor instruction

## 2. Research findings

### Why Nepal, why now
- Nepal climbs from ~60 m Terai to 8,849 m Himalaya in under 200 km, so a small
  temperature rise moves a species' suitable zone uphill — and summit species
  run out of mountain. Climate impacts on wildlife include shifting suitable
  habitat along altitudinal gradients, more forest fire and floods, invasive
  species, habitat shrinkage and local extinction risk.
  Source: https://english.onlinekhabar.com/climate-change-impact-on-nepal-wildlife.html
- Nepal has 13 national parks, 1 wildlife reserve, 1 hunting reserve and
  6 conservation areas, covering about 23.39% of land; rhinos/tigers are in
  the Terai (Chitwan, Bardia), red pandas in hill/mountain forest, snow
  leopards higher still. Source: https://uncovernepal.com/insights/nepal-wildlife/
- Protected Planet (UNEP-WCMC / IUCN World Database on Protected Areas) lists
  49 total protected areas for Nepal — the authoritative boundary source for
  a production version. Source: https://www.protectedplanet.net/en/country/NPL
- Published modelling already shows the pattern we will demo: snow leopard
  suitable habitat in Nepal projected to shrink under future climate
  (about -14.57% by 2030 and -21.57% by 2050 in one cited study), and Asian
  elephant habitat in Nepal/India shifting under climate + human pressure.
  Source: https://english.onlinekhabar.com/climate-change-impact-on-nepal-wildlife.html

### Species shortlist (multi-species selector)
| Species | IUCN | Nepal habitat | Elevation guide |
|---|---|---|---|
| Bengal Tiger | Endangered | Chitwan, Bardia, Parsa, Banke, Shuklaphanta | Terai lowland |
| Greater One-horned Rhino | Vulnerable | Chitwan, Bardia, Parsa, Shuklaphanta | Floodplain grassland |
| Asian Elephant | Endangered | Terai forests, Bardia to Jhapa | Lowland forest/grassland |
| Red Panda | Endangered | Langtang to Kanchenjunga, temperate bamboo forest | ~2,200-4,300 m |
| Snow Leopard | Vulnerable | Himalaya above ~3,000 m | ~3,000-5,500 m |
| Gharial | Critically Endangered | Narayani, Rapti, Karnali, Babai rivers | Large rivers |
Sources: https://nebians.consica.com.np/app/syllabus/11/biology/unit-10/ ,
https://florafaunafun.com/mammals-of-nepal/

### Public data to use (name every source in README + slides — hackathon rule)
1. GBIF species occurrence records for Nepal (presence points per species).
   Example species page: https://www.gbif.org/species/113392444
   Nepal occurrence context: https://whatanimalliveswhere.com/animals-in/nepal
2. Protected Planet / WDPA protected-area boundaries for Nepal:
   https://www.protectedplanet.net/en/country/NPL
3. WorldClim 2.1 bioclimatic variables (temperature/rainfall surfaces,
   current + future) — standard input for habitat-suitability / species
   distribution models. Method background:
   https://onlinelibrary.wiley.com/doi/full/10.1002/ece3.8430
4. Curated Nepal habitat profiles (park, region, elevation, mean temperature,
   rainfall, forest cover, water, fire/flood/encroachment risk) compiled from
   public park/species sources above for the one-day prototype.
5. Upgrade path after hackathon: NASA FIRMS fire hotspots, Nepal DHM weather,
   ICIMOD land-cover, real ranger reports.

### Honest data limit (say this to judges before they ask)
One-day prototype = curated public profiles + climate-scenario data, clearly
labelled. It is a decision-support prototype, not an official ranger alert.
Production version replaces curated profiles with GBIF + WorldClim + WDPA
raster layers and validates against known species presence.

## 3. Working mechanism (final)
One user, one dataset, one AI part, one screen (per info-session PDF).

User: ranger / conservation team / community near a protected area.
1. Select species (6-species selector) and current Nepal habitat.
2. Set climate scenario sliders: temperature rise (0 to +4 C), rainfall
   change (-50% to +30%), forest loss (0-60%), plus fire / flood /
   encroachment risk.
3. AI detector: model trained on species x habitat x scenario data predicts
   SAFE / WARNING / CRITICAL with a 0-100 risk score and top reasons
   (heat stress, rain stress, forest stress, water stress, elevation stress).
4. Alternative Finder: same model scores every other Nepal habitat for that
   species under the same climate scenario and ranks the best alternative
   habitats, marking "known presence" vs "potential habitat", with why.
5. Demo moment: Red Panda in Langtang, push +3 C / -30% rain / 40% forest
   loss -> CRITICAL live -> app recommends the best alternative habitat.

## 4. Implementation plan (when Aayush says build)

### Phase 0 — Repo + setup (30 min)
- Public GitHub repo: team-stallion-wild-escape (README, data/, model/,
  docs/, index.html). Upload every 45 minutes. No passwords/API keys.
- Confirm team roles: Leader / Researcher / Coder / Presenter.

### Phase 1 — Data (45 min)
- data/nepal_habitats.csv: 13 habitats (6 Terai, 7 Himalaya/conservation).
- data/species_profiles.csv: 6 species, temperature/elevation/rain/forest/
  water needs, heat sensitivity, known habitats.
- docs/DATA_SOURCES.md: every source + link + prototype limit.

### Phase 2 — AI model (60 min)
- Generate scenario dataset: species x plausible habitat x random climate
  scenario, labelled SAFE/WARNING/CRITICAL from ecological stress features.
- Train decision-tree classifier (pure Python, zero dependencies so judges
  can run it anywhere): model/train_model.py -> data/habitat_scenarios.csv
  + model/model_metrics.json (rows, accuracy, label counts).
- Sanity demos must pass: Red Panda/Langtang extreme = CRITICAL,
  Tiger/Chitwan mild = SAFE, Snow Leopard/Annapurna +4 C = CRITICAL.

### Phase 3 — Web app, one screen (90 min)
- index.html single file, works offline from laptop (demo safety).
- Species + habitat selectors, climate sliders, risk gauge, reasons,
  ranked alternative-habitat cards, Nepal habitat map dots.
- Same scoring logic as Python model so app and model agree.
- Test every species/habitat/slider path before delivery; no fake live data.

### Phase 4 — README + slides + pitch (45 min)
- README: team, problem, what it does, how to run, data sources, AI tools used.
- Slides: problem -> who -> demo -> AI/data -> impact -> next steps.
- 3-min pitch script + 3-min demo script + likely judge Q&A.

### Phase 5 — Freeze + submit (16:30-16:50 hard stop)
- 16:30 stop new features, test/fix only.
- Push final code+data+README to GitHub, open repo link on a teammate laptop
  / private window to verify, put team name + GitHub link in Drive folder
  by 16:50. Slides + demo stay on laptop.

## 5. Judging map
- Problem & impact: Nepal species losing habitat uphill/under flood-fire;
  rangers get early warning + where to protect next.
- Innovation: detector + alternative finder together, multi-species, Nepal-only.
- Technical & AI: trained classifier, scenario dataset, explainable reasons,
  alternative ranking — all in GitHub with data.
- Presentation: one live CRITICAL moment, one real example, honest limits.

## 6. Risks + fixes
- GitHub app cannot create repo (403) -> create repo in browser, then select
  it for Muse access; build locally meanwhile, push after.
- No internet at demo -> single-file offline app, no API key, no login.
- Judges challenge data -> curated-prototype label + GBIF/WorldClim/WDPA
  upgrade path ready in README.
- Time overrun -> one screen only; map/slides cut before core detector.
