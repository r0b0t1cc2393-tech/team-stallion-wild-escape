/* Wild Escape UI helpers: escaping, formatting, toast, storage. */
window.WE = window.WE || {};
WE.UI = (function () {
  'use strict';
  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function num(v, digits) {
    var n = Number(v);
    if (!Number.isFinite(n)) return '—';
    return n.toLocaleString('en-US', { maximumFractionDigits: digits == null ? 0 : digits, minimumFractionDigits: digits || 0 });
  }
  function signed(v, unit) {
    var n = Number(v);
    return (n > 0 ? '+' : '') + num(n, Number.isInteger(n) ? 0 : 1) + (unit || '');
  }
  var toastTimer = null;
  function toast(message) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); el.hidden = true; }, 3400);
  }
  function icons() {
    if (window.lucide && window.lucide.createIcons) {
      try { window.lucide.createIcons(); } catch (e) { /* icons are decorative */ }
    }
  }
  function statusBadge(status) {
    var s = String(status || 'SAFE').toUpperCase();
    return '<span class="badge badge-' + s.toLowerCase() + '">' + esc(s) + '</span>';
  }
  function statusColor(status) {
    return { SAFE: '#347A58', WARNING: '#D99A32', CRITICAL: '#C94C4C' }[String(status || '').toUpperCase()] || '#1B6FA8';
  }
  function debounce(fn, ms) {
    var t = null;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms || 250);
    };
  }
  var store = {
    get: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem('wild-escape:' + key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { window.localStorage.setItem('wild-escape:' + key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
    }
  };
  function artClass(name) {
    var n = String(name || '').toLowerCase();
    if (n.indexOf('chitwan') > -1 || n.indexOf('bardia') > -1 || n.indexOf('parsa') > -1 || n.indexOf('banke') > -1 || n.indexOf('shuklaphanta') > -1 || n.indexOf('koshi') > -1) return 'art-terai';
    if (n.indexOf('langtang') > -1) return 'art-langtang';
    if (n.indexOf('river') > -1 || n.indexOf('gharial') > -1) return 'art-river';
    if (n.indexOf('forest') > -1 || n.indexOf('panda') > -1 || n.indexOf('tiger') > -1) return 'art-forest';
    return 'art-himalaya';
  }
  function slug(name) { return String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  return { esc: esc, num: num, signed: signed, toast: toast, icons: icons, statusBadge: statusBadge, statusColor: statusColor, debounce: debounce, store: store, artClass: artClass, slug: slug };
})();
