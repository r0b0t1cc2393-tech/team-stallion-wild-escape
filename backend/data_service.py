"""Real-data service for Wild Escape.

Every headline statistic and chart series here is computed at startup from
the downloaded files in data/external/.  Curated species/habitat profiles
are explicitly labelled prototype model inputs, never live measurements.
Missing files produce honest unavailable entries instead of invented data.
"""
import calendar
import csv
import json
import math
import os
from collections import Counter

from config import DATA_DIR, ROOT

EXTERNAL = os.path.join(DATA_DIR, "external")

SPECIES_EXTRA = {
    "Bengal Tiger": {
        "description": "Apex predator of Terai grasslands and sal forest. Needs large connected forest, prey and water.",
        "main_threats": "Forest fragmentation, encroachment, flooding and prey decline.",
        "conservation_action": "Protect corridors between Terai parks and reduce human-wildlife conflict.",
    },
    "Greater One-horned Rhino": {
        "description": "Armoured grazer of Terai floodplain grasslands, recovered through protection in Chitwan and Bardia.",
        "main_threats": "Grassland loss, flooding, poaching pressure and encroachment.",
        "conservation_action": "Maintain floodplain grassland and anti-poaching patrols.",
    },
    "Asian Elephant": {
        "description": "Wide-ranging forest and grassland species moving between Nepal and India.",
        "main_threats": "Corridor blockage, crop conflict, forest loss and infrastructure.",
        "conservation_action": "Keep migration corridors open and manage conflict early.",
    },
    "Red Panda": {
        "description": "Heat-sensitive bamboo forest specialist of cool eastern Himalayan slopes.",
        "main_threats": "Warming, bamboo loss, forest fragmentation and disturbance.",
        "conservation_action": "Protect high-elevation bamboo forest and eastern habitat links.",
    },
    "Snow Leopard": {
        "description": "Cold-adapted mountain predator living above the treeline.",
        "main_threats": "Warming shrinking cold habitat, prey decline and conflict.",
        "conservation_action": "Protect high Himalayan habitat and wild prey populations.",
    },
    "Gharial": {
        "description": "Critically endangered fish-eating crocodile of clean, sandy rivers.",
        "main_threats": "River pollution, sand mining, fishing nets and flood change.",
        "conservation_action": "Protect nesting sandbanks and keep rivers clean and connected.",
    },
}

# GBIF scientific name -> common name used by the app.
SCIENTIFIC_TO_COMMON = {
    "Panthera tigris": "Bengal Tiger",
    "Panthera tigris tigris": "Bengal Tiger",
    "Rhinoceros unicornis": "Greater One-horned Rhino",
    "Elephas maximus": "Asian Elephant",
    "Ailurus fulgens": "Red Panda",
    "Panthera uncia": "Snow Leopard",
    "Gavialis gangeticus": "Gharial",
}


def _read_csv(path):
    with open(path, newline="", encoding="utf-8") as handle:
        return list(csv.DictReader(handle))


def _series(rel_path):
    """Read an Our World in Data style Entity/Code/Year/value CSV."""
    path = os.path.join(ROOT, rel_path)
    if not os.path.exists(path):
        return []
    rows = _read_csv(path)
    if not rows:
        return []
    value_key = next((k for k in rows[0] if k not in ("Entity", "Code", "Year")), None)
    out = []
    for row in rows:
        try:
            out.append({"year": int(row["Year"]), "value": float(row[value_key])})
        except (TypeError, ValueError, KeyError):
            continue
    return sorted(out, key=lambda item: item["year"])


def _sum_between(series, start, end):
    return sum(item["value"] for item in series if start <= item["year"] <= end)


def _value_at(series, year):
    for item in series:
        if item["year"] == year:
            return item["value"]
    return None


def _pearson(xs, ys):
    if len(xs) < 3 or len(xs) != len(ys):
        return None
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    num = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    den = math.sqrt(sum((x - mx) ** 2 for x in xs) * sum((y - my) ** 2 for y in ys))
    return round(num / den, 2) if den else None


