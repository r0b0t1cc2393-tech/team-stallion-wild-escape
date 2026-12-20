# Wild Escape — Data Sources & Researched Facts

Accessed **2026-12-20**. Authoritative sources first: IUCN Red List, Nepal DNPWC/government censuses, WWF/NTNC, UNESCO, GBIF, Global Forest Watch, FAO, NASA POWER, geoBoundaries. Observed facts are shown separately from derived Detector model inputs in the UI. Labels are observed / derived / projection: Detector output is a climate scenario projection based on actual researched inputs, never presented as an observed future. Unavailable data is marked unavailable, never invented.

## Headline stats — recomputed from dataset files (all match)

| Claim | Recomputed | File |
|---|---|---|
| Tree-cover loss 2001–2024 52,133 ha | 52,133.36 ha | data/external/nepal_tree-cover-loss.csv |
| Permanent agriculture 23,320 ha | 23,320.22 ha | nepal_commodity-driven-deforestation.csv |
| Wildfire 4,845 ha | 4,844.65 ha | nepal_tree-cover-loss-from-wildfires.csv |
| Peak 2009 5,028 ha | 5,028.29 ha (max year) | tree-cover-loss |
| 2024 loss 2,579 ha | 2,578.94 ha | tree-cover-loss |
| Forest share 40.10% (1990) → 43.71% (2025) | 40.098% → 43.713% | nepal_forest-area-as-share-of-land-area.csv (FAO) |
| Temp anomaly −0.02°C 2001, +0.87°C 2024, +0.96°C 2025 | −0.024 / +0.869 / +0.960 | climate/nepal_annual-temperature-anomalies.csv |
| GBIF 1,142 points | 1,142 mapped features = downloaded sample of 1,789 total records (tiger 316, rhino 803, elephant 195, red panda 35, snow leopard 12, gharial 428; tiger/rhino/gharial capped 300 mapped each) | gbif summary + occurrence GeoJSON |

Tree-cover loss ≠ deforestation. GBIF records ≠ population or live locations.

## Species (researched)

### Bengal Tiger

- **iucnAssessment:** Endangered (A2abcd), assessed 2021, published 2022
- **globalPopulation:** 2,608–3,905 mature individuals (best 3,140); trend decreasing
- **nepalPopulation:** 429 estimated (National Tiger and Prey Base Survey 2026); 355 adults in 2022 census; up from 121 in 2009/10
- **nepalDistribution:** Chitwan, Bardiya, Parsa, Banke and Shuklaphanta NPs plus Terai Arc corridors; rare high record at 3,165 m (2020)
- **elevationNote:** IUCN global 0–4,500 m; Nepal core Terai/Churia mostly below ~700 m (detector range is prototype input)
- **habitatType:** Terai tall grassland, riverine and sal forest, wetlands
- **diet:** Deer, wild pig and other ungulates
- **sizeWeight:** Males 2.7–3.1 m incl. tail, 180–260 kg; females 100–160 kg
- **lifespan:** 10–15 years in the wild
- **threats:** Poaching/illegal trade, habitat fragmentation, prey depletion, human–tiger conflict, invasive plants, floods/fire
- **conservation:** Tiger Conservation Action Plan 2023–2032: corridors, anti-poaching, prey restoration, conflict mitigation
- **climateSensitivity:** Floods, drying wetlands, invasives and grassland change reduce prey/habitat; warming may push tigers upslope into conflict zones
- **Sources:** https://www.iucnredlist.org/species/15955/214862019, https://www.worldwildlife.org/news/press-releases/nepal-nearly-triples-wild-tiger-population/

### Greater One-horned Rhino

