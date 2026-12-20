# Wild Escape — Front Page Design Prompt

Copy everything inside the prompt block and give it to any AI designer /
developer / coding agent. Scope is the FRONT PAGE ONLY first.

```text
You are a senior product designer and frontend engineer. Design and build
ONLY the front page (landing / dashboard home) of "Wild Escape" first.
Do not build backend, login, database, or other pages yet. Make it look
premium, human-designed, award-level, and NOT AI-generated-looking.
No generic purple gradients, no glassmorphism overload, no emoji icons,
no lorem ipsum, no fake stock-photo look.

PROJECT
- Name: Wild Escape
- Tagline: Critical Habitat Detector & Alternative Finder
- Team: Team Stallion
- Event: Hackathon, theme AI for Climate Change
- Country: Nepal only
- Users: forest rangers, conservation teams, communities near protected areas
- Problem: Climate change is making Nepal wildlife habitats unsafe through
  warming, rainfall change, forest loss, wildfire, flood and encroachment.
  Rangers may learn a habitat is critical too late and may not know which
  alternative habitat to protect next.
- Solution: User selects a species and habitat only; Detector AI auto-fills the climate scenario,
  detector AI returns SAFE / WARNING / CRITICAL with a 0-100 risk score,
  and Alternative Finder ranks safer habitats for the same species.
- Demo moment: Red Panda in Langtang National Park at +3°C, -30% rainfall,
  40% forest loss = CRITICAL 72/100. Best alternative: Makalu Barun
  National Park, 89% match, SAFE risk 27.
- Species: Bengal Tiger, Greater One-horned Rhino, Asian Elephant,
  Red Panda, Snow Leopard, Gharial.
- Habitats: Chitwan, Bardia, Parsa, Banke, Shuklaphanta, Koshi Tappu,
  Langtang, Sagarmatha, Makalu Barun, Kanchenjunga, Annapurna, Manaslu,
  Shey Phoksundo.
- Real evidence numbers to show:
  * 52,133 ha tree cover loss in Nepal, 2001-2024
  * 23,320 ha agriculture-driven loss
  * 4,845 ha wildfire-driven loss
  * +0.87°C Nepal temperature anomaly in 2024, +0.96°C in 2025
  * 43.71% forest share of land in 2025
  * 1,142 GBIF species occurrence points
  * 75 districts, 13 habitats, 6 species

PRIMARY VISUAL REFERENCE
- Pinterest pin: https://www.pinterest.com/pin/279012139412462383/
  "Travel Dashboard UI Design - Santorini Explorer"
- Recreate its STYLE, not its content: warm ivory canvas, deep navy,
  Aegean blue, sunset gold, painterly travel-journal mood, organic blob
  hero with thick white frame, left vertical navigation rail, weather
  blob overlapping hero, upcoming-trip card overlapping hero, popular
  destination cards, inspiration card, music-player bar, quick-action
  tiles, map promo card, soft clay shadows, large radii, pill buttons,
  circular chevron buttons, handwritten annotation.
- Adapt Santorini to Nepal Himalaya: white peaks, blue sky, Terai green,
  red panda / tiger / rhino / snow leopard imagery or illustrated scenes.
- Motion reference: https://motion.dev/ui
  Use its motion patterns: ticker, typewriter, scramble text, animated
  numbers, carousel, curtains transition, cursor glow, magnetic buttons,
  scroll reveal, split-text hero title.

FREE UI LIBRARIES TO USE / FOLLOW
Use these free/open-source UI libraries and component systems. If the
stack is React, install/use the real library. If vanilla HTML/CSS/JS,
implement the same component patterns in clean CSS/JS and credit them.
Never copy paid/pro components.

1. shadcn/ui - https://ui.shadcn.com/
   Use for: composable accessible components, command palette (Ctrl+K),
   dialog, popover, separator, badge, button variants, card structure.
2. Mantine - https://mantine.dev/
   Use for: stepper, notification, ring progress, segmented control,
   select/combobox, modal, tooltip patterns.
3. Material UI (MUI) - https://mui.com/
   Use for: snackbar, floating action button, chip, linear progress,
   avatar group, elevation/shadow system.
4. Ant Design - https://ant.design/
   Use for: data table, tag, statistic, breadcrumb, pagination,
   drawer, steps, empty state patterns.
5. HeroUI / NextUI - https://www.heroui.com/ and https://nextui.org/
   Use for: polished cards, buttons, inputs, focus states, modern
   rounded component feel.
6. daisyUI - https://daisyui.com/
   Use for: semantic component classes, stats, alert, toggle, menu,
   rating, theme variables.
7. Radix UI - https://www.radix-ui.com/
   Use for: accessible primitives - dropdown, tooltip, popover,
   accordion, tabs, toggle group, dialog focus behaviour.
8. Chakra UI - https://chakra-ui.com/
   Use for: toast, skeleton, accessible focus rings, responsive
   style props thinking.
9. Flowbite - https://flowbite.com/
   Use for: navbar, dropdown, banner, footer blocks, Tailwind-style
   spacing and responsive layout.
10. Uiverse - https://uiverse.io/
    Use for: button shine/press effects, switch, card hover,
    loader, tooltip micro-interactions. Free for personal/commercial.
11. Opensource UI - https://opensourceui.in/components
    Use for: segmented control, download-with-states button, progress
    ring, toast, quiet neutral stage, hairline borders. MIT.
12. Pinterest-style masonry - https://www.pinterest.com/
    Use for: discovery board, variable-height pin cards, 16px radius,
    hover Save button, filter pills, saved board.
13. Leaflet + OpenStreetMap - https://leafletjs.com/
    Use for: interactive Nepal map, district polygons, species points,
    habitat risk markers. Vendor locally for offline demo if possible.
14. Chart.js - https://www.chartjs.org/
    Use for: forest-loss bar chart and warming-anomaly line chart.
15. Lucide - https://lucide.dev/
    Use for: all icons. Outline icons only, no emoji icons.
16. Motion - https://motion.dev/ui
    Use for: ticker, typewriter, scramble text, animated numbers,
    carousel, curtains, cursor, magnetic buttons, scroll reveal.
    Motion+ is paid; implement patterns yourself, do not copy paid code.

DESIGN SYSTEM
- Canvas: warm ivory #FAF6EF
- Primary navy: #103A5C
- Aegean blue: #1B6FA8, bright blue #2A8AC6, sky #7FC3E8
- Sunset gold: #F4B942 / #FFC94D
- Bougainvillea pink accent: #D94F7A, used sparingly
- Safe green: #2E7D4F, warning amber: #D97706, critical red: #B91C1C
- Card white: #FFFFFF, sand: #E8D9BE, muted text: #7A8794
- Typography: elegant serif display for hero and section headings
  (Playfair Display / Georgia style), clean humanist sans for UI
  (Inter / Poppins / Nunito Sans style), handwritten script accent
  (Caveat style) for one annotation only, mono only for formula/code.
- Radius: cards 20-28px, hero blob asymmetric organic radius,
  buttons fully pill, icon buttons circular, nav tiles squircle.
- Shadows: soft, diffused, navy-tinted. No hard black shadows.
- Spacing: generous 20-32px gutters, uncongested text, clear hierarchy.
- Dark theme toggle optional, but default is ivory Santorini style.

FRONT PAGE LAYOUT - BUILD IN THIS ORDER
1. Left navigation rail (desktop)
   - Logo mark + Wild Escape
   - Home (active navy squircle), Detector, Map, Board, Species,
     Habitats, Assistant, Help
   - Icon above tiny label for each item
   - Mobile: becomes bottom navigation bar
2. Dashboard header
   - "Hello, Ranger" greeting, subtitle "Discover safe habitats,
     protect unforgettable wildlife."
   - Long white pill search: "Search habitats..."
   - Circular avatar with white ring
   - Ctrl+K command palette button, theme toggle, live indicator
3. Organic blob hero
   - Painterly Himalaya scene: snow peaks, blue sky, golden sun,
     green hills, river, small village / prayer flags if illustrated
   - Eyebrow: FEATURED HABITAT
   - Huge serif title: Langtang / Nepal
   - Copy: "Red panda forests under a warming sky."
   - Typewriter line: detect critical habitats / find alternative
     homes / protect Nepal wildlife / connect forest loss to warming
   - Pill CTA: "Explore Now" and secondary "Run Demo"
   - Handwritten annotation: "Protect the wild" with sun doodle
   - Circular habitat thumbnails bottom-left, selected one larger
   - Weather blob overlapping right edge: 6°, Sunny, Langtang, Nepal
   - Upcoming Demo Patrol card overlapping lower-right:
     Red Panda, Langtang, CRITICAL 72, Makalu Barun 86%, chevron button
4. Motion ticker
   - Infinite marquee: 52,133 ha lost, +0.87°C warming, 23,320 ha
     agriculture, 4,845 ha wildfire, 1,142 species points, 75 districts
   - Pause on hover, respect reduced motion
5. Evidence stats strip
   - Six stats with animated number counters, table-style dividers
6. Detector workspace (front page core)
   - Left column: 01 Species selector (6 cards with scientific name
     and IUCN status), 02 Habitat dropdown with profile info,
     03 AI auto-filled climate scenario (temperature, rainfall, forest loss,
     fire, flood, encroachment), AI auto-filled scenario table,
     Detect button, Report/JSON/CSV download buttons
   - Centre column: Leaflet Nepal map (75 districts, 1,142 species
     points, 13 risk markers, switch toggle, legend), Chart.js forest
     loss and warming charts with source notes
   - Right column: Detector result (scramble-text status, progress
     ring, gauge, future temp/rain/forest cells, stress factor bars,
     explanation, ranger actions), Alternative habitats ranked list,
     Ask Wild Escape AI chat with suggestion chips
7. Popular Habitats
   - Four destination-style cards: Langtang, Chitwan, Sagarmatha,
     Makalu Barun. Painted/illustrated art area, name, habitat type,
     star rating, circular chevron. Click loads habitat in detector.
8. Inspiration + player + quick actions + map promo
   - Inspiration quote card, music-player pill bar with progress and
     play/pause, four quick-action squircle tiles, Explore the Map card
9. Species carousel
   - Motion-style snap carousel, drag/scroll, each card loads species
10. Insights
    - Three cards: forest loss, heat-fire correlation r=0.49,
      60m to 8,849m no room uphill
11. Species profiles
    - Six profile cards with facts, threats, GBIF records, test button
12. Habitat explorer + scenario comparison tabs
    - Search, region filter, table with live risk, select buttons
    - Comparison table current baseline / AI auto-filled scenario
13. Pinterest discovery board
    - Masonry pins for species and habitats, filter pills
      All/Species/Habitats/Saved, search pill, hover Save button,
      saved protection board count
14. Methodology
    - Four steps, formula block, honest limits alert
15. Datasets
    - Global Forest Watch, FAO, GBIF, geoBoundaries, NASA POWER,
      Open-Meteo cards with source tags
16. Roadmap, FAQ accordion, Team Stallion, footer with library credits
17. Overlays
    - Command palette modal, help drawer, toast, snackbar,
      floating action button, curtain transition on page change

INTERACTIONS
- Every button must work. No dead buttons.
- Species/habitat changes (AI refills scenario) update result, alternatives, map
  markers, explorer table and pins immediately.
- Presets animate with curtain wipe and toast result.
- Search finds habitats and scrolls to detector.
- Save pins persist in localStorage; saved count updates.
- Chat answers offline FAQ if backend/API unavailable.
- Report downloads as text; JSON and CSV exports work.
- Keyboard: Ctrl+K command palette, D detect, R report, ? help, Esc close.
- Scroll reveal, magnetic primary buttons, cursor glow, animated
  counters, scramble status text, typewriter hero line.
- Respect prefers-reduced-motion. Visible focus states everywhere.
- Fully responsive: desktop rail + 3 columns, tablet 2 columns,
  mobile bottom nav + 1 column, no horizontal overflow, no clipped
  text, no overlapping unreadable elements.

CODE REQUIREMENTS
- Front page only first, but structure code for growth:
  index.html, css/tokens.css, css/base.css, css/layout.css,
  css/components.css, css/library-patterns.css, css/pages.css,
  css/pinterest.css, css/motion.css, css/santorini.css,
  css/responsive.css, js/data.js, js/detector.js, js/map.js,
  js/charts.js, js/chat.js, js/report.js, js/ui.js, js/app.js,
  js/motion.js, js/santorini.js
- Detailed, readable, commented code. No minified mystery code.
- No API keys in frontend. No secrets. No fake data presented as real.
- Detector logic must produce CRITICAL 72 for the demo and SAFE for
  all known species-habitat pairs under today scenario.
- Test everything: JS syntax, CSS balance, duplicate IDs, missing
  element references, button clicks, responsive breakpoints, offline
  fallback map/charts, report download, chat fallback.
- Credit all libraries and data sources in footer/README.
- Honest disclaimer: prototype decision support, not official alert.

DELIVERABLE
- Working front page preview first, screenshot/preview in chat,
  then full code files. List libraries used and where each was used.
  State what was tested and what still needs backend integration.
```

## Short version

```text
Design only the front page of Wild Escape, a Nepal critical habitat
detector for Team Stallion. Style: Pinterest Santorini travel dashboard
(pin 279012139412462383) adapted to Himalaya - ivory canvas, navy,
Aegean blue, sunset gold, left nav rail, organic blob hero, weather
blob, popular habitat cards, soft clay cards, pill buttons, serif
headings, handwritten accent. Use free UI libraries: shadcn/ui,
Mantine, Material UI, Ant Design, HeroUI/NextUI, daisyUI, Radix UI,
Chakra UI, Flowbite, Uiverse, Opensource UI, Pinterest masonry,
Leaflet, Chart.js, Lucide, and Motion patterns from motion.dev/ui.
Include detector workspace, map, charts, alternatives, AI chat,
popular habitats, species carousel, Pinterest board, methodology,
datasets, FAQ and footer. Demo: Red Panda Langtang CRITICAL 72,
Makalu Barun alternative 86%. Premium, human-designed, responsive,
accessible, every button working, no AI-looking purple gradients.
```