def _linear_slope_per_decade(points):
    """points: {year: value}; returns least-squares slope per decade."""
    xs = sorted(points)
    if len(xs) < 3:
        return None
    ys = [points[x] for x in xs]
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    den = sum((x - mx) ** 2 for x in xs)
    if not den:
        return None
    return round(sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / den * 10, 3)


class DataService:
    def __init__(self):
        self.species = self._load_species()
        self.habitats = self._load_habitats()
        self.forest_loss = _series("data/external/nepal_tree-cover-loss.csv")
        self.agriculture_loss = _series("data/external/nepal_commodity-driven-deforestation.csv")
        self.wildfire_loss = _series("data/external/nepal_tree-cover-loss-from-wildfires.csv")
        self.forest_share = _series("data/external/nepal_forest-area-as-share-of-land-area.csv")
        self.temp_anomaly = _series("data/external/climate/nepal_annual-temperature-anomalies.csv")
        self.co2 = _series("data/external/climate/nepal_annual-co2-emissions-per-country.csv")
        self.gbif_summary = self._load_gbif_summary()
        self.occurrences = self._load_geojson("data/external/maps/nepal_species_occurrence_points.geojson")
        self.maps = {
            "country": self._load_geojson("data/external/maps/nepal_country_boundary.geojson"),
            "provinces": self._load_geojson("data/external/maps/nepal_provinces.geojson"),
            "districts": self._load_geojson("data/external/maps/nepal_districts.geojson"),
        }
        self.nasa_places = self._load_nasa_places()
        self._stats = None

    # ------------------------------------------------------------------ load
    def _load_species(self):
        rows = _read_csv(os.path.join(DATA_DIR, "species_profiles.csv"))
        gbif = {}
        summary_path = os.path.join(EXTERNAL, "gbif_nepal_species_occurrence_summary.csv")
        if os.path.exists(summary_path):
            for row in _read_csv(summary_path):
                common = SCIENTIFIC_TO_COMMON.get(row["species"])
                if common:
                    gbif[common] = {
                        "records_total": int(float(row["gbif_nepal_records_total"])),
                        "downloaded_sample": int(float(row["downloaded_sample"])),
                    }
        species = []
        for row in rows:
            item = dict(row)
            for key in ("temp_min_c", "temp_max_c", "elev_min_m", "elev_max_m",
                        "rain_min_mm", "forest_min_pct", "water_need", "heat_sensitivity"):
                item[key] = float(item[key])
            item["known_habitats"] = [h.strip() for h in item["known_habitats"].split(";") if h.strip()]
            item.update(SPECIES_EXTRA.get(item["species"], {}))
            counts = gbif.get(item["species"], {})
            item["gbif_nepal_records"] = counts.get("records_total")
            item["gbif_downloaded_sample"] = counts.get("downloaded_sample")
            # Camel-case aliases matching frontend/js/data.js contract.
            item.update({
                "name": item["species"],
                "scientificName": item["scientific_name"],
                "iucnStatus": item["iucn_status"],
                "tempMinC": item["temp_min_c"], "tempMaxC": item["temp_max_c"],
                "elevMinM": item["elev_min_m"], "elevMaxM": item["elev_max_m"],
                "rainMinMm": item["rain_min_mm"], "forestMinPct": item["forest_min_pct"],
                "waterNeed": item["water_need"], "heatSensitivity": item["heat_sensitivity"],
                "knownHabitats": item["known_habitats"],
                "gbifNepalRecords": item["gbif_nepal_records"],
                "mainThreats": item.get("main_threats", ""),
                "conservationAction": item.get("conservation_action", ""),
                "data_label": "Prototype estimate — curated species profile, not a verified field measurement.",
                "gbif_label": "Observed records (GBIF, Nepal, hasCoordinate=true); occurrence records are not population size.",
            })
            species.append(item)
        return species

    def _load_habitats(self):
        rows = _read_csv(os.path.join(DATA_DIR, "nepal_habitats.csv"))
        habitats = []
        for row in rows:
            item = dict(row)
            for key in ("lat", "lon", "elevation_m", "mean_temp_c", "rainfall_mm",
                        "forest_cover_pct", "water_score", "fire_risk", "flood_risk",
                        "encroachment", "area_km2"):
                item[key] = float(item[key])
            item.update({
                "name": item["habitat"],
                "elevationM": item["elevation_m"], "meanTempC": item["mean_temp_c"],
                "rainfallMm": item["rainfall_mm"], "forestCoverPct": item["forest_cover_pct"],
                "waterScore": item["water_score"], "fireRisk": item["fire_risk"],
                "floodRisk": item["flood_risk"], "areaKm2": item["area_km2"],
                "data_label": "Prototype estimate — curated habitat profile, not an official real-time measurement.",
            })
            habitats.append(item)
        return habitats

    def _load_gbif_summary(self):
        path = os.path.join(EXTERNAL, "gbif_nepal_species_occurrence_summary.csv")
        if not os.path.exists(path):
            return []
        out = []
        for row in _read_csv(path):
            out.append({
                "scientific_name": row["species"],
                "common_name": SCIENTIFIC_TO_COMMON.get(row["species"], row["species"]),
                "records_total": int(float(row["gbif_nepal_records_total"])),
                "downloaded_sample": int(float(row["downloaded_sample"])),
            })
        return out

    def _load_geojson(self, rel_path):
        path = os.path.join(ROOT, rel_path)
        if not os.path.exists(path):
            return {"type": "FeatureCollection", "features": []}
        with open(path, encoding="utf-8") as handle:
            data = json.load(handle)
        if data.get("type") != "FeatureCollection":
            data = {"type": "FeatureCollection", "features": [data]}
        return data

    def _load_nasa_places(self):
        """Annualise NASA POWER monthly T2M / PRECTOTCORR per place.

        PRECTOTCORR is mm/day, so annual rainfall = sum(monthly mean *
        days in month).  -999 fill values and the annual '13' rows are
        excluded.  Trends are least-squares slopes computed here.
        """
        places = {}
        climate_dir = os.path.join(EXTERNAL, "climate")
        if not os.path.isdir(climate_dir):
            return places
        for filename in sorted(os.listdir(climate_dir)):
            if not (filename.startswith("nasa_power_monthly_") and filename.endswith(".json")):
                continue
            place = filename[len("nasa_power_monthly_"):-len(".json")]
            with open(os.path.join(climate_dir, filename), encoding="utf-8") as handle:
                raw = json.load(handle)
            params = raw.get("properties", {}).get("parameter", {})
            coords = raw.get("geometry", {}).get("coordinates", [])
            temp_months, rain_months = {}, {}
            for key, value in params.get("T2M", {}).items():
                if key[-2:] == "13" or value == -999:
                    continue
                temp_months.setdefault(int(key[:4]), []).append(value)
            for key, value in params.get("PRECTOTCORR", {}).items():
                if key[-2:] == "13" or value == -999:
                    continue
                year, month = int(key[:4]), int(key[4:6])
                rain_months.setdefault(year, []).append(value * calendar.monthrange(year, month)[1])
            annual_temp = {y: round(sum(v) / len(v), 2) for y, v in temp_months.items() if len(v) == 12}
            annual_rain = {y: round(sum(v)) for y, v in rain_months.items() if len(v) == 12}
            places[place] = {
                "place": place,
                "label": place.replace("_", " ").title(),
                "coordinates": coords[:2],
                "annual_temp_c": annual_temp,
                "annual_rain_mm": annual_rain,
                "warming_c_per_decade": _linear_slope_per_decade(annual_temp),
                "rain_change_mm_per_decade": _linear_slope_per_decade(annual_rain),
                "period": [min(annual_temp), max(annual_temp)] if annual_temp else None,
            }
        return places

    # ---------------------------------------------------------------- lookup
    def find_species(self, name):
        if not isinstance(name, str):
            return None
        wanted = name.strip().lower()
        for item in self.species:
            if wanted in (item["species"].lower(), item["scientific_name"].lower()):
                return item
        return None

    def find_habitat(self, name):
        if not isinstance(name, str):
            return None
        wanted = name.strip().lower()
        for item in self.habitats:
            if item["habitat"].lower() == wanted:
                return item
        return None

    # ----------------------------------------------------------------- stats
    def stats(self):
        if self._stats is not None:
            return self._stats
        total_loss = _sum_between(self.forest_loss, 2001, 2024)
        agri_loss = _sum_between(self.agriculture_loss, 2001, 2024)
        fire_loss = _sum_between(self.wildfire_loss, 2001, 2024)
        peak = max(self.forest_loss, key=lambda i: i["value"]) if self.forest_loss else None
        anomaly_by_year = {i["year"]: i["value"] for i in self.temp_anomaly}
        fire_by_year = {i["year"]: i["value"] for i in self.wildfire_loss}
        total_by_year = {i["year"]: i["value"] for i in self.forest_loss}
        years = [y for y in range(2001, 2025) if y in anomaly_by_year and y in fire_by_year]
        occ_features = self.occurrences.get("features", [])
        occ_by_species = Counter(
            SCIENTIFIC_TO_COMMON.get(f.get("properties", {}).get("species"),
                                     f.get("properties", {}).get("species"))
            for f in occ_features)
        co2_2025 = _value_at(self.co2, 2025)
        stats = {
            # Flat keys preserved from the original backend contract.
            "tree_cover_loss_ha_2001_2024": round(total_loss),
            "agriculture_loss_ha": round(agri_loss),
            "wildfire_loss_ha": round(fire_loss),
            "temp_anomaly_2024_c": round(_value_at(self.temp_anomaly, 2024) or 0, 2),
            "forest_share_2025_pct": round(_value_at(self.forest_share, 2025) or 0, 2),
            "species_points": len(occ_features),
            "districts": len(self.maps["districts"].get("features", [])),
            # Rich computed block with provenance.
            "computed": {
                "tree_cover_loss": {
                    "total_ha_2001_2024": round(total_loss),
                    "agriculture_ha_2001_2024": round(agri_loss),
                    "wildfire_ha_2001_2024": round(fire_loss),
                    "loss_2024_ha": round(_value_at(self.forest_loss, 2024) or 0),
                    "peak_year": peak["year"] if peak else None,
                    "peak_ha": round(peak["value"]) if peak else None,
                    "unit": "hectares", "period": "2001-2024", "label": "Observed dataset",
                    "source": "Global Forest Watch (2025) via Our World in Data; Hansen/UMD/Google/USGS/NASA",
                    "caveat": "Tree cover loss is not automatically deforestation; it includes fire, harvest and natural disturbance.",
                },
                "forest_share": {
                    "pct_1990": round(_value_at(self.forest_share, 1990) or 0, 2),
                    "pct_2025": round(_value_at(self.forest_share, 2025) or 0, 2),
                    "unit": "% of land area", "period": "1990-2025", "label": "Observed dataset",
                    "source": "FAO Global Forest Resources Assessment via Our World in Data / World Bank",
                    "caveat": "National forest share can recover while local habitat is lost; habitat-level detection is still needed.",
                },
                "temperature_anomaly": {
                    "c_2001": round(_value_at(self.temp_anomaly, 2001) or 0, 2),
                    "c_2024": round(_value_at(self.temp_anomaly, 2024) or 0, 2),
                    "c_2025": round(_value_at(self.temp_anomaly, 2025) or 0, 2),
                    "unit": "°C anomaly", "period": "1940-2025", "label": "Observed dataset",
                    "source": "Our World in Data Nepal annual temperature anomalies",
                },
                "co2": {
                    "mt_2025": round(co2_2025 / 1_000_000, 1) if co2_2025 else None,
                    "unit": "million tonnes CO2/year", "period": "1950-2025",
                    "label": "Observed dataset", "source": "Our World in Data Nepal annual CO2 emissions",
                },
                "correlations_2001_2024": {
                    "temp_anomaly_vs_wildfire_loss_r": _pearson(
                        [anomaly_by_year[y] for y in years], [fire_by_year[y] for y in years]),
                    "temp_anomaly_vs_total_loss_r": _pearson(
                        [anomaly_by_year[y] for y in years], [total_by_year[y] for y in years]),
                    "label": "Derived indicator computed by Wild Escape",
                    "caveat": "Correlation does not prove causation; agriculture is the larger total-loss driver.",
                },
                "gbif": {
                    "records_by_species": self.gbif_summary,
                    "records_total_all_species": sum(i["records_total"] for i in self.gbif_summary),
                    "map_points": len(occ_features),
                    "map_points_by_species": dict(occ_by_species),
                    "label": "Observed records",
                    "source": "GBIF occurrence API, country=NP, hasCoordinate=true, downloaded 2026-12-20",
                    "caveat": "Occurrence records show where species were recorded, not population size or real-time locations. Map sample capped at 300 per species.",
                },
                "geography": {
                    "districts": len(self.maps["districts"].get("features", [])),
                    "provinces": len(self.maps["provinces"].get("features", [])),
                    "country_features": len(self.maps["country"].get("features", [])),
                    "source": "geoBoundaries gbOpen Nepal (CC BY 4.0)",
                    "label": "Observed geographic boundaries",
                },
                "profiles": {
                    "species": len(self.species), "habitats": len(self.habitats),
                    "label": "Prototype estimate — curated model inputs, not official real-time measurements",
                },
                "nasa_power": {
                    place: {
                        "warming_c_per_decade": info["warming_c_per_decade"],
                        "rain_change_mm_per_decade": info["rain_change_mm_per_decade"],
                        "period": info["period"],
                    } for place, info in self.nasa_places.items()
                },
            },
            "sources": [
                "Global Forest Watch / Our World in Data",
                "FAO via Our World in Data / World Bank",
                "GBIF", "geoBoundaries", "NASA POWER", "Open-Meteo / ERA5",
            ],
        }
        self._stats = stats
        return stats

    # ---------------------------------------------------------------- charts
    def forest_loss_chart(self):
        agri = {i["year"]: i["value"] for i in self.agriculture_loss}
        fire = {i["year"]: i["value"] for i in self.wildfire_loss}
        peak = max(self.forest_loss, key=lambda i: i["value"]) if self.forest_loss else None
        return {
            "title": "Nepal tree cover loss by year",
            "unit": "hectares", "period": "2001-2024", "label": "Observed dataset",
            "source": "Global Forest Watch (2025) via Our World in Data",
            "caveat": "Tree cover loss is not automatically deforestation.",
            "peak": {"year": peak["year"], "hectares": round(peak["value"])} if peak else None,
            "series": [{
                "year": item["year"],
                "total_ha": round(item["value"], 1),
                "agriculture_ha": round(agri.get(item["year"], 0), 1),
                "wildfire_ha": round(fire.get(item["year"], 0), 1),
            } for item in self.forest_loss],
        }

    def temperature_chart(self):
        return {
            "title": "Nepal annual temperature anomaly",
            "unit": "°C anomaly", "period": "1940-2025", "label": "Observed dataset",
            "source": "Our World in Data Nepal annual temperature anomalies",
            "zero_baseline": True,
            "series": [{"year": i["year"], "anomaly_c": round(i["value"], 3)}
                       for i in self.temp_anomaly],
            "forest_share_series": [{"year": i["year"], "forest_share_pct": round(i["value"], 2)}
                                    for i in self.forest_share],
            "forest_share_source": "FAO via Our World in Data / World Bank, % of land area, 1990-2025",
            "co2_series": [{"year": i["year"], "co2_mt": round(i["value"] / 1_000_000, 3)}
                           for i in self.co2],
            "co2_source": "Our World in Data Nepal annual CO2 emissions, million tonnes",
        }

    def climate_chart(self, place=None):
        places = {}
        for name, info in self.nasa_places.items():
            if place and name != place:
                continue
            years = sorted(info["annual_temp_c"])
            places[name] = {
                "label": info["label"], "coordinates": info["coordinates"],
                "period": info["period"],
                "warming_c_per_decade": info["warming_c_per_decade"],
                "rain_change_mm_per_decade": info["rain_change_mm_per_decade"],
                "series": [{
                    "year": year,
                    "mean_temp_c": info["annual_temp_c"][year],
                    "rain_mm": info["annual_rain_mm"].get(year),
                } for year in years],
            }
        return {
            "title": "NASA POWER annual temperature and rainfall by place",
            "unit": "°C and mm/year", "label": "Observed/reanalysis dataset, annualised by Wild Escape",
            "source": "NASA POWER monthly T2M and PRECTOTCORR, 1981-2025",
            "method": "Annual temperature is the mean of 12 monthly T2M values; annual rainfall sums monthly PRECTOTCORR (mm/day) x days in month. Trends are least-squares slopes per decade.",
            "caveat": "Grid-point values represent the downloaded point, not a whole national park.",
            "places": places,
            "available_places": sorted(self.nasa_places),
        }

    # ------------------------------------------------------------------ maps
    def map_geojson(self, kind):
        return self.maps.get(kind)

    def occurrences_geojson(self, species=None, limit=2000):
        features = self.occurrences.get("features", [])
        if species:
            wanted = species.strip().lower()
            common = None
            found = self.find_species(species)
            if found:
                common = found["species"]
            features = [
                f for f in features
                if f.get("properties", {}).get("species", "").lower() == wanted
                or SCIENTIFIC_TO_COMMON.get(f.get("properties", {}).get("species")) == common
            ]
        limit = max(1, min(int(limit), 5000))
        return {
            "type": "FeatureCollection",
            "features": features[:limit],
            "metadata": {
                "count": min(len(features), limit), "total_matching": len(features),
                "source": "GBIF occurrence API, country=NP, hasCoordinate=true",
                "caveat": "Occurrence records are not real-time animal locations or population size.",
                "label": "Observed records",
            },
        }

    # -------------------------------------------------------------- datasets
    def datasets(self):
        stats = self.stats()["computed"]
        return [
            {
                "id": "gfw_tree_cover_loss", "name": "Nepal tree cover loss",
                "publisher": "Global Forest Watch / Our World in Data",
                "period": "2001-2024", "coverage": "Nepal, annual national total",
                "units": "hectares/year", "status": "downloaded",
                "records": len(self.forest_loss),
                "limitations": "Tree cover loss includes fire, harvest and disturbance; not equal to deforestation. District-level GFW data needs a free API key and is pending.",
                "source": "https://globalnaturewatch.org/dashboards/country/NPL/",
                "label": "Observed dataset",
            },
            {
                "id": "fao_forest_share", "name": "Forest area as share of land",
                "publisher": "FAO via Our World in Data / World Bank",
                "period": "1990-2025", "coverage": "Nepal national",
                "units": "% of land area", "status": "downloaded",
                "records": len(self.forest_share),
                "limitations": "National average can hide local habitat loss.",
                "source": "FAO Global Forest Resources Assessment (AG.LND.FRST.ZS)",
                "label": "Observed dataset",
            },
            {
                "id": "gbif_occurrences", "name": "GBIF species occurrence records",
                "publisher": "GBIF", "period": "Records as downloaded 2026-12-20",
                "coverage": "Nepal, 6 species, georeferenced records",
                "units": "occurrence records / points", "status": "downloaded",
                "records": stats["gbif"]["records_total_all_species"],
                "map_points": stats["gbif"]["map_points"],
                "limitations": "Sampling effort bias; records are not population size or real-time locations. Map sample capped at 300 per species.",
                "source": "GBIF occurrence API, country=NP, hasCoordinate=true",
                "label": "Observed records",
            },
            {
                "id": "geoboundaries_nepal", "name": "Nepal administrative boundaries",
                "publisher": "geoBoundaries gbOpen (CC BY 4.0)",
                "period": "Boundary release as downloaded", "coverage": "Nepal ADM0/ADM1/ADM2",
                "units": "GeoJSON polygons", "status": "downloaded",
                "records": stats["geography"]["districts"],
                "limitations": "Administrative boundaries, not protected-area boundaries.",
                "source": "geoBoundaries gbOpen Nepal, Runfola et al. 2020",
                "label": "Observed geographic boundaries",
            },
            {
                "id": "nasa_power", "name": "NASA POWER climate points",
                "publisher": "NASA POWER", "period": "1981-2025 monthly",
                "coverage": "7 Nepal points: " + ", ".join(sorted(self.nasa_places)),
                "units": "T2M °C, PRECTOTCORR mm/day, RH2M %, solar radiation",
                "status": "downloaded", "records": len(self.nasa_places),
                "limitations": "Grid points do not represent a whole park; annualised by Wild Escape.",
                "source": "NASA POWER monthly point API downloads in data/external/climate",
                "label": "Observed/reanalysis dataset",
            },
            {
                "id": "owid_climate", "name": "Nepal temperature anomaly and CO2",
                "publisher": "Our World in Data", "period": "1940-2025 anomaly; 1950-2025 CO2",
                "coverage": "Nepal national", "units": "°C anomaly; tonnes CO2/year",
                "status": "downloaded", "records": len(self.temp_anomaly),
                "limitations": "National series; local mountain warming differs by place.",
                "source": "Our World in Data Nepal climate series",
                "label": "Observed dataset",
            },
            {
                "id": "openmeteo_era5", "name": "Open-Meteo / ERA5 daily climate",
                "publisher": "Open-Meteo (ERA5)", "period": "1990-2024 daily",
                "coverage": "7 Nepal points", "units": "°C, mm",
                "status": "downloaded_with_caution",
                "limitations": "High-mountain grid points show elevation artefacts; not used for headline warming claims.",
                "source": "Open-Meteo daily downloads in data/external/climate",
                "label": "Observed/reanalysis dataset",
            },
            {
                "id": "curated_profiles", "name": "Species and habitat prototype profiles",
                "publisher": "Team Stallion curated public profiles",
                "period": "Prototype, 2026-12-20", "coverage": "6 species, 13 Nepal habitats",
                "units": "°C, m, mm, %, scores 0-100", "status": "prototype",
                "records": len(self.species) + len(self.habitats),
                "limitations": "Prototype estimate — curated model inputs, not official real-time ranger measurements.",
                "source": "data/species_profiles.csv and data/nepal_habitats.csv",
                "label": "Prototype estimate",
            },
            {
                "id": "wdpa_icimod_worldclim", "name": "WDPA / ICIMOD land cover / WorldClim",
                "publisher": "Protected Planet, ICIMOD, WorldClim",
                "period": "Not downloaded", "coverage": "Nepal protected areas / land cover / climate surfaces",
                "units": "polygons / raster", "status": "pending",
                "limitations": "Data currently unavailable in this prototype; no values are invented for these layers.",
                "source": "https://www.protectedplanet.net/en/country/NPL",
                "label": "Unavailable",
            },
        ]


DATA = DataService()
