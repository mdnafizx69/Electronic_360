// Cart drawer + Wishlist drawer (both persisted in localStorage).

import { getProduct } from '../data/products.js';
import { icon } from '../lib/icons.js';
import { t } from '../lib/i18n.js';
import {
  addToCart,
  cartCount,
  cartItemsDetailed,
  cartSubtotal,
  isWishlisted,
  removeFromCart,
  state,
  toggleWishlist,
  updateCartQty,
} from '../lib/store.js';
import {
  escapeHtml,
  formatPrice,
  imgTag,
  productName,
  toast,
} from '../lib/utils.js';
import { renderCatalog, renderHotDeals } from './sections.js';

function variantText(item) {
  return [item.color, item.storage].filter(Boolean).join(' · ');
}

export function updateCartBadge() {
  const badge = document.getElementById('cartBadge');
  if (!badge) return;
  const count = cartCount();
  badge.textContent = String(count);
  badge.classList.toggle('hidden', count === 0);
}

export function updateWishlistBadge() {
  const badge = document.getElementById('wishlistBadge');
  if (!badge) return;
  const count = state.wishlist.length;
  badge.textContent = String(count);
  badge.classList.toggle('hidden', count === 0);
}

export function pulseBadge(id) {
  const el = document.getElementById(id);
  if (!el || el.classList.contains('hidden')) return;
  el.classList.remove('badge-pulse');
  void el.offsetWidth;
  el.classList.add('badge-pulse');
}

// ---------------------------------------------------------------------------
// Cart drawer
// ---------------------------------------------------------------------------

export function renderCartDrawer() {
  const overlay = document.getElementById('cartDrawer');
  if (!overlay) return;

  const items = cartItemsDetailed();
  const subtotal = cartSubtotal();

  const body = items.length
    ? `
      <div class="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
        ${items
          .map(
            (item) => `
          <div class="flex gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <button type="button" data-action="view-product" data-id="${item.id}" class="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white dark:bg-slate-900">
              ${imgTag(item.product.image, productName(item.product), 'h-full w-full object-cover', productName(item.product))}
            </button>
            <div class="min-w-0 flex-1">
              <div class="flex items-start justify-between gap-2">
                <button type="button" data-action="view-product" data-id="${item.id}" class="text-left text-sm font-extrabold leading-snug text-slate-900 transition-colors hover:text-blue-600 dark:text-white dark:hover:text-cyan-400">
                  ${escapeHtml(productName(item.product))}
                </button>
                <button type="button" data-cart-action="remove" data-id="${item.id}" data-color="${escapeHtml(item.color)}" data-storage="${escapeHtml(item.storage)}" aria-label="${escapeHtml(t('cart_remove'))}" title="${escapeHtml(t('cart_remove'))}" class="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/40">
                  ${icon('trash', 'w-4 h-4')}
                </button>
              </div>
              ${variantText(item) ? `<p class="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">${escapeHtml(variantText(item))}</p>` : ''}
              <div class="mt-2 flex items-center justify-between gap-2">
                <div class="inline-flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
                  <button type="button" data-cart-action="qty" data-dir="-1" data-id="${item.id}" data-color="${escapeHtml(item.color)}" data-storage="${escapeHtml(item.storage)}" aria-label="-1" class="flex h-8 w-8 items-center justify-center text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">${icon('minus', 'w-3.5 h-3.5')}</button>
                  <span class="w-8 text-center text-xs font-extrabold text-slate-900 dark:text-white">${item.qty}</span>
                  <button type="button" data-cart-action="qty" data-dir="1" data-id="${item.id}" data-color="${escapeHtml(item.color)}" data-storage="${escapeHtml(item.storage)}" aria-label="+1" class="flex h-8 w-8 items-center justify-center text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">${icon('plus', 'w-3.5 h-3.5')}</button>
                </div>
                <div class="text-right">
                  <p class="text-xs font-extrabold text-slate-900 dark:text-white">${formatPrice(item.lineTotal)}</p>
                  ${item.qty > 1 ? `<p class="text-[10px] text-slate-400">${formatPrice(item.unitPrice)} × ${item.qty}</p>` : ''}
                </div>
              </div>
            </div>
          </div>`
          )
          .join('')}
      </div>
      <div class="space-y-3 border-t border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/80 sm:p-5">
        <div class="flex items-center justify-between text-sm">
          <span class="font-semibold text-slate-600 dark:text-slate-400">${escapeHtml(t('cart_subtotal'))}</span>
          <span class="font-display text-lg font-extrabold text-slate-900 dark:text-white">${formatPrice(subtotal)}</span>
        </div>
        <p class="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">${escapeHtml(t('cart_delivery_note'))}</p>
        <button type="button" data-action="open-checkout" class="btn-primary spotlight w-full" data-spotlight>
          ${icon('bag', 'w-4 h-4')} <span>${escapeHtml(t('cart_checkout'))}</span>
        </button>
        <button type="button" data-close class="w-full rounded-xl px-4 py-2.5 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
          ${escapeHtml(t('cart_continue'))}
        </button>
      </div>`
    : `
      <div class="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
        <div class="flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-cyan-400">
          ${icon('cart', 'w-9 h-9')}
        </div>
        <h3 class="mt-5 font-display text-lg font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('cart_empty_title'))}</h3>
        <p class="mt-1.5 max-w-xs text-sm text-slate-500 dark:text-slate-400">${escapeHtml(t('cart_empty_desc'))}</p>
        <button type="button" data-action="goto-products" class="btn-primary mt-5 spotlight" data-spotlight>
          ${icon('bag', 'w-4 h-4')} <span>${escapeHtml(t('cart_continue'))}</span>
        </button>
      </div>`;

  overlay.innerHTML = `
    <div class="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" data-close></div>
    <aside class="drawer-panel absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900" role="dialog" aria-modal="true" aria-label="${escapeHtml(t('cart_heading'))}">
      <div class="flex items-start justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800 sm:p-5">
        <div>
          <h3 class="font-display text-lg font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('cart_heading'))} ${items.length ? `<span class="ml-1 text-sm font-bold text-blue-600 dark:text-cyan-400">(${cartCount()})</span>` : ''}</h3>
          <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">${escapeHtml(t('cart_subtitle'))}</p>
        </div>
        <button type="button" data-close aria-label="${escapeHtml(t('close'))}" class="rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800">
          ${icon('x', 'w-5 h-5')}
        </button>
      </div>
      ${body}
    </aside>
  `;

  updateCartBadge();
}

