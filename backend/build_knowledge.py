"""Build the assistant knowledge base from real project data.

Run:  python3 backend/build_knowledge.py
Writes backend/assistant_knowledge.json.  This is the assistant's
"training" data: grounded facts with source attribution per chunk,
regenerated from the datasets/profiles instead of hand-typed numbers.
No LLM fine-tuning is claimed anywhere.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from config import BACKEND_DIR  # noqa: E402
from data_service import DATA  # noqa: E402
from detector import predict_with_alternatives  # noqa: E402

OUTPUT = os.path.join(BACKEND_DIR, "assistant_knowledge.json")
DEMO_SCENARIO = {"temp_rise": 3, "rain_change": -30, "forest_loss": 40,
                 "fire": 10, "flood": 0, "encroachment": 10}


def _chunk(chunk_id, title, tags, text, source, label):
    return {"id": chunk_id, "title": title, "tags": tags, "text": text,
            "source": source, "label": label}


def build():
    stats = DATA.stats()["computed"]
    forest = stats["tree_cover_loss"]
    anomaly = stats["temperature_anomaly"]
    share = stats["forest_share"]
    corr = stats["correlations_2001_2024"]
    demo = predict_with_alternatives("Red Panda", "Langtang National Park", DEMO_SCENARIO)
    top_alt = demo["alternatives"][0]
    chunks = []

    chunks.append(_chunk(
        "project_overview", "What Wild Escape is",
        ["wild escape", "project", "team stallion", "hackathon", "purpose", "what is"],
        "Wild Escape is Team Stallion's Critical Habitat Detector and Alternative Finder for Nepal, "
        "built for the Himalayan White House Pre-Hackathon on the theme AI for Climate Change. "
        "A user selects one of 6 species and one of 13 Nepal habitats, sets a climate scenario, "
        "and the Detector AI returns SAFE, WARNING or CRITICAL with a 0-100 risk score, stress "
        "reasons, ranked alternative habitats, map and chart evidence, ranger actions and a "
        "downloadable report. Tagline: Understand the Risk. Discover the Refuge. Protect the Wild.",
        "docs/FRONTEND_PRD.md", "Project description"))

    chunks.append(_chunk(
        "two_ais", "Detector AI vs Assistant AI",
        ["two ai", "detector ai", "assistant ai", "trained", "training", "fine tuning", "model"],
        "Wild Escape has two different AI parts. The Detector AI is our offline ecological stress "
        "model: it scores habitat risk from heat, rainfall, forest, water, elevation, threats and "
        "scenario intensity per species sensitivity, needs no API key, and a pure-Python decision "
        "tree trained on prototype scenarios is in model/train_model.py. The Assistant AI is a "
        "pretrained LLM reached through a backend provider router, grounded by retrieval over this "
        "knowledge base built from real project data. The assistant is not fine-tuned and no LLM "
        "was trained from zero; grounding plus retrieval is the honest hackathon method.",
        "docs/AI_ASSISTANT_PLAN.md; model/model_metrics.json", "Project description"))

    chunks.append(_chunk(
        "methodology_formula", "Detector formula and thresholds",
        ["formula", "methodology", "risk score", "calculate", "weights", "threshold", "safe warning critical"],
        "Detector formula: risk = 0.24 x heat + 0.14 x rain + 0.20 x forest + 0.10 x water + "
        "0.10 x elevation + 0.10 x threats + 0.12 x scenario intensity. Each stress is 0-100. "
        "SAFE is risk below 45, WARNING is 45 to below 70, CRITICAL is 70 or above. Hard "
        "ecological limits apply: if future temperature exceeds the species maximum by over 2 "
        "degrees C or elevation mismatch is extreme, risk is at least 76. The ecological squeeze "
        "rule sets risk at least 72 when forest stress is over 55, scenario intensity over 50, "
        "and the species is heat-sensitive (sensitivity at least 1.4).",
        "docs/FRONTEND_PRD.md section 6.9; backend/detector.py", "Prototype model method"))

    chunks.append(_chunk(
        "alternative_method", "Alternative Finder and match score",
        ["alternative", "finder", "match", "ranking", "where", "move", "refuge"],
        "The Alternative Finder runs the same detector for the same species in every other Nepal "
        "habitat under the same climate scenario. Match = 100 - risk score, plus 8 for a known "
        "habitat and plus 5 when elevation fits the species range, capped at 98. The top four are "
        "ranked. Match score is a prototype suitability ranking derived from ecological risk and "
        "habitat compatibility; it is not a validated probability of species survival, and it is "
        "different from risk score: risk measures stress in one habitat, match ranks alternatives.",
        "backend/detector.py", "Prototype model method"))

    chunks.append(_chunk(
        "demo_scenario", "Calibrated demo scenario",
        ["demo", "langtang critical", "72", "makalu", "86", "red panda langtang"],
        f"Demo scenario (labelled demo, simulated not observed): Red Panda in Langtang National "
        f"Park with +3°C, -30% rainfall, 40% forest loss, fire +10 and encroachment +10 gives "
        f"{demo['status']} risk {demo['risk_score']}/100. Future conditions are "
        f"{demo['future_temp_c']}°C, {demo['future_rain_mm']} mm rainfall and "
        f"{demo['future_forest_pct']}% forest cover from the prototype profile. The top "
        f"alternative is {top_alt['habitat']} with {top_alt['match_pct']}% match and "
        f"{top_alt['status']} status, followed by "
        + ", ".join(a["habitat"] for a in demo["alternatives"][1:])
        + ". The ecological squeeze rule applies because forest falls far below the red panda "
        "minimum under a strong scenario for a heat-sensitive species.",
        "backend/detector.py demo calibration", "Simulated demo scenario"))

    chunks.append(_chunk(
        "forest_loss", "Nepal tree cover loss",
        ["forest loss", "deforestation", "tree cover", "agriculture", "wildfire", "hectares"],
        f"Nepal lost {forest['total_ha_2001_2024']:,} hectares of tree cover from 2001 to 2024. "
        f"Agriculture drove {forest['agriculture_ha_2001_2024']:,} ha and wildfire "
        f"{forest['wildfire_ha_2001_2024']:,} ha. The peak year was {forest['peak_year']} with "
        f"{forest['peak_ha']:,} ha, and 2024 loss was {forest['loss_2024_ha']:,} ha. Tree cover "
        "loss is not automatically deforestation because it includes fire, harvest and natural "
        "disturbance.",
        "Global Forest Watch (2025) via Our World in Data", "Observed dataset"))

    chunks.append(_chunk(
        "forest_share", "Nepal forest share recovery",
        ["forest share", "forest area", "fao", "recovering", "43.71"],
        f"Nepal's forest share rose from {share['pct_1990']}% of land area in 1990 to "
        f"{share['pct_2025']}% in 2025. The national share is recovering, so local habitat loss "
        "can be hidden by the national average; that is why a habitat-level detector is needed.",
        "FAO Global Forest Resources Assessment via Our World in Data / World Bank",
        "Observed dataset"))

    chunks.append(_chunk(
        "warming", "Nepal warming and CO2",
        ["warming", "temperature anomaly", "climate change", "co2", "emissions", "hotter"],
        f"Nepal's temperature anomaly rose from {anomaly['c_2001']}°C in 2001 to "
        f"+{anomaly['c_2024']}°C in 2024 and +{anomaly['c_2025']}°C in 2025. Nepal CO2 emissions "
        f"were about {stats['co2']['mt_2025']} million tonnes in 2025. Mountain warming differs "
        "by place in NASA POWER data: Sagarmatha about +0.22°C per decade and Kanchenjunga about "
        "+0.20°C per decade, while some Terai points warm slower. A user-selected +3°C scenario "
        "is a simulation, not a measured temperature increase.",
        "Our World in Data; NASA POWER monthly points 1981-2025", "Observed dataset"))

    chunks.append(_chunk(
        "correlation", "Forest loss and climate correlation",
        ["correlation", "fire hotter years", "r 0.49", "causation"],
        f"Computed from the downloaded series for 2001-2024: temperature anomaly vs wildfire-driven "
        f"tree loss correlation r = {corr['temp_anomaly_vs_wildfire_loss_r']} (moderate), while "
        f"temperature anomaly vs total tree loss r = {corr['temp_anomaly_vs_total_loss_r']} "
        "(weak), because agriculture is the larger total-loss driver. Correlation does not prove "
        "causation.",
        "Wild Escape computed analysis of GFW/OWID series", "Derived indicator"))

    for species in DATA.species:
        chunks.append(_chunk(
            "species_" + species["species"].lower().replace(" ", "_"),
            species["species"],
            [species["species"].lower(), species["scientific_name"].lower(),
             species["species"].split()[-1].lower()],
            f"{species['species']} ({species['scientific_name']}), IUCN status in profile: "
            f"{species['iucn_status']}. {species.get('description', '')} Prototype requirements: "
            f"temperature {species['temp_min_c']:g}-{species['temp_max_c']:g}°C, elevation "
            f"{species['elev_min_m']:,.0f}-{species['elev_max_m']:,.0f} m, minimum rainfall "
            f"{species['rain_min_mm']:g} mm, minimum forest cover {species['forest_min_pct']:g}%, "
            f"water need {species['water_need']:g}/100, heat sensitivity "
            f"{species['heat_sensitivity']:g}. Known habitats: "
            f"{', '.join(species['known_habitats'])}. Main threats: "
            f"{species.get('main_threats', '')} GBIF holds {species['gbif_nepal_records']} Nepal "
            "occurrence records for this species in our download; occurrence records are not "
            f"population size. Conservation action: {species.get('conservation_action', '')}",
            "data/species_profiles.csv (prototype profile); GBIF occurrence summary",
            "Prototype estimate + observed records"))

    for habitat in DATA.habitats:
        chunks.append(_chunk(
            "habitat_" + habitat["habitat"].lower().replace(" ", "_"),
            habitat["habitat"],
            [habitat["habitat"].lower(), habitat["habitat"].split()[0].lower(),
             habitat["region"].lower()],
            f"{habitat['habitat']} is in {habitat['region']} at {habitat['lat']}, {habitat['lon']}, "
            f"elevation {habitat['elevation_m']:g} m, area {habitat['area_km2']:g} km2. Prototype "
            f"profile: mean temperature {habitat['mean_temp_c']:g}°C, rainfall "
            f"{habitat['rainfall_mm']:g} mm, forest cover {habitat['forest_cover_pct']:g}%, water "
            f"score {habitat['water_score']:g}/100, fire risk {habitat['fire_risk']:g}, flood risk "
            f"{habitat['flood_risk']:g}, encroachment {habitat['encroachment']:g} (prototype scores "
            "0-100, not official real-time measurements).",
            "data/nepal_habitats.csv (prototype profile)", "Prototype estimate"))

    for dataset in DATA.datasets():
        chunks.append(_chunk(
            "dataset_" + dataset["id"], dataset["name"],
            ["dataset", "data source", dataset["publisher"].lower(), dataset["id"].replace("_", " ")],
            f"{dataset['name']} by {dataset['publisher']}. Period: {dataset['period']}. Coverage: "
            f"{dataset['coverage']}. Units: {dataset['units']}. Status: {dataset['status']}. "
            f"Limitations: {dataset['limitations']}",
            dataset["source"], dataset["label"]))

    nasa = DATA.climate_chart()["places"]
    for place, info in nasa.items():
        chunks.append(_chunk(
            "nasa_" + place, f"NASA POWER {info['label']}",
            ["nasa power", place.replace("_", " "), "climate trend", "rainfall trend"],
            f"NASA POWER point {info['label']} ({info['period'][0]}-{info['period'][1]}): warming "
            f"trend {info['warming_c_per_decade']}°C per decade and rainfall trend "
            f"{info['rain_change_mm_per_decade']} mm per decade, annualised by Wild Escape from "
            "monthly T2M and PRECTOTCORR. Grid-point values represent the downloaded point, not a "
            "whole national park.",
            "NASA POWER monthly downloads", "Observed/reanalysis dataset"))

    chunks.append(_chunk(
        "map_data", "Nepal map data",
        ["map", "district", "province", "boundary", "occurrence points", "leaflet"],
        f"The map uses real Nepal geography: geoBoundaries country, "
        f"{stats['geography']['provinces']} provinces and {stats['geography']['districts']} "
        f"districts, plus {stats['gbif']['map_points']:,} real GBIF occurrence points for the six "
        "species (sample capped at 300 per species) and 13 habitat markers coloured by current "
        "risk. The Nepal outline is not redrawn or invented. GBIF points are records, not "
        "real-time animal locations.",
        "geoBoundaries gbOpen Nepal; GBIF", "Observed geographic data"))

    chunks.append(_chunk(
        "ranger_actions", "Ranger actions by status",
        ["ranger", "action", "what should", "protect", "patrol", "recommendation"],
        "Ranger actions depend on status and are prototype guidance, not official government "
        "instructions. CRITICAL: alert the ranger team, protect the remaining forest corridor, "
        "prepare an alternative habitat protection plan, increase fire/flood/encroachment "
        "patrols, monitor species movement weekly and conduct field verification. WARNING: "
        "monthly monitoring, reforestation in degraded patches, prepare fire and flood response, "
        "investigate movement corridors and review next season. SAFE: routine monitoring, protect "
        "forest and water, and record sightings for GBIF validation.",
        "backend/detector.py", "Prototype guidance"))

    chunks.append(_chunk(
        "limitations", "Limitations and honesty rules",
        ["limitation", "accurate", "reliable", "prototype", "real data", "fake", "limit"],
        "Honest limitations: curated species and habitat profiles are prototype model inputs, not "
        "official real-time ranger measurements. GBIF occurrence records do not represent animal "
        "population size. Tree cover loss is not automatically deforestation. Correlation does "
        "not prove causation. Habitat match is a model ranking, not a probability of survival. "
        "WDPA protected-area boundaries, ICIMOD land cover, WorldClim surfaces and district-level "
        "GFW loss are pending, so the app shows data unavailable instead of inventing values. "
        "Wild Escape is a prototype decision-support tool, not an official conservation alert "
        "system, and detector outputs are suitability and stress assessments, not confirmed "
        "migration or survival predictions.",
        "docs/FRONTEND_PRD.md sections 16 and 21", "Prototype disclaimer"))

    chunks.append(_chunk(
        "providers_security", "Assistant providers and API key security",
        ["api key", "provider", "groq", "gemini", "nvidia", "openrouter", "offline", "security"],
        "Assistant provider order is Groq, then Gemini, then NVIDIA NIM, then OpenRouter, then "
        "the offline grounded assistant. On rate limit, server error or timeout the backend "
        "cools that provider down and tries the next. API keys live only in the backend "
        "environment or repo-root .env on the demo laptop; they are never in the frontend, "
        "never returned by any API, and never committed to GitHub. The detector works fully "
        "offline with no key, and offline answers are labelled honestly.",
        "backend/providers.py; backend/config.py", "Project description"))

    chunks.append(_chunk(
        "report", "Ranger report",
        ["report", "download", "csv", "json", "print", "handout"],
        "The report generator downloads a ranger report as text, JSON prediction, or CSV "
        "alternatives from the same prediction state shown in the dashboard, including species, "
        "habitat, scenario, risk score, status, future climate, stress reasons, ranger actions, "
        "ranked alternatives, data source notes and the prototype disclaimer. A print-friendly "
        "handout layout is supported.",
        "docs/FRONTEND_PRD.md section 6.10; backend report endpoint", "Project description"))

    return {
        "generated_from": "data/external datasets + curated prototype profiles + detector demo",
        "chunk_count": len(chunks),
        "chunks": chunks,
    }


def main():
    knowledge = build()
    with open(OUTPUT, "w", encoding="utf-8") as handle:
        json.dump(knowledge, handle, indent=2, ensure_ascii=False)
    print(f"Wrote {OUTPUT} with {knowledge['chunk_count']} chunks")


if __name__ == "__main__":
    main()