- **iucnAssessment:** Vulnerable (B2ab(iii)), assessed 2018, published 2019
- **globalPopulation:** ~4,075 total (Mar 2025 estimate); 2,100–2,200 mature at assessment; trend increasing
- **nepalPopulation:** 752 in National Rhino Count 2021 (Chitwan 694, Bardiya 38, Shuklaphanta 17, Parsa 3); 645 in 2015
- **nepalDistribution:** Chitwan (vast majority), Bardiya, Shuklaphanta, Parsa and buffer forests
- **elevationNote:** IUCN global 0–415 m floodplain
- **habitatType:** Alluvial tall grassland, riverine forest, wetlands and wallows
- **diet:** Grazer: grasses, leaves, twigs, fruit, aquatic plants
- **sizeWeight:** 3.0–3.8 m long, 1.7–2.0 m shoulder, 1,800–2,800 kg
- **lifespan:** 35–45 years in the wild
- **threats:** Horn poaching, grassland/wetland loss, invasive plants, severe floods, conflict, concentration in Chitwan
- **conservation:** Rhino Conservation Action Plan 2024–2034: protection, grassland management, translocation
- **climateSensitivity:** Severe floods/invasives in Chitwan; drought/fire and small populations elsewhere; modelled suitable-habitat decline by 2050–2070
- **Sources:** https://www.iucnredlist.org/species/19496/18494149, https://www.ntnc.org.np/news/752-one-horned-rhinos-nepal-determined-national-rhino-count-2021

### Asian Elephant

- **iucnAssessment:** Endangered (A2c), assessed 2019, published 2020
- **globalPopulation:** ~48,000–52,000 wild individuals around assessment; trend decreasing
- **nepalPopulation:** ~200 resident wild elephants plus ~130–150 transboundary migrants/yr from India (DNPWC/DoFSC 2025 cited); other reviews 200–250 — definitions differ
- **nepalDistribution:** Terai/Chure: Koshi Tappu–Jhapa east, Chitwan–Parsa centre, Banke–Bardiya west, Shuklaphanta far west; India corridors
- **elevationNote:** IUCN global 0–3,000 m; Nepal core Terai/Chure lowlands
- **habitatType:** Grassland–forest mosaic, sal/riverine forest, wetlands; needs large connected ranges
- **diet:** Generalist herbivore ~150 kg vegetation/day: grasses, browse, bark, fruit, bamboo, crops
- **sizeWeight:** Males ~2.7 m shoulder, ~3,600 kg; females ~2.4 m, ~2,700 kg
- **lifespan:** ~60 years in the wild
- **threats:** Habitat fragmentation/blocked corridors, human–elephant conflict, poaching, road/rail collisions, mining/agriculture expansion
- **conservation:** Elephant Conservation Action Plan 2025–2035: corridors, conflict mitigation, transboundary cooperation
- **climateSensitivity:** Drought/heat/flood change water and forage, intensifying farm movements and conflict; fragmentation limits range shifts
- **Sources:** https://www.iucnredlist.org/species/7140/45818198, https://ielc.libguides.com/sdzg/factsheets/asianelephant

### Red Panda

- **iucnAssessment:** Endangered (A2cde+3cde+4cde), assessed 2015, errata 2017
- **globalPopulation:** No reliable current count; commonly cited <10,000 mature individuals; trend decreasing
- **nepalPopulation:** 317–552 estimated (2022 synthesis); no precise national census — display as range, not census
- **nepalDistribution:** ~24 mountain districts; Langtang, Sagarmatha, Makalu Barun, Kanchenjunga, Annapurna, Manaslu and community forests; Panchthar–Ilam–Taplejung stronghold
- **elevationNote:** IUCN limits 2,500–4,800 m; literature 2,200–4,800 m; Nepal preference ~2,400–3,900 m (detector range is prototype input)
- **habitatType:** Cool temperate montane forest with dense bamboo understorey and mature hollow trees
- **diet:** Mostly bamboo leaves/shoots; fruit, berries, acorns, insects, eggs
- **sizeWeight:** Head-body 50–65 cm, tail 30–50 cm, 3–6.2 kg
- **lifespan:** Usually 8–10 years, up to ~14 in the wild
- **threats:** Forest loss/fragmentation, grazing, firewood collection, poaching/pet trade, free-ranging dogs, small isolated populations
- **conservation:** Legal protection, community Forest Guardians, habitat/corridor work; Nepal action plan 2019–2023 (successor unavailable)
- **climateSensitivity:** High: narrow cool/bamboo niche; warming pushes habitat upslope; landslides, flash floods, fire, invasives fragment forest
- **Sources:** https://www.iucnredlist.org/species/714/110023718, https://www.researchgate.net/publication/366697408_Status_Distribution_and_Threats_of_Red_Panda_Ailurus_fulgens_Cuvier_1825_in_Nepal