// ---------------------------------------------------------------------------
// Wishlist drawer
// ---------------------------------------------------------------------------

export function renderWishlistDrawer() {
  const overlay = document.getElementById('wishlistDrawer');
  if (!overlay) return;

  const items = state.wishlist.map((id) => getProduct(id)).filter(Boolean);

  const body = items.length
    ? `
      <div class="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
        ${items
          .map(
            (product) => `
          <div class="flex gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <button type="button" data-action="view-product" data-id="${product.id}" class="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white dark:bg-slate-900">
              ${imgTag(product.image, productName(product), 'h-full w-full object-cover', productName(product))}
            </button>
            <div class="min-w-0 flex-1">
              <div class="flex items-start justify-between gap-2">
                <button type="button" data-action="view-product" data-id="${product.id}" class="text-left text-sm font-extrabold leading-snug text-slate-900 transition-colors hover:text-blue-600 dark:text-white dark:hover:text-cyan-400">
                  ${escapeHtml(productName(product))}
                </button>
                <button type="button" data-wish-action="remove" data-id="${product.id}" aria-label="${escapeHtml(t('wishlist_remove'))}" title="${escapeHtml(t('wishlist_remove'))}" class="shrink-0 rounded-lg p-1.5 text-rose-500 transition-colors hover:bg-rose-50 dark:hover:bg-rose-950/40">
                  ${icon('heart', 'w-4 h-4 fill-current')}
                </button>
              </div>
              <p class="mt-1 font-display text-sm font-extrabold text-slate-900 dark:text-white">${formatPrice(product.price)}</p>
              <div class="mt-2 flex items-center gap-2">
                <button type="button" data-wish-action="add" data-id="${product.id}" class="btn-primary spotlight !px-3 !py-2 text-[11px]" data-spotlight>
                  ${icon('cart', 'w-3.5 h-3.5')} <span>${escapeHtml(t('wishlist_add_to_cart'))}</span>
                </button>
                <span class="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">${escapeHtml(t('in_stock'))}</span>
              </div>
            </div>
          </div>`
          )
          .join('')}
      </div>
      <div class="border-t border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/80 sm:p-5">
        <button type="button" data-close class="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          ${escapeHtml(t('wishlist_continue'))}
        </button>
      </div>`
    : `
      <div class="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
        <div class="flex h-20 w-20 items-center justify-center rounded-3xl bg-rose-50 text-rose-500 dark:bg-rose-950/40 dark:text-rose-300">
          ${icon('heart', 'w-9 h-9')}
        </div>
        <h3 class="mt-5 font-display text-lg font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('wishlist_empty_title'))}</h3>
        <p class="mt-1.5 max-w-xs text-sm text-slate-500 dark:text-slate-400">${escapeHtml(t('wishlist_empty_desc'))}</p>
        <button type="button" data-action="goto-products" class="btn-primary mt-5 spotlight" data-spotlight>
          ${icon('bag', 'w-4 h-4')} <span>${escapeHtml(t('wishlist_continue'))}</span>
        </button>
      </div>`;

  overlay.innerHTML = `
    <div class="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" data-close></div>
    <aside class="drawer-panel absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900" role="dialog" aria-modal="true" aria-label="${escapeHtml(t('wishlist_heading'))}">
      <div class="flex items-start justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800 sm:p-5">
        <div>
          <h3 class="font-display text-lg font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('wishlist_heading'))} ${items.length ? `<span class="ml-1 text-sm font-bold text-blue-600 dark:text-cyan-400">(${items.length})</span>` : ''}</h3>
          <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">${escapeHtml(t('wishlist_subtitle'))}</p>
        </div>
        <button type="button" data-close aria-label="${escapeHtml(t('close'))}" class="rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800">
          ${icon('x', 'w-5 h-5')}
        </button>
      </div>
      ${body}
    </aside>
  `;

  updateWishlistBadge();
}

