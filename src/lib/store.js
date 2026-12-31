// ---------------------------------------------------------------------------
// Application state + localStorage persistence (cart, wishlist, orders, prefs)
// ---------------------------------------------------------------------------

import { getProduct, getStorageDelta } from '../data/products.js';

const KEYS = {
  prefs: 'e360_prefs_v1',
  cart: 'e360_cart_v1',
  wishlist: 'e360_wishlist_v1',
  orders: 'e360_orders_v1',
  profile: 'e360_profile_v1',
  deal: 'e360_deal_deadline_v1',
  newsletter: 'e360_newsletter_v1',
};

export const WHATSAPP_NUMBER = '8801522222000';
export const PHONE_DISPLAY = '01522222000';
export const EMAIL = 'mdnafizx69@gmail.com';
export const DELIVERY_FEES = { inside: 120, outside: 150 };

export const state = {
  lang: 'en',
  currency: 'BDT',
  theme: 'light',
  category: 'All',
  search: '',
  sort: 'featured',
  cart: [],
  wishlist: [],
  orders: [],
  profile: null,
  dealDeadline: 0,
};

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable (private mode / full quota) — fail silently.
  }
}

export function loadState() {
  const prefs = readJSON(KEYS.prefs, {});
  state.lang = prefs.lang === 'bn' ? 'bn' : 'en';
  state.currency = prefs.currency === 'USD' ? 'USD' : 'BDT';
  state.theme =
    prefs.theme ||
    (typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light');

  const cart = readJSON(KEYS.cart, []);
  state.cart = Array.isArray(cart)
    ? cart
        .filter((i) => i && getProduct(i.id) && Number(i.qty) > 0)
        .map((i) => ({
          id: Number(i.id),
          color: typeof i.color === 'string' ? i.color : '',
          storage: typeof i.storage === 'string' ? i.storage : '',
          qty: Math.min(99, Math.max(1, Math.floor(Number(i.qty) || 1))),
        }))
    : [];

  const wishlist = readJSON(KEYS.wishlist, []);
  state.wishlist = Array.isArray(wishlist)
    ? [...new Set(wishlist.map(Number).filter((id) => getProduct(id)))]
    : [];

  const orders = readJSON(KEYS.orders, []);
  state.orders = Array.isArray(orders) ? orders.filter((o) => o && o.id && Array.isArray(o.items)) : [];

  const profile = readJSON(KEYS.profile, null);
  state.profile = profile && typeof profile === 'object' ? profile : null;

  ensureDealDeadline();
}

function ensureDealDeadline() {
  let deadline = Number(localStorage.getItem(KEYS.deal)) || 0;
  if (!deadline || deadline < Date.now()) {
    deadline = Date.now() + 36 * 60 * 60 * 1000; // 36-hour rolling flash sale
    try {
      localStorage.setItem(KEYS.deal, String(deadline));
    } catch {
      /* ignore */
    }
  }
  state.dealDeadline = deadline;
  return deadline;
}

export function getDealDeadline() {
  if (!state.dealDeadline || state.dealDeadline < Date.now()) return ensureDealDeadline();
  return state.dealDeadline;
}

export function savePrefs() {
  writeJSON(KEYS.prefs, { lang: state.lang, currency: state.currency, theme: state.theme });
}

export function applyTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
  }
  savePrefs();
}

export function setLanguage(lang) {
  state.lang = lang === 'bn' ? 'bn' : 'en';
  savePrefs();
}

export function setCurrency(currency) {
  state.currency = currency === 'USD' ? 'USD' : 'BDT';
  savePrefs();
}

// ---------------------------------------------------------------------------
// Cart
// ---------------------------------------------------------------------------

export function cartKey(item) {
  return `${item.id}|${item.color || ''}|${item.storage || ''}`;
}

export function saveCart() {
  writeJSON(KEYS.cart, state.cart);
}

export function addToCart(productId, options = {}) {
  const product = getProduct(productId);
  if (!product || product.stock === 'out') return null;

  const color = options.color ?? product.colors?.[0]?.name ?? '';
  const storage = options.storage ?? product.storages?.[0]?.name ?? '';
  const qty = Math.max(1, Math.floor(Number(options.qty) || 1));

  const existing = state.cart.find((i) => i.id === product.id && i.color === color && i.storage === storage);
  if (existing) {
    existing.qty = Math.min(99, existing.qty + qty);
  } else {
    state.cart.push({ id: product.id, color, storage, qty });
  }
  saveCart();
  return { product, color, storage, qty };
}

export function removeFromCart(id, color = '', storage = '') {
  state.cart = state.cart.filter((i) => !(i.id === Number(id) && i.color === color && i.storage === storage));
  saveCart();
}

export function updateCartQty(id, color, storage, delta) {
  const item = state.cart.find((i) => i.id === Number(id) && i.color === color && i.storage === storage);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    removeFromCart(id, color, storage);
  } else {
    item.qty = Math.min(99, item.qty);
    saveCart();
  }
}

export function clearCart() {
  state.cart = [];
  saveCart();
}

export function cartItemsDetailed() {
  return state.cart
    .map((item) => {
      const product = getProduct(item.id);
      if (!product) return null;
      const unitPrice = product.price + getStorageDelta(product, item.storage);
      return {
        ...item,
        key: cartKey(item),
        product,
        unitPrice,
        lineTotal: unitPrice * item.qty,
      };
    })
    .filter(Boolean);
}

export function cartCount() {
  return state.cart.reduce((sum, item) => sum + item.qty, 0);
}

export function cartSubtotal() {
  return cartItemsDetailed().reduce((sum, item) => sum + item.lineTotal, 0);
}

// ---------------------------------------------------------------------------
// Wishlist
// ---------------------------------------------------------------------------

export function saveWishlist() {
  writeJSON(KEYS.wishlist, state.wishlist);
}

export function isWishlisted(productId) {
  return state.wishlist.includes(Number(productId));
}

export function toggleWishlist(productId) {
  const id = Number(productId);
  const idx = state.wishlist.indexOf(id);
  let added = false;
  if (idx >= 0) {
    state.wishlist.splice(idx, 1);
  } else {
    state.wishlist.push(id);
    added = true;
  }
  saveWishlist();
  return added;
}

// ---------------------------------------------------------------------------
// Profile & Orders
// ---------------------------------------------------------------------------

export function saveProfile(profile) {
  state.profile = {
    name: String(profile.name || '').trim(),
    phone: String(profile.phone || '').trim(),
  };
  writeJSON(KEYS.profile, state.profile);
}

export function saveOrders() {
  writeJSON(KEYS.orders, state.orders);
}

export function generateOrderId() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 20; attempt++) {
    let suffix = '';
    for (let i = 0; i < 4; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
    const id = `E360-${ymd}-${suffix}`;
    if (!state.orders.some((o) => o.id === id)) return id;
  }
  return `E360-${ymd}-${Date.now().toString(36).toUpperCase().slice(-4)}`;
}

export function addOrder(order) {
  state.orders.unshift(order);
  saveOrders();
}

export function saveNewsletterEmail(email) {
  const list = readJSON(KEYS.newsletter, []);
  const next = Array.isArray(list) ? list : [];
  const clean = String(email || '').trim().toLowerCase();
  if (clean && !next.includes(clean)) {
    next.push(clean);
    writeJSON(KEYS.newsletter, next);
  }
}
