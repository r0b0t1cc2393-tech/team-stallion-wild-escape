"""Detector AI: offline ecological stress model (no API key).

Numerically identical to frontend/js/detector.js so the browser offline
detector and the backend agree, including the calibrated demo:
Red Panda + Langtang (+3C, -30% rain, 40% forest loss, fire 10,
encroachment 10) = CRITICAL 72, best alternative Makalu Barun 86% SAFE.

Formula (PRD): risk = 0.24 heat + 0.14 rain + 0.20 forest + 0.10 water
+ 0.10 elevation + 0.10 threats + 0.12 scenario intensity.
SAFE <45, WARNING 45-<70, CRITICAL >=70, plus hard ecological limits and
the ecological-squeeze rule.  Inputs are curated prototype profiles plus a
user climate scenario: outputs are model suitability/stress assessments,
not validated survival or migration predictions.
"""
import math

from data_service import DATA

SCENARIO_LIMITS = {
    "temp_rise": (0, 4, "°C"),
    "rain_change": (-50, 20, "%"),
    "forest_loss": (0, 60, "%"),
    "fire": (0, 50, "%"),
    "flood": (0, 50, "%"),
    "encroachment": (0, 50, "%"),
}
ALIASES = {
    "tempRise": "temp_rise", "rainChange": "rain_change",
    "forestLoss": "forest_loss",
}
DISCLAIMERS = [
    "Simulated climate scenario — not an observed future measurement.",
    "Species/habitat profile values are prototype estimates, not verified field measurements.",
    "Match score is a prototype suitability ranking, not a probability of species survival.",
    "Wild Escape is a prototype decision-support tool, not an official conservation alert system.",
]


class ValidationError(ValueError):
    def __init__(self, message, field=None):
        super().__init__(message)
        self.field = field


def clamp(value, lo=0.0, hi=100.0):
    return max(lo, min(hi, value))


def validate_scenario(payload):
    """Strict validation: out-of-range input is an error, never silently
    clamped, so judges see exactly what was modelled."""
    if payload is None:
        payload = {}
    if not isinstance(payload, dict):
        raise ValidationError("Scenario must be a JSON object.", "scenario")
    merged = dict(payload)
    nested = payload.get("scenario")
    if isinstance(nested, dict):
        for key, value in nested.items():
            merged.setdefault(key, value)
    scenario = {}
    for alias, canonical in ALIASES.items():
        if alias in merged and canonical not in merged:
            merged[canonical] = merged[alias]
    for field, (lo, hi, unit) in SCENARIO_LIMITS.items():
        raw = merged.get(field, 0)
        if isinstance(raw, bool) or raw is None or raw == "":
            raise ValidationError(f"{field} must be a number between {lo} and {hi} {unit}.", field)
        try:
            value = float(raw)
        except (TypeError, ValueError):
            raise ValidationError(f"{field} must be a number between {lo} and {hi} {unit}.", field)
        if not math.isfinite(value) or value < lo or value > hi:
            raise ValidationError(f"{field} must be between {lo} and {hi} {unit}; got {raw}.", field)
        scenario[field] = value
    return scenario


def _species_or_error(name):
    species = DATA.find_species(name)
    if species is None:
        raise ValidationError(
            "Unknown species. Choose one of: " + ", ".join(s["species"] for s in DATA.species),
            "species")
    return species


def _habitat_or_error(name, field="habitat"):
    habitat = DATA.find_habitat(name)
    if habitat is None:
        raise ValidationError(
            "Unknown habitat. Choose one of: " + ", ".join(h["habitat"] for h in DATA.habitats),
            field)
    return habitat


def status_for(score):
    return "CRITICAL" if score >= 70 else "WARNING" if score >= 45 else "SAFE"


def ranger_actions(status, species):
    action = species.get("conservation_action", "")
    if status == "CRITICAL":
        actions = [
            "Alert the ranger team and protect the remaining forest corridor.",
            "Prepare an alternative habitat protection plan now.",
            "Increase fire, flood and encroachment patrols.",
            "Monitor species movement every week.",
            "Conduct field verification before acting on this prototype result.",
        ]
    elif status == "WARNING":
        actions = [
            "Increase habitat monitoring to monthly checks.",
            "Start reforestation in degraded patches.",
            "Prepare fire and flood response equipment.",
            "Review the risk again next season.",
            "Investigate wildlife movement corridors.",
        ]
    else:
        actions = [
            "Continue routine habitat monitoring.",
            "Protect current forest cover and water sources.",
            "Record species sightings for GBIF validation.",
        ]
    if action:
        actions.append(action)
    return actions


