# Wild Escape: Critical Habitat Detector & Alternative Finder

**Team Stallion** | Himalayan White House Pre-Hackathon | Theme: AI for Climate Change

## Problem
Climate change is shrinking and shifting wildlife habitat in Nepal — uphill in
the Himalaya, and under flood, fire and forest loss in the Terai. Rangers and
conservation teams often find out a habitat has become critical too late, and
do not know which alternative habitat to protect next.

## What it does
Select a species and its current Nepal habitat, set a climate scenario
(temperature rise, rainfall change, forest loss, fire/flood/encroachment risk),
and Wild Escape:
1. Predicts **SAFE / WARNING / CRITICAL** with a 0–100 risk score and reasons.
2. Ranks the best **alternative habitats in Nepal** for that species under the
   same climate scenario.

Species: Bengal Tiger, Greater One-horned Rhino, Asian Elephant, Red Panda,
Snow Leopard, Gharial. Nepal habitats only.

## Status
Research and implementation plan complete:
[`docs/RESEARCH_AND_IMPLEMENTATION_PLAN.md`](docs/RESEARCH_AND_IMPLEMENTATION_PLAN.md)
Project build follows that plan during the hackathon build window.

## How to run
To be added with the build (single-file web app + Python model, no API key).

## Data
Public sources, named in the plan: GBIF species occurrences, Protected Planet
(UNEP-WCMC/IUCN WDPA) Nepal protected areas, WorldClim 2.1 climate surfaces,
and curated public Nepal habitat/species profiles for the one-day prototype.
Prototype limits and the production upgrade path are documented in the plan.

## AI tools used
Muse (Meta AI) for research, planning and code assistance, as allowed by the
hackathon rules.
