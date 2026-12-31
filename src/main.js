// ---------------------------------------------------------------------------
// Electronic 360 — application entry point
// Wires state, dynamic views, overlays and global event handlers together.
// ---------------------------------------------------------------------------

import './style.css';

import {
  addToCart,
  applyTheme,
  loadState,
  saveNewsletterEmail,
  setCurrency,
  setLanguage,
  state,
  toggleWishlist,
} from './lib/store.js';
import { applyStaticI18n, t } from './lib/i18n.js';
import {
  closeOverlay,
  openOverlay,
  productName,
  scrollToId,
  toast,
  waLink,
} from './lib/utils.js';
import { initCountdowns, initMotion, initReveal, updateCountdowns } from './lib/motion.js';

import { initHero, renderHero } from './views/hero.js';
import {
  renderBenefits,
  renderCatalog,
  renderCategories,
  renderHotDeals,
  renderTestimonials,
} from './views/sections.js';
import { initProductModal, openProductModal, refreshProductModal } from './views/productModal.js';
import {
  initCartAndWishlist,
  pulseBadge,
  renderCartDrawer,
  renderWishlistDrawer,
} from './views/cart.js';
import { initCheckout, openCheckout, refreshCheckout } from './views/checkout.js';
import { initAccount, openAccount, refreshAccount } from './views/account.js';

const PHONE_RE = /^(?:\+?88)?01[3-9]\d{8}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Cache static DOM refs
const mobileMenu = document.getElementById('mobileMenu');
const menuToggle = document.getElementById('menuToggle');
const headerSearch = document.getElementById('headerSearch');
const mobileSearch = document.getElementById('mobileSearch');
const catalogSearch = document.getElementById('catalogSearch');
const sortSelect = document.getElementById('sortSelect');
const allSearchInputs = [headerSearch, mobileSearch, catalogSearch].filter(Boolean);

// ---------------------------------------------------------------------------
// Header / menu helpers
// ---------------------------------------------------------------------------

function syncMenuA11y() {
  if (!mobileMenu || !menuToggle) return;
  const isOpen = !mobileMenu.classList.contains('hidden');
  const label = t(isOpen ? 'menu_close' : 'menu_open');
  menuToggle.setAttribute('aria-label', label);
  menuToggle.setAttribute('title', label);
  menuToggle.setAttribute('aria-expanded', String(isOpen));
}

function setMenu(open) {
  if (!mobileMenu || !menuToggle) return;
  mobileMenu.classList.toggle('hidden', !open);
  document.getElementById('menuIconOpen')?.classList.toggle('hidden', open);
  document.getElementById('menuIconClose')?.classList.toggle('hidden', !open);
  syncMenuA11y();
}

function updateTogglesUI() {
  document.querySelectorAll('[data-lang-label]').forEach((el) => {
    el.textContent = t('lang_toggle');
  });
  const currencyLabel = state.currency === 'USD' ? '$ USD' : '৳ BDT';
  document.querySelectorAll('[data-currency-label]').forEach((el) => {
    el.textContent = currencyLabel;
  });
  syncMenuA11y();
}

function updateStaticLinks() {
  document.querySelectorAll('[data-wa-default]').forEach((a) => {
    a.setAttribute('href', waLink(t('wa_greeting')));
  });
}

// ---------------------------------------------------------------------------
// Dynamic rendering
// ---------------------------------------------------------------------------

function renderInitialViews() {
  renderHero();
  renderBenefits();
  renderCategories();
  renderHotDeals();
  renderTestimonials();
  renderCatalog();
  renderCartDrawer();
  renderWishlistDrawer();
  updateCountdowns();
}

/** Re-render every dynamic view after a language or currency change. */
function refreshDynamicViews() {
  renderHero();
  renderBenefits();
  renderCategories();
  renderHotDeals();
  renderTestimonials();
  renderCatalog();
  renderCartDrawer();
  renderWishlistDrawer();
  refreshProductModal();
  refreshCheckout();
  refreshAccount();
  updateCountdowns();
}

function toggleLanguage() {
  setLanguage(state.lang === 'en' ? 'bn' : 'en');
  applyStaticI18n();
  updateStaticLinks();
  refreshDynamicViews();
  updateTogglesUI();
}

