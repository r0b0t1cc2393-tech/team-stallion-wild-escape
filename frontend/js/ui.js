/* UI helpers: toast, snackbar, modal, drawer, accordion, tabs,
   dropdown, command palette, slider fill, storage, keyboard. */
window.WE = window.WE || {};
WE.UI = (function () {
  'use strict';
  var toastTimer = null;
  var snackbarTimer = null;
  function $(id) { return document.getElementById(id); }
  function toast(title, message) {
    var element = $('toast');
    if (!element) return;
    element.innerHTML = '<span class="toast-title">' +
      WE.Chat.escapeHtml(title) + '</span>' +
      WE.Chat.escapeHtml(message || '');
    element.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      element.classList.remove('show');
    }, 3000);
  }
  function snackbar(message) {
    var element = $('snackbar');
    if (!element) return;
    element.textContent = message;
    element.classList.add('show');
    clearTimeout(snackbarTimer);
    snackbarTimer = setTimeout(function () {
      element.classList.remove('show');
    }, 2800);
  }
  function openModal(id) {
    var modal = $(id);
    if (modal) modal.classList.add('open');
  }
  function closeModal(id) {
    var modal = $(id);
    if (modal) modal.classList.remove('open');
  }
  function openDrawer() {
    var drawer = $('helpDrawer');
    var backdrop = $('drawerBackdrop');
    if (drawer) drawer.classList.add('open');
    if (backdrop) backdrop.classList.add('open');
  }
  function closeDrawer() {
    var drawer = $('helpDrawer');
    var backdrop = $('drawerBackdrop');
    if (drawer) drawer.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
  }
  function initAccordions() {
    document.querySelectorAll('.accordion-head').forEach(function (head) {
      head.addEventListener('click', function () {
        var item = head.closest('.accordion-item');
        var wasOpen = item.classList.contains('open');
        document.querySelectorAll('.accordion-item.open')
          .forEach(function (open) { open.classList.remove('open'); });
        if (!wasOpen) item.classList.add('open');
        head.setAttribute('aria-expanded', String(!wasOpen));
      });
    });
  }
  function initTabs() {
    document.querySelectorAll('[data-tab-group]').forEach(function (group) {
      var tabs = group.querySelectorAll('.tab');
      tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          tabs.forEach(function (item) {
            item.classList.remove('active');
            item.setAttribute('aria-selected', 'false');
          });
          tab.classList.add('active');
          tab.setAttribute('aria-selected', 'true');
          var target = document.getElementById(tab.dataset.target);
          group.querySelectorAll('.tab-panel').forEach(function (panel) {
            panel.classList.remove('active');
          });
          if (target) target.classList.add('active');
        });
      });
    });
  }
  function initDropdowns() {
    document.querySelectorAll('.dropdown > button').forEach(function (button) {
      button.addEventListener('click', function (event) {
        event.stopPropagation();
        var dropdown = button.closest('.dropdown');
        var wasOpen = dropdown.classList.contains('open');
        document.querySelectorAll('.dropdown.open')
          .forEach(function (item) { item.classList.remove('open'); });
        if (!wasOpen) dropdown.classList.add('open');
      });
    });
    document.addEventListener('click', function () {
      document.querySelectorAll('.dropdown.open')
        .forEach(function (item) { item.classList.remove('open'); });
    });
  }
  function paintSlider(slider) {
    var percent = (slider.value - slider.min) /
      (slider.max - slider.min) * 100;
    slider.style.setProperty('--fill', percent + '%');
  }
  function paintAllSliders() {
    document.querySelectorAll('input[type="range"]')
      .forEach(paintSlider);
  }
  function saveState(state) {
    try {
      localStorage.setItem('wild-escape-state', JSON.stringify(state));
    } catch (error) {
      /* Storage may be unavailable in some browsers. */
    }
  }
  function loadState() {
    try {
      var raw = localStorage.getItem('wild-escape-state');
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }
  function initKeyboard(handlers) {
    document.addEventListener('keydown', function (event) {
      var tag = document.activeElement &&
        document.activeElement.tagName;
      var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openModal('commandModal');
        var input = $('commandInput');
        if (input) input.focus();
        return;
      }
      if (event.key === 'Escape') {
        closeModal('commandModal');
        closeDrawer();
        return;
      }
      if (typing) return;
      if (event.key === 'd' && handlers.detect) handlers.detect();
      if (event.key === 'r' && handlers.report) handlers.report();
      if (event.key === '?' ) openDrawer();
    });
  }
  function initCommandPalette(actions) {
    var input = $('commandInput');
    var list = $('commandList');
    if (!input || !list) return;
    function render(filter) {
      var query = String(filter || '').toLowerCase();
      list.innerHTML = actions
        .filter(function (action) {
          return action.label.toLowerCase().indexOf(query) !== -1;
        })
        .map(function (action, index) {
          return '<div class="command-item' +
            (index === 0 ? ' active' : '') +
            '" data-action="' + action.id + '">' +
            WE.Chat.escapeHtml(action.label) + '</div>';
        }).join('');
      list.querySelectorAll('.command-item').forEach(function (item) {
        item.addEventListener('click', function () {
          var action = actions.find(function (entry) {
            return entry.id === item.dataset.action;
          });
          closeModal('commandModal');
          if (action) action.run();
        });
      });
    }
    input.addEventListener('input', function () { render(input.value); });
    render('');
  }
  function initNavHighlight() {
    var links = document.querySelectorAll('.topnav nav a');
    var sections = Array.from(links).map(function (link) {
      return document.querySelector(link.getAttribute('href'));
    }).filter(Boolean);
    if (!('IntersectionObserver' in window)) return;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (link) {
          link.classList.toggle(
            'active',
            link.getAttribute('href') === '#' + entry.target.id
          );
        });
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    sections.forEach(function (section) { observer.observe(section); });
  }
  return {
    $: $,
    toast: toast,
    snackbar: snackbar,
    openModal: openModal,
    closeModal: closeModal,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    initAccordions: initAccordions,
    initTabs: initTabs,
    initDropdowns: initDropdowns,
    paintSlider: paintSlider,
    paintAllSliders: paintAllSliders,
    saveState: saveState,
    loadState: loadState,
    initKeyboard: initKeyboard,
    initCommandPalette: initCommandPalette,
    initNavHighlight: initNavHighlight
  };
})();