def predict(species_name, habitat_name, scenario):
    species = _species_or_error(species_name)
    habitat = _habitat_or_error(habitat_name)
    sc = validate_scenario(scenario)

    future_temp = habitat["mean_temp_c"] + sc["temp_rise"]
    future_rain = habitat["rainfall_mm"] * (1 + sc["rain_change"] / 100)
    future_forest = habitat["forest_cover_pct"] * (1 - sc["forest_loss"] / 100)

    span = max(1.0, species["temp_max_c"] - species["temp_min_c"])
    if future_temp > species["temp_max_c"]:
        heat = 70 + (future_temp - species["temp_max_c"]) * 12
    elif future_temp < species["temp_min_c"]:
        heat = 45 + (species["temp_min_c"] - future_temp) * 6
    else:
        pos = (future_temp - species["temp_min_c"]) / span
        heat = pos * pos * 55
    heat = clamp(heat * species["heat_sensitivity"] / 1.3)

    if future_rain < species["rain_min_mm"]:
        rain = clamp((species["rain_min_mm"] - future_rain) / max(1, species["rain_min_mm"]) * 190)
    else:
        rain = clamp(-sc["rain_change"] * 0.4)
    if species["forest_min_pct"] > 0 and future_forest < species["forest_min_pct"]:
        forest = clamp((species["forest_min_pct"] - future_forest) / max(1, species["forest_min_pct"]) * 190)
    else:
        forest = clamp(sc["forest_loss"] * 0.55)
    water = clamp((species["water_need"] - habitat["water_score"]) * 1.4
                  + max(0, -sc["rain_change"]) * 0.5)
    if habitat["elevation_m"] < species["elev_min_m"]:
        elevation = clamp((species["elev_min_m"] - habitat["elevation_m"]) / 25)
    elif habitat["elevation_m"] > species["elev_max_m"]:
        elevation = clamp((habitat["elevation_m"] - species["elev_max_m"]) / 25)
    else:
        elevation = 0.0
    threats = clamp((habitat["fire_risk"] + sc["fire"]) * 0.35
                    + (habitat["flood_risk"] + sc["flood"]) * 0.30
                    + (habitat["encroachment"] + sc["encroachment"]) * 0.35)
    intensity = clamp(sc["temp_rise"] * species["heat_sensitivity"] * 7
                      + max(0, -sc["rain_change"]) * 0.35
                      + sc["forest_loss"] * 0.45)

    weighted = (heat * 0.24 + rain * 0.14 + forest * 0.20 + water * 0.10
                + elevation * 0.10 + threats * 0.10 + intensity * 0.12)
    score = int(clamp(round(weighted)))
    rules = []
    if future_temp > species["temp_max_c"] + 2 or elevation > 70:
        score = max(score, 76)
        rules.append("Hard ecological limit: future temperature exceeds the species maximum by over 2°C or elevation mismatch is extreme, so risk is at least 76.")
    if forest > 55 and intensity > 50 and species["heat_sensitivity"] >= 1.4:
        score = max(score, 72)
        rules.append("Ecological squeeze: forest cover falls far below the species minimum under a strong scenario for a heat-sensitive species, so risk is at least 72.")
    status = status_for(score)

    stress = [
        {"key": "heat", "factor": "Heat stress", "stress": round(heat, 1), "weight": 0.24,
         "explanation": f"Future {round(future_temp, 1)}°C vs species range {species['temp_min_c']:g}-{species['temp_max_c']:g}°C, heat sensitivity {species['heat_sensitivity']:g}."},
        {"key": "rain", "factor": "Rainfall stress", "stress": round(rain, 1), "weight": 0.14,
         "explanation": f"Future rainfall {round(future_rain)} mm vs species minimum {species['rain_min_mm']:g} mm."},
        {"key": "forest", "factor": "Forest stress", "stress": round(forest, 1), "weight": 0.20,
         "explanation": f"Future forest cover {round(future_forest, 1)}% vs species minimum {species['forest_min_pct']:g}%."},
        {"key": "water", "factor": "Water stress", "stress": round(water, 1), "weight": 0.10,
         "explanation": f"Habitat water score {habitat['water_score']:g}/100 vs species water need {species['water_need']:g}/100 (prototype scores)."},
        {"key": "elevation", "factor": "Elevation stress", "stress": round(elevation, 1), "weight": 0.10,
         "explanation": f"Habitat elevation {habitat['elevation_m']:g} m vs species range {species['elev_min_m']:g}-{species['elev_max_m']:g} m."},
        {"key": "threats", "factor": "Threat stress", "stress": round(threats, 1), "weight": 0.10,
         "explanation": "Baseline fire/flood/encroachment prototype scores plus scenario additions."},
        {"key": "scenario", "factor": "Scenario intensity", "stress": round(intensity, 1), "weight": 0.12,
         "explanation": "Combined strength of temperature rise, rainfall loss and forest loss in the user scenario."},
    ]
    reasons = sorted([
        {"factor": "Heat stress", "stress": round(heat)},
        {"factor": "Rainfall / water stress", "stress": round(max(rain, water))},
        {"factor": "Forest cover loss", "stress": round(forest)},
        {"factor": "Elevation mismatch", "stress": round(elevation)},
        {"factor": "Fire / flood / encroachment", "stress": round(threats)},
        {"factor": "Climate scenario intensity", "stress": round(intensity)},
    ], key=lambda item: -item["stress"])

    explanation = (
        f"{species['species']} in {habitat['habitat']} is {status} with a risk score of "
        f"{score}/100 under this simulated scenario. The strongest stress is "
        f"{reasons[0]['factor'].lower()} ({reasons[0]['stress']}), followed by "
        f"{reasons[1]['factor'].lower()} ({reasons[1]['stress']}). Future conditions reach "
        f"{round(future_temp, 1)}°C, {round(future_rain)} mm rainfall and "
        f"{round(future_forest, 1)}% forest cover (prototype profile + user scenario)."
    )
    result = {
        "species": species["species"], "scientific_name": species["scientific_name"],
        "habitat": habitat["habitat"], "region": habitat["region"],
        "status": status, "risk_score": score, "riskScore": score,
        "scenario": sc,
        "current": {
            "temp_c": habitat["mean_temp_c"], "rain_mm": habitat["rainfall_mm"],
            "forest_pct": habitat["forest_cover_pct"], "water_score": habitat["water_score"],
            "elevation_m": habitat["elevation_m"], "area_km2": habitat["area_km2"],
            "fire_risk": habitat["fire_risk"], "flood_risk": habitat["flood_risk"],
            "encroachment": habitat["encroachment"],
            "label": "Prototype estimate — curated habitat profile",
        },
        "future": {
            "temp_c": round(future_temp, 1), "rain_mm": round(future_rain),
            "forest_pct": round(future_forest, 1),
            "label": "Simulated climate scenario — not an observed future measurement",
        },
        "future_temp_c": round(future_temp, 1), "futureTempC": round(future_temp, 1),
        "future_rain_mm": round(future_rain), "futureRainMm": round(future_rain),
        "future_forest_pct": round(future_forest, 1), "futureForestPct": round(future_forest, 1),
        "stress_breakdown": stress,
        "reasons": reasons,
        "rules_applied": rules,
        "known_habitat": habitat["habitat"] in species["known_habitats"],
        "knownHabitat": habitat["habitat"] in species["known_habitats"],
        "actions": ranger_actions(status, species),
        "ranger_actions": ranger_actions(status, species),
        "actions_label": "Prototype guidance, not official government instructions.",
        "explanation": explanation,
        "formula": "risk = 0.24*heat + 0.14*rain + 0.20*forest + 0.10*water + 0.10*elevation + 0.10*threats + 0.12*scenario",
        "thresholds": {"SAFE": "risk < 45", "WARNING": "45 <= risk < 70", "CRITICAL": "risk >= 70"},
        "disclaimers": DISCLAIMERS,
    }
    return result