function toggleCurrency() {
  setCurrency(state.currency === 'USD' ? 'BDT' : 'USD');
  refreshDynamicViews();
  updateTogglesUI();
}

function toggleTheme() {
  applyTheme(state.theme === 'dark' ? 'light' : 'dark');
}

// ---------------------------------------------------------------------------
// Catalog filters
// ---------------------------------------------------------------------------

function syncSearchInputs(value, source) {
  allSearchInputs.forEach((inp) => {
    if (inp !== source && inp.value !== value) inp.value = value;
  });
}

function applySearch(value, source) {
  state.search = value;
  syncSearchInputs(value, source);
  renderCatalog();
}

function setCategory(category, shouldScroll = false) {
  state.category = category || 'All';
  renderCatalog();
  if (shouldScroll) scrollToId('products');
}

function resetFilters() {
  state.category = 'All';
  state.search = '';
  state.sort = 'featured';
  syncSearchInputs('', null);
  renderCatalog();
}

// ---------------------------------------------------------------------------
// Global click handling (header, cards, footer, drawer CTAs)
// ---------------------------------------------------------------------------

function handleGlobalClick(e) {
  // Close overlay when clicking backdrop or any [data-close] element
  const closeEl = e.target.closest('[data-close]');
  if (closeEl) {
    const overlay = closeEl.closest('.overlay');
    if (overlay) closeOverlay(overlay.id);
    return;
  }

  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;

  const action = actionEl.dataset.action;
  const id = Number(actionEl.dataset.id);

  switch (action) {
    case 'toggle-lang':
      toggleLanguage();
      break;

    case 'toggle-currency':
      toggleCurrency();
      break;

    case 'toggle-theme':
      toggleTheme();
      break;

    case 'open-cart':
      renderCartDrawer();
      openOverlay('cartDrawer');
      break;

    case 'open-wishlist':
      renderWishlistDrawer();
      openOverlay('wishlistDrawer');
      break;

    case 'open-account':
      setMenu(false);
      openAccount();
      break;

    case 'view-orders':
      openAccount();
      break;

    case 'view-product':
      if (id) openProductModal(id);
      break;

    case 'add-to-cart': {
      const added = addToCart(id, { qty: 1 });
      if (added) {
        renderCartDrawer();
        pulseBadge('cartBadge');
        toast(`${productName(added.product)} ${t('added_to_cart')}`);
      }
      break;
    }

    case 'toggle-wishlist': {
      const added = toggleWishlist(id);
      toast(t(added ? 'added_to_wishlist' : 'removed_from_wishlist'), added ? 'success' : 'info');
      renderCatalog();
      renderHotDeals();
      renderWishlistDrawer();
      updateCountdowns();
      pulseBadge('wishlistBadge');
      break;
    }

    case 'set-category':
      setCategory(actionEl.dataset.category, !actionEl.closest('#categoryTabs'));
      break;

    case 'reset-filters':
      resetFilters();
      break;

    case 'open-checkout':
      closeOverlay('cartDrawer');
      closeOverlay('wishlistDrawer');
      openCheckout();
      break;

    case 'goto-products':
      closeOverlay('cartDrawer');
      closeOverlay('wishlistDrawer');
      scrollToId('products');
      break;

    default:
      break;
  }
}

// ---------------------------------------------------------------------------
// Forms: booking, contact, newsletter
// ---------------------------------------------------------------------------

function localISODate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function setBookingDateDefaults() {
  const dateEl = document.getElementById('bookDate');
  if (!dateEl) return;
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  dateEl.min = localISODate(today);
  dateEl.value = localISODate(tomorrow);
}