export function refreshCartUI() {
  renderCartDrawer();
  updateWishlistBadge();
}

export function refreshWishlistUI() {
  renderWishlistDrawer();
  renderCatalog();
  renderHotDeals();
}

export function initCartAndWishlist() {
  const cartOverlay = document.getElementById('cartDrawer');
  const wishOverlay = document.getElementById('wishlistDrawer');

  cartOverlay?.addEventListener('click', (e) => {
    const el = e.target.closest('[data-cart-action]');
    if (!el) return;
    const action = el.dataset.cartAction;
    const id = Number(el.dataset.id);
    const color = el.dataset.color || '';
    const storage = el.dataset.storage || '';

    if (action === 'qty') {
      updateCartQty(id, color, storage, Number(el.dataset.dir) || 0);
      renderCartDrawer();
    } else if (action === 'remove') {
      removeFromCart(id, color, storage);
      renderCartDrawer();
      toast(t('cart_item_removed'), 'info');
    }
  });

  wishOverlay?.addEventListener('click', (e) => {
    const el = e.target.closest('[data-wish-action]');
    if (!el) return;
    const action = el.dataset.wishAction;
    const id = Number(el.dataset.id);
    const product = getProduct(id);
    if (!product) return;

    if (action === 'add') {
      const added = addToCart(product.id, {
        color: product.colors?.[0]?.name || '',
        storage: product.storages?.[0]?.name || '',
        qty: 1,
      });
      if (added) {
        renderCartDrawer();
        toast(`${productName(product)} ${t('added_to_cart')}`);
      }
    } else if (action === 'remove') {
      if (isWishlisted(id)) toggleWishlist(id);
      renderWishlistDrawer();
      refreshWishlistUI();
      toast(t('removed_from_wishlist'), 'info');
    }
  });

  document.addEventListener('e360:wishlist-changed', () => {
    renderWishlistDrawer();
  });
}
