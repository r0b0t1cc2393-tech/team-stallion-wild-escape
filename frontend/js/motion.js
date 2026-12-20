/* Subtle motion: counters + reveal, reduced-motion safe. */
window.WE = window.WE || {};
WE.Motion = (function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function counters(root) {
    (root || document).querySelectorAll('[data-count]').forEach(function (el) {
      var target = Number(el.getAttribute('data-count'));
      var suffix = el.getAttribute('data-suffix') || '';
      var decimals = Number(el.getAttribute('data-decimals') || 0);
      if (!Number.isFinite(target) || reduced) { el.textContent = WE.UI.num(target, decimals) + suffix; return; }
      var start = null;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / 900);
        el.textContent = WE.UI.num(target * (1 - Math.pow(1 - p, 3)), decimals) + suffix;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }
  function reveal(root) {
    (root || document).querySelectorAll('.reveal').forEach(function (el) { el.classList.add('revealed'); });
  }
  return { counters: counters, reveal: reveal, reduced: reduced };
})();
