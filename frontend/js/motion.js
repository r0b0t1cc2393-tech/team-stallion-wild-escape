/* Motion-inspired interactions, vanilla JS.
   Ticker, typewriter, scramble text, animated numbers,
   scroll reveal, magnetic buttons, cursor glow, curtains. */
window.WE = window.WE || {};
WE.Motion = (function () {
  'use strict';
  var reduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  function typewriter(element, phrases) {
    if (!element) return;
    if (reduced) {
      element.textContent = phrases[0];
      return;
    }
    var phraseIndex = 0;
    var charIndex = 0;
    var deleting = false;
    function tick() {
      var phrase = phrases[phraseIndex];
      charIndex += deleting ? -1 : 1;
      element.textContent = phrase.slice(0, charIndex);
      var delay = deleting ? 34 : 68;
      if (!deleting && charIndex === phrase.length) {
        delay = 1700;
        deleting = true;
      } else if (deleting && charIndex === 0) {
        deleting = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
        delay = 350;
      }
      setTimeout(tick, delay);
    }
    tick();
  }

  function scramble(element, finalText) {
    if (!element) return;
    if (reduced) {
      element.textContent = finalText;
      return;
    }
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&';
    var frame = 0;
    var totalFrames = 18;
    var timer = setInterval(function () {
      frame += 1;
      var settled = Math.floor(finalText.length * frame / totalFrames);
      var output = finalText.slice(0, settled);
      for (var i = settled; i < finalText.length; i++) {
        output += finalText[i] === ' '
          ? ' '
          : chars[Math.floor(Math.random() * chars.length)];
      }
      element.textContent = output;
      if (frame >= totalFrames) {
        clearInterval(timer);
        element.textContent = finalText;
      }
    }, 34);
  }

  function animateNumber(element, target, options) {
    if (!element) return;
    var opts = options || {};
    var decimals = opts.decimals || 0;
    var prefix = opts.prefix || '';
    var suffix = opts.suffix || '';
    if (reduced) {
      element.textContent = prefix + target.toFixed(decimals) + suffix;
      return;
    }
    var start = null;
    var duration = opts.duration || 1300;
    function frame(timestamp) {
      if (!start) start = timestamp;
      var progress = Math.min(1, (timestamp - start) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      var value = target * eased;
      element.textContent = prefix +
        value.toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals
        }) + suffix;
      if (progress < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function initCounters() {
    document.querySelectorAll('[data-count]').forEach(function (element) {
      animateNumber(element, Number(element.dataset.count), {
        decimals: Number(element.dataset.decimals || 0),
        prefix: element.dataset.prefix || '',
        suffix: element.dataset.suffix || ''
      });
    });
  }

  function initReveal() {
    var items = document.querySelectorAll(
      '.card, .profile-card, .dataset-card, .insight, ' +
      '.method-step, .team-card, .section-head, .pin'
    );
    items.forEach(function (item) { item.classList.add('reveal'); });
    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach(function (item) { item.classList.add('visible'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    items.forEach(function (item) { observer.observe(item); });
  }

  function initMagnetic() {
    if (reduced) return;
    document.querySelectorAll('.btn-primary, .btn-accent, .fab')
      .forEach(function (button) {
        button.classList.add('magnetic');
        button.addEventListener('mousemove', function (event) {
          var rect = button.getBoundingClientRect();
          var x = event.clientX - rect.left - rect.width / 2;
          var y = event.clientY - rect.top - rect.height / 2;
          button.style.transform =
            'translate(' + x * 0.14 + 'px,' + y * 0.22 + 'px)';
        });
        button.addEventListener('mouseleave', function () {
          button.style.transform = '';
        });
      });
  }

  function initCursorGlow() {
    if (reduced) return;
    var glow = document.createElement('div');
    glow.className = 'cursor-glow';
    document.body.appendChild(glow);
    document.addEventListener('mousemove', function (event) {
      glow.style.left = event.clientX + 'px';
      glow.style.top = event.clientY + 'px';
      glow.style.opacity = '1';
    });
    document.addEventListener('mouseleave', function () {
      glow.style.opacity = '0';
    });
  }

  function curtain() {
    if (reduced) return;
    var element = document.getElementById('curtain');
    if (!element) return;
    element.classList.remove('play');
    void element.offsetWidth;
    element.classList.add('play');
  }

  function splitHeroTitle() {
    var title = document.querySelector('.hero h1');
    if (!title || reduced) return;
    var text = title.textContent;
    title.innerHTML = text.split('').map(function (char, index) {
      return '<span class="split-char" style="animation-delay:' +
        index * 45 + 'ms">' +
        (char === ' ' ? '&nbsp;' : char) + '</span>';
    }).join('');
  }

  function init() {
    splitHeroTitle();
    typewriter(document.getElementById('typewriter'), [
      'detect critical habitats',
      'find alternative homes',
      'protect Nepal wildlife',
      'connect forest loss to warming'
    ]);
    initCounters();
    initReveal();
    initMagnetic();
    initCursorGlow();
    document.querySelectorAll('[data-preset]').forEach(function (button) {
      button.addEventListener('click', curtain);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(init, 60);
  });

  return {
    init: init,
    scramble: scramble,
    animateNumber: animateNumber,
    curtain: curtain,
    typewriter: typewriter
  };
})();
