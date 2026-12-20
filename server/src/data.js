/* Real data loader: species/habitats from repo CSVs, series from external
   dataset CSVs, profiles enriched from the curated frontend data layer.
   This is the bundled fallback source when Supabase is not configured or
   unreachable — same real files seed-supabase.js upserts into Supabase. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { readCsv } = require('./csv');
const ROOT = path.join(__dirname, '..', '..');
const num = v => Number(v);

function loadProfiles() {
  const code = fs.readFileSync(path.join(ROOT, 'frontend/js/data.js'), 'utf8');
  const sandbox = {}; sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.WE.DATA;
}
const PROFILES = loadProfiles();
const OCCURRENCE = JSON.parse(fs.readFileSync(path.join(ROOT,'data/species_habitat_occurrence.json'),'utf8')).records;

function loadSpecies() {
  const gbif = {};
  readCsv(path.join(ROOT, 'data/external/gbif_nepal_species_occurrence_summary.csv'))
    .forEach(r => { gbif[r.species] = num(r.gbif_nepal_records_total); });
  return readCsv(path.join(ROOT, 'data/species_profiles.csv')).map(r => {
    const p = PROFILES.species.find(s => s.name === r.species) || {};
    const genus = r.scientific_name.split(' ').slice(0, 2).join(' ');
    return {
      name: r.species, scientificName: r.scientific_name, iucnStatus: r.iucn_status,
      tempMinC: num(r.temp_min_c), tempMaxC: num(r.temp_max_c),
      elevMinM: num(r.elev_min_m), elevMaxM: num(r.elev_max_m),
      rainMinMm: num(r.rain_min_mm), forestMinPct: num(r.forest_min_pct),
      waterNeed: num(r.water_need), heatSensitivity: num(r.heat_sensitivity),
      gbifNepalRecords: p.gbifNepalRecords != null ? p.gbifNepalRecords : (gbif[genus] || 0),
      description: p.description || '', mainThreats: p.mainThreats || '',
      conservationAction: p.conservationAction || '', research: p.research || null,
      knownHabitats: OCCURRENCE.filter(o=>o.species===r.species&&['confirmed_resident','confirmed_occurrence'].includes(o.category)).map(o=>o.habitat), occurrence: OCCURRENCE.filter(o=>o.species===r.species)
    };
  });
}
function loadHabitats() {
  return readCsv(path.join(ROOT, 'data/nepal_habitats.csv')).map(r => {
    const p = PROFILES.habitats.find(h => h.name === r.habitat) || {};
    return {
      name: r.habitat, region: r.region, lat: num(r.lat), lon: num(r.lon),
      elevationM: num(r.elevation_m), meanTempC: num(r.mean_temp_c),
      rainfallMm: num(r.rainfall_mm), forestCoverPct: num(r.forest_cover_pct),
      waterScore: num(r.water_score), fireRisk: num(r.fire_risk),
      floodRisk: num(r.flood_risk), encroachment: num(r.encroachment), areaKm2: num(r.area_km2),
      research: p.research || null, occurrence: OCCURRENCE.filter(o=>o.habitat===r.habitat)
    };
  });
}
function series(file, valueKey, outKey, fromYear) {
  return readCsv(path.join(ROOT, file))
    .filter(r => num(r.Year) >= fromYear)
    .map(r => ({ year: num(r.Year), [outKey]: Math.round(num(r[valueKey]) * 100) / 100 }));
}
const DATASETS = [
  { key: 'gfw-tree-loss', title: 'Nepal tree-cover loss', source: 'Global Forest Watch via Our World in Data', period: '2001–2024', kind: 'Observed', description: 'Annual tree-cover loss in hectares, with agriculture and wildfire drivers. Tree-cover loss is not automatically deforestation.', records: 24 },
  { key: 'fao-forest-share', title: 'Forest area share', source: 'FAO via Our World in Data', period: '1990–2025', kind: 'Observed', description: 'Forest as share of land area: 40.10% in 1990 to 43.71% in 2025.', records: 36 },
  { key: 'gbif', title: 'Species occurrence records', source: 'GBIF', period: 'Historical records', kind: 'Observed', description: '1,142 mapped occurrence points (downloaded sample of 1,789 total records; tiger/rhino/gharial capped at 300 mapped each). for six focal species. Records are not population size or live locations.', records: 1142 },
  { key: 'nasa-power', title: 'Habitat climate points', source: 'NASA POWER', period: '1981–2025 monthly', kind: 'Observed', description: 'Monthly temperature and rainfall at seven habitat points; Sagarmatha warming about +0.22°C per decade.', records: 7 },
  { key: 'temp-anomaly', title: 'Temperature anomaly', source: 'Our World in Data', period: '1940–2025', kind: 'Observed', description: 'Nepal anomaly −0.02°C in 2001, +0.87°C in 2024, +0.96°C in 2025.', records: 86 },
  { key: 'geoboundaries', title: 'Nepal boundaries', source: 'geoBoundaries', period: 'Current boundaries', kind: 'Observed', description: 'Country outline, 7 provinces and 75 districts used by the real Nepal map.', records: 75 },
  { key: 'profiles', title: 'Species & habitat profiles', source: 'Team Stallion curated from researched sources', period: 'Hackathon build', kind: 'Derived', description: '6 species and 13 habitat profiles with climate tolerances and threat scores derived from actual researched profile ranges. Derived model inputs, not direct official measurements.', records: 19 },
  { key: 'scenario', title: 'Climate scenario projection', source: 'Detector AI auto-filled from actual researched inputs', period: 'Projected (not observed)', kind: 'Projection', description: 'Temperature, rainfall, forest, fire, flood and encroachment pressures automatically filled by Detector AI from actual researched species, habitat, occurrence and national evidence data, each row labelled Projection with Observed/Derived basis. Projected outcome — not an observed future and not a forecast.', records: 0 },
  { key: 'iucn-dnpwc', title: 'Species status & Nepal censuses', source: 'IUCN Red List, DNPWC, WWF/NTNC', period: '2015–2026 assessments/censuses', kind: 'Observed', description: 'IUCN status, global and Nepal populations with year/type labelled (tiger 429 in 2026 survey, rhino 752 in 2021 count, snow leopard 397 in 2025). Full citations in docs/DATA_SOURCES.md.', records: 6 },
  { key: 'protected-areas', title: 'Protected-area profiles', source: 'DNPWC, UNESCO, NTNC', period: 'Current boundaries (Shey Phoksundo revised 2025)', kind: 'Observed', description: 'Category, area, established year, elevation range, districts, key species, threats and management for 13 habitats.', records: 13 },
  { key: 'pending', title: 'Pending datasets', source: 'WDPA / ICIMOD / WorldClim (not yet integrated)', period: '—', kind: 'Unavailable', description: 'Protected-area polygons, land cover and CMIP6 projections are honestly marked unavailable, never invented.', records: 0 }
];
function loadAll() {
  const species = loadSpecies();
  const habitats = loadHabitats();
  const treeCoverLoss = series('data/external/nepal_tree-cover-loss.csv', 'Total', 'hectares', 2001);
  const temperatureAnomaly = series('data/external/climate/nepal_annual-temperature-anomalies.csv', 'Temperature anomaly', 'anomalyC', 2001);
  const forestShare = series('data/external/nepal_forest-area-as-share-of-land-area.csv', 'Share of land covered by forest', 'pct', 1990);
  const totalLoss = Math.round(treeCoverLoss.reduce((a, r) => a + r.hectares, 0));
  return {
    species, habitats, occurrence: OCCURRENCE, datasets: DATASETS, treeCoverLoss, temperatureAnomaly, forestShare,
    stats: {
      tree_cover_loss_ha_2001_2024: totalLoss, agriculture_loss_ha: 23320, wildfire_loss_ha: 4845,
      peak_year: 2009, peak_loss_ha: 5028, loss_2024_ha: 2579,
      forest_share_1990_pct: 40.10, forest_share_2025_pct: 43.71,
      temp_anomaly_2024_c: 0.87, temp_anomaly_2025_c: 0.96, co2_2025_mt: 16.1,
      species_points: 1142, districts: 75, provinces: 7,
      habitats: habitats.length, species: species.length
    },
    speciesPoints: PROFILES.speciesPoints,
    districtGeoJson: PROFILES.districtGeoJson
  };
}
module.exports = { loadAll, ROOT, DATASETS };
