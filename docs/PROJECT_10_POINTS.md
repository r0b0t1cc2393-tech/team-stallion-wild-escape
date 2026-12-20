# Wild Escape — Project in 10 Points
Team Stallion | Full-stack web app | AI for Climate Change

1. **Problem:** Climate change is making Nepal wildlife habitats unsafe — heat,
   less rain, forest loss, fire and flood. Rangers find out too late.
2. **Our solution:** Wild Escape detects if a habitat is SAFE, WARNING or
   CRITICAL, and finds the best alternative habitat in Nepal for that species.
3. **Users:** Forest rangers, conservation teams and communities near
   protected areas.
4. **Species & place:** Multi-species selector — Tiger, Rhino, Elephant,
   Red Panda, Snow Leopard, Gharial. Nepal habitats only.
5. **Frontend (what user sees):** HTML + CSS + JavaScript dashboard — species
   selector, Nepal map, climate sliders, risk gauge, alternative habitat
   cards, ranger report. No build step, fast and demo-safe.
6. **Backend (server brain):** Python + FastAPI. APIs: /api/species,
   /api/habitats, /api/predict, /api/alternatives, /api/reports. It receives
   the scenario, calls the AI model and returns JSON. FastAPI also gives
   automatic API docs at /docs for judges.
7. **How AI works:** Training data = species x habitat x climate scenarios.
   Features: temperature rise, rainfall change, forest loss, fire, flood,
   encroachment, plus heat/rain/forest/water/elevation stress. A decision-tree
   classifier (scikit-learn) learns SAFE / WARNING / CRITICAL patterns and
   predicts a 0-100 risk score with reasons. Prototype scenario data is
   labelled honestly; production upgrade uses GBIF + WorldClim + Protected
   Planet raster data.
8. **Alternative Finder:** The same AI scores every other Nepal habitat for
   that species under the same climate scenario and ranks the best matches,
   marking known presence vs potential habitat.
9. **Database:** SQLite (zero-setup file database, perfect for hackathon).
   Tables: species, habitats, scenarios, reports. Seeded from public data —
   GBIF, Protected Planet (WDPA), WorldClim. Upgrade path: PostgreSQL.
10. **Platforms & submission:** Frontend HTML/CSS/JS, backend Python FastAPI,
    AI Python scikit-learn, database SQLite, map Leaflet/OpenStreetMap with
    offline schematic fallback, demo on laptop at localhost, code + data +
    README on GitHub (team-stallion-wild-escape) by 16:50. No API key, no
    login, works offline for the demo.
