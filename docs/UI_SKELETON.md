# Wild Escape UI Skeleton

Layout: header -> evidence stats strip -> 3-column workspace -> footer.
Responsive: 3 columns on desktop, 1 column on mobile.

## Header
Kicker (team/event/theme), serif title "Wild Escape", one-line purpose.

## Stats strip (real data)
Tree cover loss 52,133 ha | warming +0.87 C | agriculture 23,320 ha |
wildfire 4,845 ha | 1,142 species points | forest share 43.71%

## Left column - inputs
01 Species selector: 6 cards (name, scientific name, IUCN status)
02 Habitat dropdown: 13 habitats + profile line
03 AI auto-filled climate scenario table (temperature, rainfall, forest loss,
   fire, flood, encroachment), AI auto-filled scenario,
   Detect button, Download ranger report button

## Centre column - evidence
Leaflet/OpenStreetMap map: 75 districts, 1,142 GBIF points,
13 habitat risk markers (click to select), points toggle, legend.
Chart.js evidence: forest loss bars 2001-2024, warming anomaly line,
source notes under each chart.

## Right column - outputs
Detector AI result: status, risk score, gauge, future temp/rain/forest
vs species needs, stress factor bars, ranger actions.
Alternative habitats: ranked list with match %, status, known tag.
Ask Wild Escape AI: chat log, input, provider fallback note.

## User flow
Pick species + habitat -> AI auto-fills scenario -> detector scores risk ->
map and gauge update -> alternatives ranked -> chat explains,
report downloads.

## Design system
Editorial conservation style: paper #f6f3ea, forest green #123524,
ochre #c98a2d, serif display headings, uppercase section labels,
thin borders, Lucide icons, no emoji, no gradients.
Libraries: Leaflet, Chart.js, Lucide (vendored, offline-capable).