### Snow Leopard

- **iucnAssessment:** Vulnerable (C1), latest assessment 2026; 2017 assessment also Vulnerable
- **globalPopulation:** 5,352–7,006 mature individuals (best 6,118, 2026 assessment); trend decreasing — higher figure reflects better assessment, not proven recovery
- **nepalPopulation:** 397 estimated (95% CI 331–476), released 2025 from 2015–2024 studies; ~43% of potential habitat covered
- **nepalDistribution:** Northern Himalayan belt: Kanchenjunga to Api Nampa, Makalu, Sagarmatha, Langtang, Manaslu, Annapurna, Shey Phoksundo stronghold; ~42% potential habitat outside PAs
- **elevationNote:** Nepal primary 3,000–5,000 m; IUCN global 540–5,858 m (detector range is prototype input)
- **habitatType:** Alpine cliffs, ridges, rocky slopes and high pastures near/above treeline
- **diet:** Blue sheep, Himalayan tahr, ibex, marmots, pikas, hares; sometimes livestock
- **sizeWeight:** Head-body 75–150 cm + 80–105 cm tail; typically 30–50 kg
- **lifespan:** ~15–18 years, poorly known in the wild
- **threats:** Retaliatory killing for livestock loss, poaching/fur trade, prey depletion, fragmentation, climate alpine change
- **conservation:** Snow Leopard Conservation Action Plan 2024–2030: monitoring, prey/rangeland, conflict mitigation/insurance
- **climateSensitivity:** High: warming raises treeline, shrinks alpine habitat, shifts snow/prey, increases livestock and common-leopard overlap
- **Sources:** https://www.iucnredlist.org/species/22732/300410481, https://www.downtoearth.org.in/wildlife-biodiversity/nepal-home-to-nearly-400-snow-leopards-finds-survey

### Gharial

- **iucnAssessment:** Critically Endangered (A2bce), assessed 2017, published 2019
- **globalPopulation:** 300–900 mature individuals (best ~650, 2010–2017 surveys); Critically Depleted, highly conservation-dependent
- **nepalPopulation:** No single national census; 366 all ages counted Rapti+Narayani rivers Dec 2025 (352 in Dec 2024) — Chitwan river-system count, not Nepal total
- **nepalDistribution:** Rapti–Narayani stronghold in/around Chitwan; also Babai (Bardiya) and other Terai river stretches
- **elevationNote:** Historical range below 500 m
- **habitatType:** Deep clear perennial rivers with pools and exposed sandy nesting banks
- **diet:** Fish specialist; juveniles also insects, crustaceans, frogs
- **sizeWeight:** Females 2.6–4.5 m, males 3–6 m; adults often ~159–181 kg
- **lifespan:** Estimated 40–60 years; exact wild ages rarely known
- **threats:** Dams/water extraction, sand mining, gill nets, fish depletion, pollution, nest flooding/egg predation, tiny fragmented populations
- **conservation:** Kasara breeding centre head-starting/releases, annual river counts, nest/bank protection; action plan 2018–2022 (successor unavailable)
- **climateSensitivity:** Very high: flash floods destroy nests, drought reduces deep pools/fish, flow change removes sandbanks
- **Sources:** https://ielc.libguides.com/sdzg/factsheets/gharial/population, https://kathmandupost.com/province-no-3/2025/12/22/gharial-numbers-up-but-fall-in-narayani

## Habitats (researched)