def alternatives(species_name, current_habitat, scenario, limit=4):
    species = _species_or_error(species_name)
    _habitat_or_error(current_habitat)
    sc = validate_scenario(scenario)
    ranked = []
    for habitat in DATA.habitats:
        if habitat["habitat"] == current_habitat:
            continue
        result = predict(species_name, habitat["habitat"], sc)
        match = 100 - result["risk_score"]
        known = habitat["habitat"] in species["known_habitats"]
        elevation_fit = species["elev_min_m"] <= habitat["elevation_m"] <= species["elev_max_m"]
        if known:
            match += 8
        if elevation_fit:
            match += 5
        match_pct = int(round(clamp(match, 1, 98)))
        top = result["reasons"][0]
        ranked.append({
            "habitat": habitat["habitat"], "region": habitat["region"],
            "match_pct": match_pct, "matchPct": match_pct,
            "risk_score": result["risk_score"], "riskScore": result["risk_score"],
            "status": result["status"], "known_habitat": known, "knownHabitat": known,
            "elevation_fit": elevation_fit, "elevation_m": habitat["elevation_m"],
            "elevationM": habitat["elevation_m"], "area_km2": habitat["area_km2"],
            "areaKm2": habitat["area_km2"], "lat": habitat["lat"], "lon": habitat["lon"],
            "future_temp_c": result["future_temp_c"], "future_rain_mm": result["future_rain_mm"],
            "future_forest_pct": result["future_forest_pct"],
            "explanation": (
                f"{result['status']} at risk {result['risk_score']}/100 under the same scenario; "
                f"main remaining stress is {top['factor'].lower()} ({top['stress']})."
                + (" Known habitat for this species." if known else "")
                + (" Elevation fits the species range." if elevation_fit else " Elevation is outside the species range.")
            ),
        })
    # Stable sort by match only, matching frontend/js/detector.js tie order.
    ranked.sort(key=lambda item: -item["match_pct"])
    return ranked[:max(1, min(int(limit), 12))]


