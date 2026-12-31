// Shared helpers: formatting, toasts, overlays, image fallbacks, product labels.

import { state, WHATSAPP_NUMBER } from './store.js';
import { t } from './i18n.js';
import { USD_RATE } from '../data/products.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatBDT(amount) {
  return `৳${Math.round(Number(amount) || 0).toLocaleString('en-US')}`;
}

export function formatUSD(amount) {
  return `$${Math.round((Number(amount) || 0) / USD_RATE).toLocaleString('en-US')}`;
}

/** Format a BDT amount in the currently selected display currency. */
export function formatPrice(amount) {
  return state.currency === 'USD' ? formatUSD(amount) : formatBDT(amount);
}

/** Generate a local SVG data-URI placeholder used when a remote image fails. */
export function fallbackImage(label = 'Electronic 360') {
  const safe = escapeHtml(label).slice(0, 28);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d4ed8"/><stop offset="1" stop-color="#06b6d4"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><circle cx="400" cy="270" r="90" fill="rgba(255,255,255,0.14)"/><text x="400" y="285" text-anchor="middle" font-family="Arial, sans-serif" font-size="56" font-weight="700" fill="white">360</text><text x="400" y="430" text-anchor="middle" font-family="Arial, sans-serif" font-size="34" font-weight="600" fill="rgba(255,255,255,0.92)">${safe}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Build an <img> tag with lazy loading and graceful fallback. */
export function imgTag(src, alt, className = '', fallbackLabel = 'Electronic 360') {
  const fb = fallbackImage(fallbackLabel).replaceAll('"', '%22');
  return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" class="${className}" data-fallback="${fb}" onerror="this.onerror=null;this.src=this.dataset.fallback;">`;
}

export function initials(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');
}

export function debounce(fn, wait = 150) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

// ---------------------------------------------------------------------------
// Overlays (modals + drawers)
// ---------------------------------------------------------------------------

function syncScrollLock() {
  const anyOpen = document.querySelector('.overlay.is-open');
  document.body.style.overflow = anyOpen ? 'hidden' : '';
}

export function openOverlay(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('is-open');
  el.setAttribute('aria-hidden', 'false');
  syncScrollLock();
}

export function closeOverlay(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('is-open');
  el.setAttribute('aria-hidden', 'true');
  syncScrollLock();
}

export function closeAllOverlays() {
  document.querySelectorAll('.overlay.is-open').forEach((el) => {
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
  });
  syncScrollLock();
}

// ---------------------------------------------------------------------------
// Toast notifications
// ---------------------------------------------------------------------------

export function toast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const colors = {
    success: 'bg-slate-900 dark:bg-white text-white dark:text-slate-900',
    error: 'bg-rose-600 text-white',
    info: 'bg-blue-600 text-white',
  };
  const icons = { success: 'check', error: 'x', info: 'sparkles' };

  const el = document.createElement('div');
  el.className = `toast-item pointer-events-auto flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold shadow-xl ${colors[type] || colors.success}`;
  el.setAttribute('role', 'status');
  el.innerHTML = `<span class="shrink-0 opacity-90">${svgIcon(icons[type] || 'check', 'w-4 h-4')}</span><span>${escapeHtml(message)}</span>`;
  container.appendChild(el);

  setTimeout(() => {
    el.classList.add('toast-out');
    setTimeout(() => el.remove(), 260);
  }, 2800);
}

// small local copy to avoid circular import with icons in this low-level module
function svgIcon(name, cls) {
  const p = {
    check: '<path d="m5 12 4 4L19 6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    sparkles: '<path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z"/>',
  }[name] || '';
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

// ---------------------------------------------------------------------------
// Product / label helpers
// ---------------------------------------------------------------------------

export function productName(product) {
  return state.lang === 'bn' ? product.nameBn || product.name : product.name;
}

export function productTagline(product) {
  return state.lang === 'bn' ? product.taglineBn || product.tagline : product.tagline;
}

export function productDesc(product) {
  return state.lang === 'bn' ? product.descBn || product.desc : product.desc;
}

export function productWarranty(product) {
  return state.lang === 'bn' ? product.warrantyBn || product.warranty : product.warranty;
}

export function catLabel(category) {
  return t(`cat_${String(category || '').toLowerCase()}`);
}

export function badgeLabel(badge) {
  return badge ? t(`badge_${badge}`) : '';
}

export function stockLabel(stock) {
  return t(stock === 'low' ? 'low_stock' : stock === 'out' ? 'out_of_stock' : 'in_stock');
}

export function stockClasses(stock) {
  if (stock === 'low') return 'bg-amber-500/15 text-amber-700 dark:text-amber-300';
  if (stock === 'out') return 'bg-rose-500/15 text-rose-700 dark:text-rose-300';
  return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
}

export function formatDate(iso, lang = state.lang) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return d.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return d.toLocaleString();
  }
}

export function countdownParts(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    mins: Math.floor((total % 3600) / 60),
    secs: total % 60,
    ended: total <= 0,
  };
}

export function countdownText(ms) {
  const { days, hours, mins, secs, ended } = countdownParts(ms);
  if (ended) return '00:00:00';
  return days > 0 ? `${days}d ${pad2(hours)}:${pad2(mins)}:${pad2(secs)}` : `${pad2(hours)}:${pad2(mins)}:${pad2(secs)}`;
}

export function waLink(message) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}