Common area/elevation source: DNPWC (2019) protected-area table + DNPWC GIS Database Report (2020). No authoritative park-wide climate normals exist for these 13 areas; station proxies are labelled as proxies, mountain-park normals marked unavailable.

### Chitwan National Park

- **category:** National Park (IUCN II), UNESCO World Heritage since 1984
- **established:** 1973 — Nepal's first national park
- **areaNote:** 952.63 km²
- **elevationRange:** 150–815 m
- **districts:** Chitwan, Nawalpur, Makwanpur, Parsa
- **keySpecies:** Rhino, tiger, gharial, elephant, sloth bear, dhole, Bengal florican, Gangetic dolphin
- **threats:** Poaching, firewood/grazing, human–wildlife conflict, tourism, effluent pollution, invasive Mikania
- **management:** DNPWC
- **climateNote:** No park-wide normal; study 2000–2010 rainfall ~2,250 mm/yr, subtropical monsoon
- **Sources:** https://whc.unesco.org/document/197291

### Bardia National Park

- **category:** National Park (IUCN II)
- **established:** 1988 as NP (wildlife reserve 1976/1982)
- **areaNote:** 968 km²
- **elevationRange:** 152–1,441 m
- **districts:** Bardiya (buffer toward Surkhet)
- **keySpecies:** Tiger, elephant, rhino (reintroduced), Gangetic dolphin, gharial, swamp deer, Bengal florican
- **threats:** Poaching, grazing, illegal fishing, hydropower/river diversion, highway through park
- **management:** DNPWC
- **climateNote:** Nearest station Nepalgunj (165 m) WMO 1991–2020: 24.6°C, 1,476 mm/yr — station proxy, not park average
- **Sources:** https://www.keybiodiversityareas.org/en/site/factsheet/14324/site

### Parsa National Park

- **category:** National Park (IUCN II)
- **established:** 1984 reserve; expanded 2015; NP 2017
- **areaNote:** 627.39 km²
- **elevationRange:** 435–950 m (profile; DNPWC table differs)
- **districts:** Parsa, Makwanpur, Bara
- **keySpecies:** Tiger, elephant, gaur, sambar, leopard, sloth bear, giant hornbill
- **threats:** Wood collection, poaching, grazing, transboundary timber trade, conflict
- **management:** DNPWC
- **climateNote:** Nearest station Simara (137 m): 24.4°C, 1,807 mm/yr — station proxy
- **Sources:** https://en.wikipedia.org/wiki/Parsa_National_Park

### Banke National Park

- **category:** National Park (IUCN II)
- **established:** 12 July 2010 — Nepal's 10th NP
- **areaNote:** 550 km²
- **elevationRange:** 153–1,247 m
- **districts:** Banke core; buffer Banke, Dang, Salyan
- **keySpecies:** Tiger, four-horned antelope, elephant, striped hyena, pangolin, leopard cat
- **threats:** Poaching, hunting, grazing, corridor fragmentation
- **management:** DNPWC
- **climateNote:** Nearest station Nepalgunj (165 m): 24.6°C, 1,476 mm/yr — station proxy
- **Sources:** https://faolex.fao.org/docs/pdf/nep220086.pdf

### Shuklaphanta National Park

