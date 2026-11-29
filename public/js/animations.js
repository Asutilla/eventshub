/* ==========================================================================
   Motion helpers. GSAP / Flip are used when available; CSS fallbacks keep
   every interaction usable when the CDN cannot be reached.
   ========================================================================== */

(function (global) {
  'use strict';

  var gsap = global.gsap || null;
  var Flip = global.Flip || null;
  if (gsap && Flip) {
    try { gsap.registerPlugin(Flip); } catch (err) { /* plugin optional */ }
  }
  if (!gsap) document.documentElement.classList.add('no-gsap');

  function reduced() {
    return global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function moveNavPill(link, options) {
    var bar = document.getElementById('navPillBar');
    var indicator = document.getElementById('navPillIndicator');
    if (!bar || !indicator || !link) return;
    if (gsap && Flip && !reduced()) {
      try {
        var state = Flip.getState(indicator);
        indicator.style.width = link.offsetWidth + 'px';
        indicator.style.left = link.offsetLeft + 'px';
        indicator.style.opacity = '1';
        Flip.from(state, { duration: options && options.instant ? 0 : 0.35, ease: 'power3.out', absolute: false });
        return;
      } catch (err) { /* fall through to tween */ }
    }
    if (gsap && !reduced()) {
      gsap.to(indicator, {
        x: link.offsetLeft, width: link.offsetWidth, opacity: 1,
        duration: options && options.instant ? 0 : 0.35, ease: 'power3.out', overwrite: true
      });
      return;
    }
    indicator.style.transition = options && options.instant ? 'none' : 'left 300ms var(--ease), width 300ms var(--ease), opacity 200ms';
    indicator.style.left = link.offsetLeft + 'px';
    indicator.style.width = link.offsetWidth + 'px';
    indicator.style.opacity = '1';
  }

  function refreshNavPill(instant) {
    var active = document.querySelector('.nav-link.is-active') || document.querySelector('.nav-link[data-route="home"]');
    if (active) moveNavPill(active, { instant: !!instant });
  }

  function animatePageExit(container) {
    if (!container || reduced()) return Promise.resolve();
    if (gsap) {
      return new Promise(function (resolve) {
        gsap.to(container, { opacity: 0, y: -8, duration: 0.15, ease: 'power2.in', onComplete: resolve });
      });
    }
    container.classList.add('page-exit');
    return new Promise(function (resolve) { global.setTimeout(resolve, 160); });
  }

  function animatePageEntrance(container) {
    if (!container) return;
    container.classList.remove('page-exit');
    if (gsap && !reduced()) {
      gsap.fromTo(container, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', overwrite: true });
      return;
    }
    container.classList.remove('page-enter');
    void container.offsetWidth;
    container.classList.add('page-enter');
  }

  var observer = null;
  function reveal(root) {
    var nodes = Array.prototype.slice.call((root || document).querySelectorAll('.anim-item'));
    if (!nodes.length) return;
    if (reduced() || !gsap) {
      nodes.forEach(function (n) { n.style.opacity = '1'; });
      return;
    }
    if (observer) observer.disconnect();
    if (!global.IntersectionObserver) {
      nodes.forEach(function (n, i) {
        gsap.fromTo(n, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, delay: Math.min(i, 8) * 0.045, ease: 'power2.out' });
      });
      return;
    }
    observer = new IntersectionObserver(function (entries) {
      var shown = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var target = entry.target;
        observer.unobserve(target);
        gsap.fromTo(target, { opacity: 0, y: 22 }, {
          opacity: 1, y: 0, duration: 0.55, delay: (shown++) * 0.045, ease: 'power3.out'
        });
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    nodes.forEach(function (n) { observer.observe(n); });
  }

  function pulse(el) {
    if (!el || reduced() || !gsap) return;
    gsap.fromTo(el, { scale: 0.94 }, { scale: 1, duration: 0.3, ease: 'back.out(2)' });
  }

  global.EP = global.EP || {};
  global.EP.animations = {
    moveNavPill: moveNavPill,
    refreshNavPill: refreshNavPill,
    animatePageExit: animatePageExit,
    animatePageEntrance: animatePageEntrance,
    reveal: reveal,
    pulse: pulse,
    reduced: reduced
  };
  global.addEventListener('resize', function () { refreshNavPill(true); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { refreshNavPill(true); });
})(window);
