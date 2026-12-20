/* Wild Escape application controller.
   State, rendering, events, explorer, comparison and init. */
window.WE = window.WE || {};

WE.App = (function () {
  'use strict';

  var state = {
    species: 'Red Panda',
    habitat: 'Langtang National Park',
    scenario: {
      tempRise: 3,
      rainChange: -30,
      forestLoss: 40,
      fire: 10,
      flood: 0,
      encroachment: 10
    },
    result: null,
    alternatives: []
  };

  var presets = {
    today: { tempRise: 0, rainChange: 0, forestLoss: 0, fire: 0, flood: 0, encroachment: 0 },
    y2035: { tempRise: 1.5, rainChange: -10, forestLoss: 15, fire: 10, flood: 10, encroachment: 10 },
    y2050: { tempRise: 3, rainChange: -30, forestLoss: 40, fire: 25, flood: 20, encroachment: 25 },
    demo: { tempRise: 3, rainChange: -30, forestLoss: 40, fire: 10, flood: 0, encroachment: 10 }
  };

  var sliderIds = {
    tempRise: 'tempSlider',
    rainChange: 'rainSlider',
    forestLoss: 'forestSlider',
    fire: 'fireSlider',
    flood: 'floodSlider',
    encroachment: 'encSlider'
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(text) {
    return WE.Chat.escapeHtml(text);
  }

  function speciesClass(name) {
    return 'species-' + name.toLowerCase().replace(/[^a-z]+/g, '-');
  }

  function renderSpecies() {
    var container = $('speciesGrid');
    if (!container) return;
    container.innerHTML = WE.DATA.species.map(function (species) {
      var active = species.name === state.species ? ' active' : '';
      return '<button type="button" class="species-card ' +
        speciesClass(species.name) + active +
        '" data-species="' + escapeHtml(species.name) +
        '" aria-pressed="' + (species.name === state.species) + '">' +
        '<span class="species-name">' + escapeHtml(species.name) + '</span>' +
        '<span class="species-latin">' + escapeHtml(species.scientificName) + '</span>' +
        '<span class="species-iucn">' + escapeHtml(species.iucnStatus) + '</span>' +
        '</button>';
    }).join('');
    container.querySelectorAll('.species-card').forEach(function (card) {
      card.addEventListener('click', function () {
        selectSpecies(card.dataset.species);
      });
    });
  }

  function renderHabitatOptions() {
    var select = $('habitatSelect');
    if (!select) return;
    var species = WE.Detector.findSpecies(state.species);
    select.innerHTML = WE.DATA.habitats.map(function (habitat) {
      var known = species.knownHabitats.indexOf(habitat.name) !== -1;
      return '<option value="' + escapeHtml(habitat.name) + '"' +
        (habitat.name === state.habitat ? ' selected' : '') + '>' +
        escapeHtml(habitat.name) + (known ? ' ★' : '') + '</option>';
    }).join('');
  }

  function renderHabitatInfo() {
    var habitat = WE.Detector.findHabitat(state.habitat);
    var element = $('habitatInfo');
    if (!habitat || !element) return;
    element.innerHTML =
      '<b>' + escapeHtml(habitat.region) + '</b> · ' +
      habitat.elevationM.toLocaleString() + ' m elevation<br>' +
      habitat.meanTempC + '°C mean temperature · ' +
      habitat.rainfallMm.toLocaleString() + ' mm rainfall<br>' +
      habitat.forestCoverPct + '% forest cover · water score ' +
      habitat.waterScore + '/100<br>' +
      'Area ' + habitat.areaKm2.toLocaleString() + ' km² · fire risk ' +
      habitat.fireRisk + ' · flood risk ' + habitat.floodRisk +
      ' · encroachment ' + habitat.encroachment;
  }

  function readSliders() {
    Object.keys(sliderIds).forEach(function (key) {
      var slider = $(sliderIds[key]);
      if (slider) {
        state.scenario[key] = Number(slider.value);
      }
    });
    return state.scenario;
  }

  function writeSliders() {
    Object.keys(sliderIds).forEach(function (key) {
      var slider = $(sliderIds[key]);
      if (slider) {
        slider.value = state.scenario[key];
      }
    });
    WE.UI.paintAllSliders();
    renderSliderLabels();
  }

  function renderSliderLabels() {
    var labels = {
      tempValue: '+' + Number(state.scenario.tempRise).toFixed(1) + '°C',
      rainValue: state.scenario.rainChange + '%',
      forestValue: state.scenario.forestLoss + '%',
      fireValue: '+' + state.scenario.fire,
      floodValue: '+' + state.scenario.flood,
      encValue: '+' + state.scenario.encroachment
    };
    Object.keys(labels).forEach(function (id) {
      var element = $(id);
      if (element) element.textContent = labels[id];
    });
  }

  function statusColor(status) {
    return WE.Map.statusColor(status);
  }

  function renderResult() {
    var result = state.result;
    if (!result) return;
    var color = statusColor(result.status);
    var status = $('resultStatus');
    if (WE.Motion) {
      WE.Motion.scramble(status, result.status);
    } else {
      status.textContent = result.status;
    }
    status.style.color = color;
    $('resultScore').textContent =
      result.species + ' in ' + result.habitat +
      ' — risk score ' + result.riskScore + '/100';
    var gauge = $('gaugeFill');
    gauge.style.width = result.riskScore + '%';
    gauge.style.background = color;
    var ring = $('ringValue');
    if (ring) {
      ring.style.stroke = color;
      ring.style.strokeDashoffset =
        239 - (239 * result.riskScore / 100);
    }
    var ringText = $('ringText');
    if (ringText) ringText.textContent = result.riskScore;
    $('futureTemp').textContent = result.futureTempC + '°C';
    $('futureRain').textContent =
      result.futureRainMm.toLocaleString() + ' mm';
    $('futureForest').textContent = result.futureForestPct + '%';
    var species = WE.Detector.findSpecies(result.species);
    $('futureTempNeed').textContent =
      'species range ' + species.tempMinC + '–' + species.tempMaxC + '°C';
    $('futureRainNeed').textContent =
      'needs at least ' + species.rainMinMm.toLocaleString() + ' mm';
    $('futureForestNeed').textContent =
      'needs at least ' + species.forestMinPct + '% forest';
    $('reasons').innerHTML = result.reasons.map(function (reason) {
      var value = Math.round(reason.stress);
      return '<div class="bar-row"><span>' +
        escapeHtml(reason.factor) + '</span>' +
        '<span class="bar"><div style="width:' + value + '%"></div></span>' +
        '<b>' + value + '</b></div>';
    }).join('');
    $('rangerActions').innerHTML = result.actions.map(function (action) {
      return '<li>' + escapeHtml(action) + '</li>';
    }).join('');
    $('resultExplanation').textContent = result.explanation;
    var badge = $('resultBadge');
    if (badge) {
      badge.textContent = result.knownHabitat
        ? 'Known habitat'
        : 'Outside known habitat';
      badge.className = 'badge ' +
        (result.knownHabitat ? 'badge-safe' : 'badge-warning');
    }
  }

  function renderAlternatives() {
    var container = $('alternativesList');
    if (!container) return;
    container.innerHTML = state.alternatives.map(function (alt, index) {
      var badgeClass = alt.status === 'CRITICAL'
        ? 'badge-critical'
        : alt.status === 'WARNING' ? 'badge-warning' : 'badge-safe';
      return '<div class="alt-item">' +
        '<div class="alt-rank">' + (index + 1) + '</div>' +
        '<div class="alt-main">' +
          '<div class="alt-name">' + escapeHtml(alt.habitat) + '</div>' +
          '<div class="alt-meta">' + escapeHtml(alt.region) + ' · ' +
            alt.elevationM.toLocaleString() + ' m · ' +
            alt.areaKm2.toLocaleString() + ' km²</div>' +
          '<div class="mt-2"><span class="badge ' + badgeClass + '">' +
            alt.status + ' risk ' + alt.riskScore + '</span> ' +
            (alt.knownHabitat
              ? '<span class="badge badge-forest">Known habitat</span>'
              : '') +
          '</div>' +
        '</div>' +
        '<div class="alt-match">' + alt.matchPct + '%' +
          '<small>match</small></div>' +
      '</div>';
    }).join('');
  }

  function renderComparison() {
    var body = $('comparisonBody');
    if (!body) return;
    var rows = WE.Detector.compareScenarios(
      state.species,
      state.habitat,
      [
        { label: 'Today', scenario: presets.today },
        { label: '2035 moderate', scenario: presets.y2035 },
        { label: '2050 severe', scenario: presets.y2050 },
        { label: 'Your scenario', scenario: state.scenario }
      ]
    );
    body.innerHTML = rows.map(function (row) {
      var badgeClass = row.status === 'CRITICAL'
        ? 'badge-critical'
        : row.status === 'WARNING' ? 'badge-warning' : 'badge-safe';
      return '<tr><td><b>' + escapeHtml(row.label) + '</b></td>' +
        '<td><span class="badge ' + badgeClass + '">' +
          row.status + '</span></td>' +
        '<td class="num">' + row.riskScore + '</td>' +
        '<td class="num">' + row.futureTempC + '°C</td>' +
        '<td class="num">' + row.futureRainMm.toLocaleString() + ' mm</td>' +
        '<td class="num">' + row.futureForestPct + '%</td></tr>';
    }).join('');
  }

  function renderExplorer() {
    var body = $('explorerBody');
    if (!body) return;
    var query = ($('explorerSearch').value || '').toLowerCase();
    var region = $('explorerRegion').value;
    var risks = WE.Detector.allHabitatRisks(state.species, state.scenario);
    var byName = {};
    risks.forEach(function (risk) { byName[risk.habitat] = risk; });
    var rows = WE.DATA.habitats.filter(function (habitat) {
      var matchesQuery =
        habitat.name.toLowerCase().indexOf(query) !== -1 ||
        habitat.region.toLowerCase().indexOf(query) !== -1;
      var matchesRegion = region === 'all' || habitat.region === region;
      return matchesQuery && matchesRegion;
    });
    body.innerHTML = rows.map(function (habitat) {
      var risk = byName[habitat.name];
      return '<tr>' +
        '<td><span class="risk-dot" style="background:' +
          statusColor(risk.status) + '"></span><b>' +
          escapeHtml(habitat.name) + '</b></td>' +
        '<td>' + escapeHtml(habitat.region) + '</td>' +
        '<td class="num">' + habitat.elevationM.toLocaleString() + ' m</td>' +
        '<td class="num">' + habitat.meanTempC + '°C</td>' +
        '<td class="num">' + habitat.rainfallMm.toLocaleString() + ' mm</td>' +
        '<td class="num">' + habitat.forestCoverPct + '%</td>' +
        '<td class="num">' + habitat.areaKm2.toLocaleString() + ' km²</td>' +
        '<td class="num"><b>' + risk.riskScore + '</b> ' + risk.status + '</td>' +
        '<td><button type="button" class="btn btn-secondary btn-sm" ' +
          'data-habitat="' + escapeHtml(habitat.name) +
          '">Select</button></td></tr>';
    }).join('') ||
      '<tr><td colspan="9">No habitats match your search.</td></tr>';
    body.querySelectorAll('[data-habitat]').forEach(function (button) {
      button.addEventListener('click', function () {
        selectHabitat(button.dataset.habitat);
        document.getElementById('detector')
          .scrollIntoView({ behavior: 'smooth' });
      });
    });
    var count = $('explorerCount');
    if (count) {
      count.textContent = rows.length + ' of ' +
        WE.DATA.habitats.length + ' habitats';
    }
  }

  function renderProfiles() {
    var container = $('profileGrid');
    if (!container) return;
    container.innerHTML = WE.DATA.species.map(function (species) {
      return '<article class="profile-card ' +
        speciesClass(species.name) + '">' +
        '<span class="badge badge-ochre">' +
          escapeHtml(species.iucnStatus) + '</span>' +
        '<h3 class="mt-3">' + escapeHtml(species.name) + '</h3>' +
        '<div class="profile-latin">' +
          escapeHtml(species.scientificName) + '</div>' +
        '<p>' + escapeHtml(species.description) + '</p>' +
        '<div class="profile-facts">' +
          '<div class="fact"><b>' + species.tempMinC + '–' +
            species.tempMaxC + '°C</b><span>Temperature</span></div>' +
          '<div class="fact"><b>' +
            species.elevMinM.toLocaleString() + '–' +
            species.elevMaxM.toLocaleString() + ' m</b>' +
            '<span>Elevation</span></div>' +
          '<div class="fact"><b>' + species.gbifNepalRecords +
            '</b><span>GBIF Nepal records</span></div>' +
          '<div class="fact"><b>' + species.heatSensitivity +
            '×</b><span>Heat sensitivity</span></div>' +
        '</div>' +
        '<p><b>Main threats:</b> ' +
          escapeHtml(species.mainThreats) + '</p>' +
        '<button type="button" class="btn btn-outline-primary btn-sm" ' +
          'data-profile-species="' + escapeHtml(species.name) +
          '">Test this species</button>' +
      '</article>';
    }).join('');
    container.querySelectorAll('[data-profile-species]')
      .forEach(function (button) {
        button.addEventListener('click', function () {
          selectSpecies(button.dataset.profileSpecies);
          document.getElementById('detector')
            .scrollIntoView({ behavior: 'smooth' });
        });
      });
  }


  function renderCarousel() {
    var container = $('speciesCarousel');
    if (!container) return;
    var colors = ['#b45309', '#6d28d9', '#2563eb', '#b91c1c', '#0f766e', '#a16207'];
    container.innerHTML = WE.DATA.species.map(function (species, index) {
      return '<article class="carousel-item" style="background:' +
        colors[index] + '">' +
        '<span class="badge badge-dark">' +
          escapeHtml(species.iucnStatus) + '</span>' +
        '<h3 class="mt-3">' + escapeHtml(species.name) + '</h3>' +
        '<p>' + escapeHtml(species.description) + '</p>' +
        '<button type="button" class="btn btn-light btn-sm mt-3" ' +
          'data-carousel-species="' + escapeHtml(species.name) +
          '">Test species</button>' +
      '</article>';
    }).join('');
    container.querySelectorAll('[data-carousel-species]')
      .forEach(function (button) {
        button.addEventListener('click', function () {
          selectSpecies(button.dataset.carouselSpecies);
          document.getElementById('detector')
            .scrollIntoView({ behavior: 'smooth' });
        });
      });
  }

  function run(announce) {
    readSliders();
    renderSliderLabels();
    WE.UI.paintAllSliders();
    state.result = WE.Detector.predict(
      state.species, state.habitat, state.scenario
    );
    state.alternatives = WE.Detector.alternatives(
      state.species, state.habitat, state.scenario, 4
    );
    renderHabitatInfo();
    renderResult();
    renderAlternatives();
    renderComparison();
    renderExplorer();
    renderPins();
    WE.Map.drawHabitats(state.species, state.scenario, state.habitat);
    WE.UI.saveState({
      species: state.species,
      habitat: state.habitat,
      scenario: state.scenario
    });
    if (announce) {
      WE.UI.toast(
        state.result.status + ' · ' + state.result.riskScore + '/100',
        state.species + ' in ' + state.habitat
      );
    }
    return state.result;
  }

  function selectSpecies(name) {
    state.species = name;
    var species = WE.Detector.findSpecies(name);
    if (species.knownHabitats.indexOf(state.habitat) === -1) {
      state.habitat = species.knownHabitats[0];
    }
    renderSpecies();
    renderHabitatOptions();
    run(false);
  }

  function selectHabitat(name) {
    state.habitat = name;
    var select = $('habitatSelect');
    if (select) select.value = name;
    run(false);
  }

  function applyPreset(name) {
    if (name === 'demo') {
      state.species = 'Red Panda';
      state.habitat = 'Langtang National Park';
      renderSpecies();
      renderHabitatOptions();
    }
    state.scenario = Object.assign({}, presets[name]);
    writeSliders();
    document.querySelectorAll('.segmented button').forEach(function (button) {
      button.classList.toggle('active', button.dataset.preset === name);
      button.setAttribute(
        'aria-pressed', String(button.dataset.preset === name)
      );
    });
    run(true);
  }

  function askChat() {
    var input = $('chatInput');
    var question = input.value.trim();
    if (!question) return;
    input.value = '';
    var context = state.result
      ? 'Current result: ' + state.result.species + ' in ' +
        state.result.habitat + ' is ' + state.result.status +
        ' with risk ' + state.result.riskScore + '/100.'
      : '';
    WE.Chat.ask(question, context);
  }


  var pinFilter = 'all';
  var savedPins = new Set();
  try {
    savedPins = new Set(JSON.parse(
      localStorage.getItem('wild-escape-saved-pins') || '[]'
    ));
  } catch (error) {
    savedPins = new Set();
  }

  function pinData() {
    var heights = [190, 260, 150, 320, 220, 280];
    var speciesPins = WE.DATA.species.map(function (species, index) {
      return {
        id: 'species-' + species.name,
        type: 'species',
        title: species.name,
        caption: species.description,
        board: species.iucnStatus + ' · ' + species.gbifNepalRecords +
          ' GBIF records',
        height: heights[index % heights.length],
        color: ['#b45309', '#6d28d9', '#2563eb', '#b91c1c', '#0f766e', '#a16207'][index],
        icon: 'paw-print',
        action: function () { selectSpecies(species.name); }
      };
    });
    var habitatPins = WE.DATA.habitats.map(function (habitat, index) {
      var risk = WE.Detector.predict(
        state.species, habitat.name, state.scenario
      );
      return {
        id: 'habitat-' + habitat.name,
        type: 'habitat',
        title: habitat.name,
        caption: habitat.region + ' · ' +
          habitat.elevationM.toLocaleString() + ' m · ' +
          habitat.forestCoverPct + '% forest · risk ' +
          risk.riskScore + '/100 for ' + state.species,
        board: risk.status + ' under current scenario',
        height: heights[(index + 2) % heights.length],
        color: risk.status === 'CRITICAL'
          ? '#991b1b'
          : risk.status === 'WARNING' ? '#b45309' : '#166534',
        icon: 'mountain',
        action: function () { selectHabitat(habitat.name); }
      };
    });
    return speciesPins.concat(habitatPins);
  }

  function renderPins() {
    var board = $('pinBoard');
    if (!board) return;
    var query = ($('pinSearch').value || '').toLowerCase();
    var pins = pinData().filter(function (pin) {
      var matchesFilter =
        pinFilter === 'all' ||
        pin.type === pinFilter ||
        (pinFilter === 'saved' && savedPins.has(pin.id));
      var matchesQuery =
        pin.title.toLowerCase().indexOf(query) !== -1 ||
        pin.caption.toLowerCase().indexOf(query) !== -1;
      return matchesFilter && matchesQuery;
    });
    board.innerHTML = pins.map(function (pin) {
      var saved = savedPins.has(pin.id);
      return '<article class="pin">' +
        '<div class="pin-visual" style="height:' + pin.height +
          'px;background:' + pin.color + '">' +
          '<span class="pin-emoji-free"><i data-lucide="' +
            pin.icon + '"></i></span>' +
          '<button type="button" class="pin-save' +
            (saved ? ' saved' : '') + '" data-save-pin="' +
            escapeHtml(pin.id) + '">' +
            (saved ? 'Saved' : 'Save') + '</button>' +
        '</div>' +
        '<div class="pin-body">' +
          '<h3 class="pin-title">' + escapeHtml(pin.title) + '</h3>' +
          '<p class="pin-caption">' + escapeHtml(pin.caption) + '</p>' +
          '<div class="pin-meta">' +
            '<span class="pin-board-name">' +
              escapeHtml(pin.board) + '</span>' +
            '<button type="button" class="btn btn-ghost btn-sm" ' +
              'data-open-pin="' + escapeHtml(pin.id) +
              '">Open in detector</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('') ||
      '<p class="muted">No pins match. Try another search.</p>';
    if (window.lucide) window.lucide.createIcons();
    board.querySelectorAll('[data-save-pin]').forEach(function (button) {
      button.addEventListener('click', function () {
        var id = button.dataset.savePin;
        if (savedPins.has(id)) {
          savedPins.delete(id);
          WE.UI.snackbar('Removed from protection board');
        } else {
          savedPins.add(id);
          WE.UI.snackbar('Saved to protection board');
        }
        try {
          localStorage.setItem(
            'wild-escape-saved-pins',
            JSON.stringify(Array.from(savedPins))
          );
        } catch (error) { /* storage unavailable */ }
        renderPins();
      });
    });
    board.querySelectorAll('[data-open-pin]').forEach(function (button) {
      button.addEventListener('click', function () {
        var pin = pinData().find(function (entry) {
          return entry.id === button.dataset.openPin;
        });
        if (pin) {
          pin.action();
          document.getElementById('detector')
            .scrollIntoView({ behavior: 'smooth' });
        }
      });
    });
    var count = $('savedCount');
    if (count) {
      count.textContent = savedPins.size +
        (savedPins.size === 1 ? ' pin saved' : ' pins saved');
    }
  }

  function initEvents() {
    Object.keys(sliderIds).forEach(function (key) {
      var slider = $(sliderIds[key]);
      if (slider) {
        slider.addEventListener('input', function () { run(false); });
      }
    });
    $('habitatSelect').addEventListener('change', function (event) {
      selectHabitat(event.target.value);
    });
    document.querySelectorAll('[data-preset]').forEach(function (button) {
      button.addEventListener('click', function () {
        applyPreset(button.dataset.preset);
      });
    });
    $('detectButton').addEventListener('click', function () { run(true); });
    $('reportButton').addEventListener('click', function () {
      WE.Report.downloadText(state.result, state.alternatives);
      WE.UI.toast('Report downloaded', 'Ranger report saved as text.');
    });
    $('jsonButton').addEventListener('click', function () {
      WE.Report.downloadJson(state.result, state.alternatives);
      WE.UI.snackbar('JSON result downloaded');
    });
    $('csvButton').addEventListener('click', function () {
      WE.Report.downloadCsv(state.result, state.alternatives);
      WE.UI.snackbar('Alternatives CSV downloaded');
    });
    $('chatButton').addEventListener('click', askChat);
    $('chatInput').addEventListener('keydown', function (event) {
      if (event.key === 'Enter') askChat();
    });
    document.querySelectorAll('[data-question]').forEach(function (button) {
      button.addEventListener('click', function () {
        $('chatInput').value = button.dataset.question;
        askChat();
      });
    });
    $('showPoints').addEventListener('change', function (event) {
      WE.Map.setPointsVisible(event.target.checked);
    });
    $('focusHabitatButton').addEventListener('click', function () {
      WE.Map.focusHabitat(state.habitat);
    });
    $('resetMapButton').addEventListener('click', function () {
      WE.Map.resetView();
    });
    $('explorerSearch').addEventListener('input', renderExplorer);
    $('pinSearch').addEventListener('input', renderPins);
    document.querySelectorAll('[data-pin-filter]').forEach(function (button) {
      button.addEventListener('click', function () {
        pinFilter = button.dataset.pinFilter;
        document.querySelectorAll('[data-pin-filter]')
          .forEach(function (item) {
            item.classList.toggle('active', item === button);
          });
        renderPins();
      });
    });
    $('explorerRegion').addEventListener('change', renderExplorer);
    $('helpButton').addEventListener('click', WE.UI.openDrawer);
    $('themeButton').addEventListener('click', function () {
      var dark = document.documentElement.dataset.theme === 'dark';
      document.documentElement.dataset.theme = dark ? 'light' : 'dark';
      try {
        localStorage.setItem('wild-escape-theme', dark ? 'light' : 'dark');
      } catch (error) { /* storage unavailable */ }
      WE.UI.snackbar(dark ? 'Light theme' : 'Dark theme');
    });
    $('closeDrawerButton').addEventListener('click', WE.UI.closeDrawer);
    $('drawerBackdrop').addEventListener('click', WE.UI.closeDrawer);
    $('commandButton').addEventListener('click', function () {
      WE.UI.openModal('commandModal');
      $('commandInput').focus();
    });
    $('closeCommandButton').addEventListener('click', function () {
      WE.UI.closeModal('commandModal');
    });
  }

  function init() {
    try {
      var theme = localStorage.getItem('wild-escape-theme');
      if (theme) document.documentElement.dataset.theme = theme;
    } catch (error) { /* storage unavailable */ }
    var saved = WE.UI.loadState();
    if (saved && WE.Detector.findSpecies(saved.species) &&
        WE.Detector.findHabitat(saved.habitat)) {
      state.species = saved.species;
      state.habitat = saved.habitat;
      state.scenario = WE.Detector.validateScenario(saved.scenario);
    }
    renderSpecies();
    renderHabitatOptions();
    renderProfiles();
    renderPins();
    renderCarousel();
    writeSliders();
    WE.Map.init(selectHabitat);
    WE.Charts.init();
    initEvents();
    WE.UI.initAccordions();
    WE.UI.initTabs();
    WE.UI.initDropdowns();
    WE.UI.initNavHighlight();
    WE.UI.initKeyboard({
      detect: function () { run(true); },
      report: function () {
        WE.Report.downloadText(state.result, state.alternatives);
      }
    });
    WE.UI.initCommandPalette([
      { id: 'demo', label: 'Run Red Panda demo', run: function () { applyPreset('demo'); } },
      { id: 'today', label: 'Today scenario', run: function () { applyPreset('today'); } },
      { id: '2050', label: '2050 severe scenario', run: function () { applyPreset('y2050'); } },
      { id: 'report', label: 'Download ranger report', run: function () { WE.Report.downloadText(state.result, state.alternatives); } },
      { id: 'map', label: 'Go to map', run: function () { document.getElementById('mapCard').scrollIntoView({ behavior: 'smooth' }); } },
      { id: 'assistant', label: 'Ask assistant', run: function () { document.getElementById('assistant').scrollIntoView({ behavior: 'smooth' }); } }
    ]);
    if (window.lucide) {
      window.lucide.createIcons();
    }
    run(false);
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    state: state,
    run: run,
    selectSpecies: selectSpecies,
    selectHabitat: selectHabitat,
    applyPreset: applyPreset,
    init: init
  };
})();
