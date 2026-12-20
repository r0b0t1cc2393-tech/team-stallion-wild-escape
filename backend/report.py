"""Ranger report generation from a prediction state (text / JSON / CSV)."""
import csv
import io
import json

from data_service import DATA
from detector import ValidationError, predict_with_alternatives


def build_report(payload):
    if not isinstance(payload, dict):
        raise ValidationError("Report request must be a JSON object.", "report")
    fmt = str(payload.get("format", "text")).lower()
    if fmt not in ("text", "json", "csv"):
        raise ValidationError("format must be one of: text, json, csv.", "format")
    source = payload.get("prediction") if isinstance(payload.get("prediction"), dict) else payload
    species = source.get("species")
    habitat = source.get("habitat")
    if not species or not habitat:
        raise ValidationError("species and habitat are required to generate a report.", "species")
    # Regenerate from inputs so the report always matches detector state,
    # never trusting client-supplied scores.
    result = predict_with_alternatives(species, habitat, source)
    stats = DATA.stats()["computed"]
    report = {
        "project": "Wild Escape — Critical Habitat Detector & Alternative Finder for Nepal",
        "team": "Team Stallion",
        "event": "Himalayan White House Pre-Hackathon — AI for Climate Change",
        "species": result["species"], "scientific_name": result["scientific_name"],
        "habitat": result["habitat"], "region": result["region"],
        "scenario": result["scenario"],
        "scenario_label": "Simulated climate scenario — not an observed future measurement.",
        "status": result["status"], "risk_score": result["risk_score"],
        "current": result["current"], "future": result["future"],
        "stress_breakdown": result["stress_breakdown"],
        "reasons": result["reasons"], "rules_applied": result["rules_applied"],
        "ranger_actions": result["ranger_actions"],
        "ranger_actions_label": result["actions_label"],
        "alternatives": result["alternatives"],
        "match_disclaimer": result["match_disclaimer"],
        "data_sources": [
            "Global Forest Watch / Our World in Data tree cover loss 2001-2024",
            "FAO forest share via Our World in Data / World Bank",
            "GBIF Nepal occurrence records (not population size)",
            "geoBoundaries Nepal boundaries", "NASA POWER climate points",
            "Curated prototype species/habitat profiles (not real-time measurements)",
        ],
        "evidence_snapshot": {
            "tree_cover_loss_ha_2001_2024": stats["tree_cover_loss"]["total_ha_2001_2024"],
            "temp_anomaly_2024_c": stats["temperature_anomaly"]["c_2024"],
            "gbif_map_points": stats["gbif"]["map_points"],
            "districts": stats["geography"]["districts"],
        },
        "disclaimers": result["disclaimers"],
    }
    slug = (result["species"] + "-" + result["habitat"]).lower()
    slug = "".join(ch if ch.isalnum() else "-" for ch in slug).strip("-")
    if fmt == "json":
        return {"format": fmt, "filename": f"wild-escape-{slug}.json",
                "content_type": "application/json",
                "content": json.dumps(report, indent=2, ensure_ascii=False),
                "report": report}
    if fmt == "csv":
        buffer = io.StringIO()
        writer = csv.writer(buffer)
        writer.writerow(["rank", "habitat", "region", "match_pct", "risk_score", "status",
                         "known_habitat", "elevation_m", "area_km2", "future_temp_c",
                         "future_rain_mm", "future_forest_pct", "explanation"])
        for index, alt in enumerate(result["alternatives"], start=1):
            writer.writerow([index, alt["habitat"], alt["region"], alt["match_pct"],
                             alt["risk_score"], alt["status"], alt["known_habitat"],
                             alt["elevation_m"], alt["area_km2"], alt["future_temp_c"],
                             alt["future_rain_mm"], alt["future_forest_pct"],
                             alt["explanation"]])
        return {"format": fmt, "filename": f"wild-escape-{slug}-alternatives.csv",
                "content_type": "text/csv", "content": buffer.getvalue(), "report": report}
    lines = [
        report["project"], f"{report['team']} | {report['event']}", "",
        f"Species: {report['species']} ({report['scientific_name']})",
        f"Habitat: {report['habitat']} ({report['region']})",
        f"Scenario: +{result['scenario']['temp_rise']:g}°C, rainfall "
        f"{result['scenario']['rain_change']:g}%, forest loss "
        f"{result['scenario']['forest_loss']:g}%, fire +{result['scenario']['fire']:g}, "
        f"flood +{result['scenario']['flood']:g}, encroachment "
        f"+{result['scenario']['encroachment']:g}",
        report["scenario_label"], "",
        f"STATUS: {report['status']}  RISK SCORE: {report['risk_score']}/100",
        f"Current (prototype profile): {result['current']['temp_c']:g}°C, "
        f"{result['current']['rain_mm']:g} mm rain, {result['current']['forest_pct']:g}% forest",
        f"Future (simulated): {result['future']['temp_c']}°C, "
        f"{result['future']['rain_mm']} mm rain, {result['future']['forest_pct']}% forest",
        "", "Ecological stress breakdown:",
    ]
    for item in result["stress_breakdown"]:
        lines.append(f"- {item['factor']}: {item['stress']}/100 (weight {item['weight']}) — "
                     f"{item['explanation']}")
    if result["rules_applied"]:
        lines += ["", "Rules applied:"] + [f"- {rule}" for rule in result["rules_applied"]]
    lines += ["", "Ranger actions (prototype guidance, not official instructions):"]
    lines += [f"- {action}" for action in result["ranger_actions"]]
    lines += ["", "Ranked alternative habitats:"]
    for index, alt in enumerate(result["alternatives"], start=1):
        lines.append(f"{index}. {alt['habitat']} ({alt['region']}) — {alt['match_pct']}% match, "
                     f"{alt['status']}, risk {alt['risk_score']}/100. {alt['explanation']}")
    lines += ["", report["match_disclaimer"], "", "Data sources:"]
    lines += [f"- {source}" for source in report["data_sources"]]
    lines += ["", "Disclaimers:"] + [f"- {item}" for item in report["disclaimers"]]
    return {"format": fmt, "filename": f"wild-escape-{slug}.txt",
            "content_type": "text/plain; charset=utf-8",
            "content": "\n".join(lines) + "\n", "report": report}
