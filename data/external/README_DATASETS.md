# External datasets stored for Wild Escape

Downloaded 2026-12-20 for the Himalayan White House Pre-Hackathon.
Team Stallion. All datasets below are public/open data; credit the
sources in the app, README and slides.

## Forest loss (downloaded)

Source: Global Forest Watch (2025), processed by Our World in Data.
Underlying data: Hansen/UMD/Google/USGS/NASA Global Forest Change;
tree-cover loss by dominant driver: WRI/Google DeepMind (Sims et al. 2025).
Licence: CC BY 4.0. Tree cover loss is not the same as deforestation:
it includes fire, harvest and natural disturbance.

- `nepal_tree-cover-loss.csv` — Nepal annual tree cover loss (ha),
  2001-2024. Total 2001-2024: 52,133 ha. Peak year 2009: 5,028 ha.
  2024: 2,579 ha.
- `nepal_commodity-driven-deforestation.csv` — Nepal permanent
  agriculture-driven loss (ha), 2001-2024. Total: 23,320 ha.
  2024: 823 ha.
- `nepal_tree-cover-loss-from-wildfires.csv` — Nepal wildfire-driven
  loss (ha), 2001-2024. Total: 4,845 ha. 2024: 504 ha.
- `owid_*_all_countries.csv` — full all-country versions of the above.

## Forest area (downloaded)

Source: FAO Global Forest Resources Assessment via Our World in Data /
World Bank (AG.LND.FRST.ZS). Licence: CC BY 4.0.

- `nepal_forest-area-as-share-of-land-area.csv` — Nepal forest share
  1990-2025: 40.10% (1990) to 43.71% (2025). Nepal's national forest
  share is recovering, so local habitat loss can be hidden by the
  national average — this is exactly why a habitat-level detector
  is needed.

## Habitat / species presence (downloaded)

Source: GBIF occurrence API, country=NP, hasCoordinate=true,
downloaded 2026-12-20. Cite GBIF and the original datasets.

- `gbif_Panthera_tigris_nepal.json` — Bengal tiger, 316 Nepal records
- `gbif_Rhinoceros_unicornis_nepal.json` — greater one-horned rhino, 803
- `gbif_Elephas_maximus_nepal.json` — Asian elephant, 195
- `gbif_Ailurus_fulgens_nepal.json` — red panda, 35
- `gbif_Panthera_uncia_nepal.json` — snow leopard, 12
- `gbif_Gavialis_gangeticus_nepal.json` — gharial, 428
- `gbif_nepal_species_occurrence_summary.csv` — counts summary

Note: occurrence counts show where species were recorded, not
population size. Low counts (snow leopard, red panda) also reflect
how hard these species are to observe.

## Found but not yet downloaded (needs account/key or form)

- Global Forest Watch / Global Nature Watch Data API — district and
  protected-area level tree cover loss tables. Terms require an API
  key per request, so this needs a free GFW account key first.
  Dataset: gadm__tcl__iso_change. Landing: https://globalnaturewatch.org/dashboards/country/NPL/
- Nepal Tree Cover and Forest Loss by Provinces and Districts
  (Hansen GFC 2000-2024), GISGeeks — CSV/GeoJSON by 7 provinces and
  75 districts. Direct download returned the web page instead of the
  file from this system; download in a browser from
  https://gisgeeks.com/datasets/nepal-tree-cover-by-admin
- ICIMOD Land Cover of Nepal 2010 (30 m, Landsat) and NLCMS annual
  land cover 2000-2022 — habitat change layers.
  https://doi.org/10.26066/RDS.9224
- Protected Planet / WDPA Nepal protected-area boundaries —
  https://www.protectedplanet.net/en/country/NPL
- WorldClim 2.1 climate surfaces for temperature/rainfall layers.

## Maps (downloaded)

Source: geoBoundaries gbOpen Nepal (CC BY 4.0), Runfola et al. 2020.
Stored in `maps/`:

- `maps/nepal_country_boundary.geojson` — Nepal outline (ADM0)
- `maps/nepal_provinces.geojson` — 7 provinces (ADM1, detailed)
- `maps/nepal_districts.geojson` — 75 districts (ADM2, 181 KB,
  best for the web app map)
- `maps/nepal_species_occurrence_points.geojson` — 1,142 GBIF
  occurrence points for the 6 species, built from the GBIF JSON
  downloads above (tiger 300, rhino 300, gharial 300, elephant 195,
  red panda 35, snow leopard 12; capped at 300 per species sample)

Not yet downloaded as maps: forest-loss raster/district choropleth
(GISGeeks/GFW, see pending list), protected-area polygons (WDPA),
ICIMOD land-cover raster, WorldClim climate rasters.

## Climate datasets (downloaded 2026-12-20)

Stored in `climate/`:

- `nepal_annual-temperature-anomalies.csv` — Nepal temperature
  anomaly (Our World in Data): -0.02 C in 2001, +0.87 C in 2024,
  +0.96 C in 2025.
- `nepal_annual-co2-emissions-per-country.csv` — Nepal annual CO2
  emissions 1950-2025 (16.1 Mt in 2025).
- `nasa_power_monthly_<place>.json` — NASA POWER monthly temperature,
  rainfall, humidity, solar radiation 1981-2025 for Nepal centre,
  Chitwan, Bardia, Langtang, Annapurna, Sagarmatha, Kanchenjunga.
  Warming per decade at mountain points: Sagarmatha +0.22 C,
  Kanchenjunga +0.20 C, Langtang +0.09 C.
- `openmeteo_daily_<place>_1990_2024.json` + `yearly_climate_<place>.csv`
  — Open-Meteo/ERA5 daily temperature and rainfall. Caution: high
  mountain grid points show elevation artefacts, use NASA POWER and
  the national anomaly series for headline warming claims.
- `climate_trend_summary.csv` — computed yearly trends per place.

## Forest loss x climate link (computed)

- Correlation, temperature anomaly vs wildfire-driven tree loss
  2001-2024: r = 0.49 (moderate). Hotter years, more fire loss.
- Correlation, temperature anomaly vs total tree loss: r = 0.13
  (weak) — total loss is driven more by agriculture (23,320 ha)
  than by temperature directly.
- Model design: habitat risk = forest loss rate + agriculture
  pressure + fire loss + warming rate + rainfall change, per
  species sensitivity. Correlation is not causation; say so to judges.