- **category:** National Park (IUCN II)
- **established:** 1976 reserve; NP 2017
- **areaNote:** 305 km²
- **elevationRange:** 174–1,386 m (profile; DNPWC table differs)
- **districts:** Kanchanpur
- **keySpecies:** Swamp deer (world's largest herd 2,000+), tiger, elephant, rhino, hispid hare, Bengal florican
- **threats:** Wood collection, grazing, crop-raiding, timber trade, grassland succession/fire
- **management:** DNPWC
- **climateNote:** Nearest station Dhangadhi (184 m): 24.2°C, 1,851 mm/yr — station proxy
- **Sources:** https://www.nepalnationalparks.com/parks/shuklaphanta

### Koshi Tappu Wildlife Reserve

- **category:** Wildlife Reserve (IUCN IV), Ramsar site since 1987
- **established:** 1976
- **areaNote:** 175 km²
- **elevationRange:** 80–100 m
- **districts:** Sunsari, Saptari, Udayapur (Sapta Koshi floodplain)
- **keySpecies:** Wild water buffalo (last Nepal population), fishing cat, Gangetic dolphin, gharial, migratory waterbirds
- **threats:** Grazing + buffalo hybridisation, overfishing, flooding/river shift, invasives, transmission lines
- **management:** DNPWC
- **climateNote:** Nearest station Biratnagar (72 m): 24.9°C, 1,757 mm/yr — station proxy
- **Sources:** https://nepjol.info/index.php/NJBS/article/download/41712/31694

### Langtang National Park

- **category:** National Park (IUCN II)
- **established:** 1976 — Nepal's first Himalayan NP
- **areaNote:** 1,710 km²
- **elevationRange:** 792–7,245 m (Langtang Lirung)
- **districts:** Nuwakot, Rasuwa, Sindhupalchok
- **keySpecies:** Red panda, snow leopard, Himalayan black bear, musk deer, tahr, goral, serow
- **threats:** Musk poaching, medicinal-plant collection, garbage, crop-raiding, timber trade, glacial flood hazard
- **management:** DNPWC
- **climateNote:** No representative park climate normal available — not invented
- **Sources:** http://amarnepal.com/conservation/langtang

### Sagarmatha National Park

- **category:** National Park (IUCN II), UNESCO World Heritage since 1979
- **established:** 19 July 1976
- **areaNote:** 1,148 km² (DNPWC; UNESCO property lists 1,244 km²)
- **elevationRange:** 2,845–8,848 m (Everest)
- **districts:** Solukhumbu
- **keySpecies:** Snow leopard, red panda, musk deer, tahr, Himalayan black bear, impeyan pheasant
- **threats:** Tourism, waste, fuelwood felling, grazing, glacier retreat
- **management:** DNPWC
- **climateNote:** No park-wide climate normal available
- **Sources:** https://whc.unesco.org/en/list/120

### Makalu Barun National Park

- **category:** National Park (IUCN II)
- **established:** 1992 (conservation area gazetted 1991)
- **areaNote:** 1,500 km²
- **elevationRange:** 435–8,463 m (Mt. Makalu) — only PA on Earth with >8,000 m gain
- **districts:** Solukhumbu, Sankhuwasabha
- **keySpecies:** Snow leopard, red panda, musk deer, Himalayan black bear, clouded leopard, satyr tragopan
- **threats:** Encroachment, slash-and-burn, poaching, medicinal-plant collection, timber trade
- **management:** DNPWC
- **climateNote:** No park-wide climate normal available
- **Sources:** https://pdfs.semanticscholar.org/93ba/ba51f34942a821d553dbdf0d27939f034252.pdf

### Kanchenjunga Conservation Area

- **category:** Conservation Area (IUCN VI)
- **established:** 1997
- **areaNote:** 2,035 km²
- **elevationRange:** 1,200–8,586 m (Kangchenjunga)
- **districts:** Taplejung
- **keySpecies:** Snow leopard, red panda, musk deer, blue sheep, tahr, blood pheasant
- **threats:** Grazing, musk poaching, hunting, medicinal-plant collection, transboundary trade, snow-leopard conflict
- **management:** Kanchenjunga Conservation Area Management Council (community, since 2006)
- **climateNote:** Gateway Taplejung station (1,744 m): 16.8°C, 1,916 mm/yr — much of CA is higher/colder
- **Sources:** https://pdfs.semanticscholar.org/b2fd/1fd16bbd32ecc2a7ceb98802a98c95d14514.pdf

### Annapurna Conservation Area

- **category:** Conservation Area (IUCN VI) — Nepal's largest PA
- **established:** ACAP pilot 1986; gazetted 1992
- **areaNote:** 7,629 km²
- **elevationRange:** 790–8,091 m (Annapurna I)
- **districts:** Manang, Mustang, Kaski, Myagdi, Lamjung
- **keySpecies:** Snow leopard, blue sheep, musk deer, red panda, tahr (128 mammals, 521 birds recorded)
- **threats:** Tourism, waste, wood collection, poaching, road building
- **management:** NTNC via ACAP
- **climateNote:** No park-wide normal (wet south vs rain-shadow Mustang); Pokhara gateway 21.5°C, 3,866 mm/yr is NOT ACA climate
- **Sources:** https://rhinoresourcecenter.com/wp-content/uploads/2025/10/2024-Nepal-Annual-Report-part-REF.pdf

### Manaslu Conservation Area

- **category:** Conservation Area (IUCN VI)
- **established:** 28 Dec 1998
- **areaNote:** 1,663 km²
- **elevationRange:** 1,360–8,163 m (Mt. Manaslu)
- **districts:** Northern Gorkha (Tsum/Nubri)
- **keySpecies:** Snow leopard, red panda, musk deer, blue sheep, tahr, grey wolf
- **threats:** Grazing, musk poaching, hunting, medicinal-plant collection, tourism/waste, glacier retreat
- **management:** NTNC via MCAP
- **climateNote:** No park-wide climate normal available
- **Sources:** https://rhinoresourcecenter.com/wp-content/uploads/2025/10/2024-Nepal-Annual-Report-part-REF.pdf

### Shey Phoksundo National Park

- **category:** National Park (IUCN II); Phoksundo Lake Ramsar 2007
- **established:** 1984
- **areaNote:** 2,711.61 km² current — 843.36 km² split to Chhayanath NP in 2025 (was 3,555 km²)
- **elevationRange:** 2,130–6,885 m (Kanjiroba Himal)
- **districts:** Dolpa (Mugu part removed 2025)
- **keySpecies:** Snow leopard (~90, 2019–22 study), blue sheep, musk deer, grey wolf, argali, red panda
- **threats:** Grazing, musk poaching, blue-sheep hunting, medicinal-plant collection, retaliatory killing, limited infrastructure
- **management:** DNPWC
- **climateNote:** Regional proxy Jumla (2,363 m): 13.1°C, 804 mm/yr — arid interior drier; not park normal
- **Sources:** https://risingnepaldaily.com/news/67826, https://en.wikipedia.org/wiki/Shey_Phoksundo_National_Park

## Corrections made 2026-12-20
- Shey Phoksundo area 3,555 → **2,712 km²** (843.36 km² split to Chhayanath NP, 2025).
- GBIF wording: 1,142 **mapped sample** of 1,789 records, caps disclosed.
- Species elevation: researched ranges shown separately; Detector tolerance ranges remain labelled prototype inputs (demo unchanged CRITICAL 72 / Makalu 86).
- Tiger Nepal latest 429 (2026 survey) supersedes 355 (2022) as latest; both shown with years.
- Red panda Nepal 317–552 estimate (no census) and gharial river count (not national total) labelled uncertain.


## Species–location accuracy rule

Animals are displayed **only** where reliable scientific/official records establish occurrence (`data/species_habitat_occurrence.json`, verified 2026-12-20; DNPWC/NTNC/IUCN/peer-reviewed sources per record). Categories are shown separately: confirmed resident, confirmed occurrence, corridor/surrounding, historical, and potential habitat (not confirmed). Potential/historical/corridor is never presented as confirmed presence. No record means: **"Distribution information not sufficiently verified."** Examples: Bengal tiger only Chitwan/Bardia/Parsa/Banke/Shuklaphanta (not Sagarmatha/Langtang resident); snow leopard high Himalaya only (not Terai); rhino Chitwan/Bardia/Shuklaphanta/Parsa; gharial resident Chitwan/Bardia, Koshi historical, Shuklaphanta translocated occurrence; red panda Shey Phoksundo potential only. Uncertain assignments are excluded rather than invented.
