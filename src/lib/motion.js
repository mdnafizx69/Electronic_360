// Cursor-reactive animations (3D tilt + spotlight), scroll reveals and countdowns.
// All pointer effects are automatically disabled on touch devices and when the
// visitor prefers reduced motion.

import { state } from './store.js';
import { countdownParts, pad2 } from './utils.js';
import { t } from './i18n.js';

const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initMotion() {
  if (!finePointer() || reducedMotion()) return;

  let activeTilt = null;
  let rafId = 0;
  let lastEvent = null;

  const resetTilt = () => {
    if (!activeTilt) return;
    activeTilt.classList.remove('is-tilting');
    activeTilt.style.transform = '';
    activeTilt = null;
  };

  const processMove = () => {
    rafId = 0;
    const e = lastEvent;
    if (!e || !e.target?.closest) return;

    // Cursor-following spotlight glow
    const spot = e.target.closest('[data-spotlight]');
    if (spot) {
      const r = spot.getBoundingClientRect();
      spot.style.setProperty('--mx', `${e.clientX - r.left}px`);
      spot.style.setProperty('--my', `${e.clientY - r.top}px`);
    }

    // 3D tilt following the pointer
    const tilt = e.target.closest('[data-tilt]');
    if (tilt) {
      if (activeTilt !== tilt) {
        resetTilt();
        activeTilt = tilt;
        tilt.classList.add('is-tilting');
      }
      const r = tilt.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const max = Number(tilt.dataset.tilt) || 7;
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      const rx = (-py * max).toFixed(2);
      const ry = (px * max).toFixed(2);
      tilt.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
    } else if (activeTilt) {
      resetTilt();
    }
  };

  document.addEventListener(
    'pointermove',
    (e) => {
      lastEvent = e;
      if (rafId) return;
      rafId = requestAnimationFrame(processMove);
    },
    { passive: true }
  );
  document.addEventListener('pointerleave', resetTilt);
  document.addEventListener('pointercancel', resetTilt);
  window.addEventListener('blur', resetTilt);
}

export function initReveal() {
  const els = document.querySelectorAll('[data-reveal]');
  if (!els.length) return;
  if (reducedMotion() || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
  );
  els.forEach((el) => observer.observe(el));
}

/** Refresh every countdown element on the page (also called after re-renders). */
export function updateCountdowns() {
  const deadline = state.dealDeadline || Date.now();
  const { days, hours, mins, secs, ended } = countdownParts(deadline - Date.now());

  document.querySelectorAll('[data-countdown]').forEach((el) => {
    if (el.dataset.countdown === 'full') {
      const set = (name, val) => {
        const node = el.querySelector(`[data-cd="${name}"]`);
        if (node) node.textContent = val;
      };
      set('days', pad2(days));
      set('hours', pad2(hours));
      set('mins', pad2(mins));
      set('secs', pad2(secs));
      const labelEl = document.getElementById('dealsCountdownLabel');
      if (labelEl) labelEl.textContent = t(ended ? 'deals_ended' : 'deals_ends_in');
    } else {
      el.textContent = ended
        ? t('deals_ended')
        : days > 0
          ? `${days}d ${pad2(hours)}:${pad2(mins)}:${pad2(secs)}`
          : `${pad2(hours)}:${pad2(mins)}:${pad2(secs)}`;
    }
  });
}

export function initCountdowns() {
  updateCountdowns();
  setInterval(updateCountdowns, 1000);
}
