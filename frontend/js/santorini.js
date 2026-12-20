/* Santorini dashboard interactions for Wild Escape. */
window.WE = window.WE || {};
WE.Santorini = (function () {
  'use strict';
  var playing = false;
  var progress = 0;
  var timer = null;
  var tracks = [
    ['Himalayan Breeze', 'Focus ambience'],
    ['Terai Morning', 'Grassland calm'],
    ['River Gharial', 'Slow water']
  ];
  var trackIndex = 0;

  function greeting() {
    var element = document.getElementById('greeting');
    if (!element) return;
    var hour = new Date().getHours();
    var word = hour < 12
      ? 'Good morning'
      : hour < 17 ? 'Good afternoon' : 'Good evening';
    element.textContent = word + ', Ranger';
  }

  function renderPopular() {
    var container = document.getElementById('popularGrid');
    if (!container || !WE.DATA) return;
    var picks = [
      ['Langtang National Park', 'Red Panda habitat', 4.8,
        'linear-gradient(150deg,#7fc3e8,#1b6fa8 55%,#d94f7a)'],
      ['Chitwan National Park', 'Tiger and rhino habitat', 4.9,
        'linear-gradient(150deg,#f4b942,#2e7d4f 58%,#103a5c)'],
      ['Sagarmatha National Park', 'Snow leopard habitat', 4.9,
        'linear-gradient(150deg,#ffffff,#7fc3e8 52%,#103a5c)'],
      ['Makalu Barun National Park', 'Best red panda alternative', 4.8,
        'linear-gradient(150deg,#a7e3c5,#1b6fa8 58%,#f4b942)']
    ];
    container.innerHTML = picks.map(function (pick) {
      return '<button type="button" class="destination-card" ' +
        'data-popular-habitat="' + WE.Chat.escapeHtml(pick[0]) + '">' +
        '<div class="destination-art" style="background:' + pick[3] +
          '"></div>' +
        '<h3>' + WE.Chat.escapeHtml(pick[0]) + '</h3>' +
        '<p>' + WE.Chat.escapeHtml(pick[1]) + '</p>' +
        '<div class="destination-foot">' +
          '<span class="rating-star">★ ' + pick[2] + '</span>' +
          '<span class="circle-btn">›</span>' +
        '</div></button>';
    }).join('');
    container.querySelectorAll('[data-popular-habitat]')
      .forEach(function (card) {
        card.addEventListener('click', function () {
          WE.App.selectHabitat(card.dataset.popularHabitat);
          document.getElementById('detector')
            .scrollIntoView({ behavior: 'smooth' });
        });
      });
  }

  function setTrack(index) {
    trackIndex = (index + tracks.length) % tracks.length;
    progress = 0;
    var main = document.querySelector('.player-main');
    if (main) {
      main.querySelector('b').textContent = tracks[trackIndex][0];
      main.querySelector('span').textContent = tracks[trackIndex][1];
    }
    updateProgress();
  }

  function updateProgress() {
    var bar = document.getElementById('playerProgress');
    if (bar) bar.style.width = progress + '%';
  }

  function togglePlayer() {
    var button = document.getElementById('playerToggle');
    playing = !playing;
    if (button) button.textContent = playing ? '❚❚' : '▶';
    clearInterval(timer);
    if (playing) {
      timer = setInterval(function () {
        progress += 1;
        if (progress >= 100) {
          setTrack(trackIndex + 1);
        }
        updateProgress();
      }, 220);
    }
  }

  function init() {
    greeting();
    renderPopular();
    document.querySelectorAll('[data-hero-habitat]')
      .forEach(function (button) {
        button.addEventListener('click', function () {
          document.querySelectorAll('.hero-thumb')
            .forEach(function (thumb) {
              thumb.classList.remove('selected');
            });
          button.classList.add('selected');
          WE.App.selectHabitat(button.dataset.heroHabitat);
          WE.UI.toast('Habitat selected', button.dataset.heroHabitat);
        });
      });
    document.querySelectorAll('[data-quick]').forEach(function (button) {
      button.addEventListener('click', function () {
        var target = document.getElementById(button.dataset.quick);
        if (target) target.scrollIntoView({ behavior: 'smooth' });
      });
    });
    var upcoming = document.getElementById('upcomingButton');
    if (upcoming) {
      upcoming.addEventListener('click', function () {
        WE.App.applyPreset('demo');
        document.getElementById('detector')
          .scrollIntoView({ behavior: 'smooth' });
      });
    }
    var search = document.getElementById('dashSearch');
    if (search) {
      search.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter') return;
        var query = search.value.trim().toLowerCase();
        var habitat = WE.DATA.habitats.find(function (entry) {
          return entry.name.toLowerCase().indexOf(query) !== -1;
        });
        if (habitat) {
          WE.App.selectHabitat(habitat.name);
          document.getElementById('detector')
            .scrollIntoView({ behavior: 'smooth' });
        } else {
          WE.UI.toast('Habitat not found', 'Try Langtang or Chitwan.');
        }
      });
    }
    var toggle = document.getElementById('playerToggle');
    if (toggle) toggle.addEventListener('click', togglePlayer);
    var prev = document.getElementById('playerPrev');
    if (prev) {
      prev.addEventListener('click', function () {
        setTrack(trackIndex - 1);
      });
    }
    var next = document.getElementById('playerNext');
    if (next) {
      next.addEventListener('click', function () {
        setTrack(trackIndex + 1);
      });
    }
    if (window.lucide) window.lucide.createIcons();
  }

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(init, 90);
  });

  return { init: init, renderPopular: renderPopular };
})();