function initBooking() {
  const form = document.getElementById('bookingForm');
  if (!form) return;
  setBookingDateDefaults();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const serviceSel = document.getElementById('bookService');
    const nameEl = document.getElementById('bookName');
    const phoneEl = document.getElementById('bookPhone');
    const dateEl = document.getElementById('bookDate');
    const timeSel = document.getElementById('bookTime');

    const name = nameEl.value.trim();
    const phone = phoneEl.value.trim();
    const date = dateEl.value;
    if (!name || !phone || !date) {
      toast(t('booking_err'), 'error');
      return;
    }
    if (!PHONE_RE.test(phone.replace(/[\s\-()]/g, ''))) {
      toast(t('checkout_err_phone'), 'error');
      phoneEl.focus();
      return;
    }

    const serviceText = serviceSel.options[serviceSel.selectedIndex]?.textContent || '';
    const timeText = timeSel.options[timeSel.selectedIndex]?.textContent || '';
    const message = [
      `📅 *${t('booking_heading')}* — Electronic 360`,
      `🔧 ${t('booking_service')}: ${serviceText}`,
      `👤 ${t('booking_name')}: ${name}`,
      `📞 ${t('booking_phone')}: ${phone}`,
      `🗓️ ${t('booking_date')}: ${date}`,
      `⏰ ${t('booking_time')}: ${timeText}`,
    ].join('\n');

    const link = document.createElement('a');
    link.href = waLink(message);
    link.target = '_blank';
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();

    toast(t('booking_success'));
    form.reset();
    setBookingDateDefaults();
  });
}

function initContact() {
  const form = document.getElementById('contactForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('contactName').value.trim();
    const email = document.getElementById('contactEmail').value.trim();
    const subject = document.getElementById('contactSubject').value.trim();
    const message = document.getElementById('contactMessage').value.trim();

    if (!name || !EMAIL_RE.test(email) || !subject || !message) {
      toast(t('contact_err'), 'error');
      return;
    }

    const body = `${message}\n\n— ${name}\n${email}`;
    window.location.href = `mailto:mdnafizx69@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    toast(t('contact_success'));
    form.reset();
  });
}

function initNewsletter() {
  const form = document.getElementById('newsletterForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('newsletterEmail');
    const email = input.value.trim();
    if (!EMAIL_RE.test(email)) {
      toast(t('footer_newsletter_invalid'), 'error');
      input.focus();
      return;
    }
    saveNewsletterEmail(email);
    toast(t('footer_subscribed'));
    input.value = '';
  });
}

// ---------------------------------------------------------------------------
// Header scroll state + scroll spy
// ---------------------------------------------------------------------------

function initScrollEffects() {
  const header = document.getElementById('siteHeader');
  const sectionIds = ['home', 'categories', 'deals', 'products', 'reviews', 'contact'];
  const navLinks = [...document.querySelectorAll('[data-nav]')];
  let ticking = false;

  const update = () => {
    ticking = false;
    header?.classList.toggle('is-scrolled', window.scrollY > 8);

    let current = 'home';
    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= 160) current = id;
    }
    navLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.nav === current));
  };

  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    },
    { passive: true }
  );
  update();
}

// ---------------------------------------------------------------------------
// Global listeners
// ---------------------------------------------------------------------------

function initGlobalListeners() {
  // Click delegation
  document.addEventListener('click', handleGlobalClick);

  // Mobile menu
  menuToggle?.addEventListener('click', () => {
    setMenu(mobileMenu?.classList.contains('hidden'));
  });
  mobileMenu?.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) setMenu(false);
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth >= 1280 && mobileMenu && !mobileMenu.classList.contains('hidden')) setMenu(false);
  });

  // Search inputs
  allSearchInputs.forEach((inp) => {
    inp.addEventListener('input', () => applySearch(inp.value, inp));
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        setMenu(false);
        scrollToId('products');
      }
    });
  });

  // Sort
  sortSelect?.addEventListener('change', () => {
    state.sort = sortSelect.value || 'featured';
    renderCatalog();
  });

  // Escape closes topmost overlay / mobile menu
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const openOverlays = [...document.querySelectorAll('.overlay.is-open')];
    if (openOverlays.length) {
      closeOverlay(openOverlays[openOverlays.length - 1].id);
      return;
    }
    if (mobileMenu && !mobileMenu.classList.contains('hidden')) setMenu(false);
  });

  // Cross-view notifications
  document.addEventListener('e360:wishlist-changed', () => {
    pulseBadge('wishlistBadge');
    updateCountdowns();
  });
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

function init() {
  loadState();

  renderInitialViews();
  applyStaticI18n();
  updateStaticLinks();
  updateTogglesUI();

  initHero();
  initProductModal();
  initCartAndWishlist();
  initCheckout();
  initAccount();

  initGlobalListeners();
  initBooking();
  initContact();
  initNewsletter();

  initMotion();
  initReveal();
  initCountdowns();
  initScrollEffects();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