def predict_with_alternatives(species_name, habitat_name, scenario):
    result = predict(species_name, habitat_name, scenario)
    result["alternatives"] = alternatives(species_name, habitat_name, scenario)
    result["match_disclaimer"] = (
        "Match score is a prototype suitability ranking derived from ecological risk "
        "and habitat compatibility. It is not a validated probability of species survival.")
    return result


def compare(species_name, current_habitat, alternative_habitat, scenario):
    current = predict(species_name, current_habitat, scenario)
    alternative = predict(species_name, alternative_habitat, scenario)
    alt_rank = next((a for a in alternatives(species_name, current_habitat, scenario, limit=12)
                     if a["habitat"] == alternative_habitat), None)

    def row(field, label, unit, cur, alt):
        return {"field": field, "label": label, "unit": unit,
                "current": cur, "alternative": alt,
                "difference": round(alt - cur, 1) if isinstance(cur, (int, float)) else None}

    rows = [
        row("risk_score", "Risk score", "/100", current["risk_score"], alternative["risk_score"]),
        row("future_temp_c", "Future temperature", "°C", current["future_temp_c"], alternative["future_temp_c"]),
        row("future_rain_mm", "Future rainfall", "mm", current["future_rain_mm"], alternative["future_rain_mm"]),
        row("future_forest_pct", "Future forest cover", "%", current["future_forest_pct"], alternative["future_forest_pct"]),
        row("elevation_m", "Elevation", "m", current["current"]["elevation_m"], alternative["current"]["elevation_m"]),
        row("water_score", "Water score (prototype)", "/100", current["current"]["water_score"], alternative["current"]["water_score"]),
        row("area_km2", "Area", "km2", current["current"]["area_km2"], alternative["current"]["area_km2"]),
    ]
    return {
        "species": current["species"],
        "scenario": current["scenario"],
        "current": current, "alternative": alternative,
        "alternative_match": alt_rank,
        "comparison": rows,
        "main_pressures": {
            "current": current["reasons"][:3],
            "alternative": alternative["reasons"][:3],
        },
        "summary": (
            f"{alternative_habitat} is {alternative['status']} (risk {alternative['risk_score']}/100) "
            f"vs {current_habitat} {current['status']} (risk {current['risk_score']}/100) "
            f"for {current['species']} under the same simulated scenario."
        ),
        "disclaimers": DISCLAIMERS,
    }
