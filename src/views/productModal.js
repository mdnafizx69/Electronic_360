// Product detail modal: gallery, variants, specs, warranty and actions.

import { getDiscountPercent, getProduct } from '../data/products.js';
import { icon } from '../lib/icons.js';
import { t } from '../lib/i18n.js';
import { addToCart, isWishlisted, toggleWishlist } from '../lib/store.js';
import {
  badgeLabel,
  catLabel,
  closeOverlay,
  escapeHtml,
  formatBDT,
  formatPrice,
  imgTag,
  productDesc,
  productName,
  productTagline,
  productWarranty,
  stockClasses,
  stockLabel,
  toast,
  waLink,
} from '../lib/utils.js';
import { renderCartDrawer } from './cart.js';
import { openCheckout } from './checkout.js';
import { renderCatalog, renderHotDeals } from './sections.js';

const modalState = {
  productId: null,
  colorIndex: 0,
  storageIndex: 0,
  qty: 1,
  imageIndex: 0,
};

function stars(rating) {
  const full = Math.round(rating);
  return Array.from({ length: 5 }, (_, i) =>
    icon('star', `w-4 h-4 ${i < full ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600'}`)
  ).join('');
}

function renderStarsRow(product) {
  return `
    <div class="mt-2 flex flex-wrap items-center gap-2">
      <span class="flex items-center gap-0.5">${stars(product.rating)}</span>
      <span class="text-xs font-bold text-slate-700 dark:text-slate-200">${product.rating.toFixed(1)}</span>
      <span class="text-xs text-slate-500 dark:text-slate-400">${escapeHtml(t('rating_reviews', { count: product.reviews }))}</span>
      <span class="inline-flex items-center rounded-full ${stockClasses(product.stock)} px-2.5 py-1 text-[10px] font-bold">${escapeHtml(stockLabel(product.stock))}</span>
    </div>`;
}

export function openProductModal(productId) {
  const product = getProduct(productId);
  if (!product) return;
  modalState.productId = product.id;
  modalState.colorIndex = 0;
  modalState.storageIndex = 0;
  modalState.qty = 1;
  modalState.imageIndex = 0;

  renderProductModal();
  const overlay = document.getElementById('productModal');
  if (overlay) overlay.classList.add('is-open');
  overlay?.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  const panel = overlay?.querySelector('[data-panel]');
  if (panel) panel.scrollTop = 0;
}

export function renderProductModal() {
  const product = getProduct(modalState.productId);
  const content = document.getElementById('productModalContent');
  if (!product || !content) return;

  const panel = document.querySelector('#productModal [data-panel]');
  const prevScroll = panel?.scrollTop || 0;

  const colors = product.colors?.length ? product.colors : [];
  const storages = product.storages?.length ? product.storages : [];
  modalState.colorIndex = Math.min(modalState.colorIndex, Math.max(0, colors.length - 1));
  modalState.storageIndex = Math.min(modalState.storageIndex, Math.max(0, storages.length - 1));

  const selectedColor = colors[modalState.colorIndex];
  const selectedStorage = storages[modalState.storageIndex];
  const storageDelta = selectedStorage?.delta || 0;
  const unitPrice = product.price + storageDelta;
  const oldUnitPrice = product.oldPrice ? product.oldPrice + storageDelta : 0;
  const discount = getDiscountPercent({ price: unitPrice, oldPrice: oldUnitPrice });
  const inWishlist = isWishlisted(product.id);
  const name = productName(product);
  const gallery = product.gallery?.length ? product.gallery : [product.image];
  const imageIndex = Math.min(modalState.imageIndex, gallery.length - 1);
  const canBuy = product.stock !== 'out';

  const variantText = [selectedColor?.name, selectedStorage?.name].filter(Boolean).join(' / ');
  const waMessage = `Hi Electronic 360, I have a question about ${name}${variantText ? ` (${variantText})` : ''}. Price: ${formatBDT(unitPrice)}.`;
  const specs = Object.entries(product.specs || {});

  content.innerHTML = `
    <div class="grid lg:grid-cols-2">
      <!-- Gallery -->
      <div class="relative bg-slate-100 p-4 pt-16 dark:bg-slate-800/60 sm:p-6 sm:pt-16 lg:rounded-l-3xl lg:pt-6">
        <div class="relative aspect-square overflow-hidden rounded-2xl border border-slate-200/70 bg-white dark:border-slate-700/70 dark:bg-slate-900">
          ${imgTag(gallery[imageIndex], name, 'h-full w-full object-cover', name)}
          ${
            discount > 0
              ? `<span class="absolute left-4 top-4 rounded-full bg-rose-500 px-3 py-1 text-xs font-extrabold text-white shadow-lg shadow-rose-500/30">-${discount}%</span>`
              : ''
          }
          <button type="button" data-pm="wish" aria-label="${escapeHtml(t(inWishlist ? 'wishlist_remove' : 'wishlist_add'))}" class="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/70 bg-white/85 text-slate-600 shadow-sm backdrop-blur transition-all hover:scale-110 hover:text-rose-500 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-300 ${inWishlist ? '!text-rose-500' : ''}">
            ${icon('heart', `w-5 h-5 ${inWishlist ? 'fill-current' : ''}`)}
          </button>
        </div>

        ${
          gallery.length > 1
            ? `<div class="mt-3 grid grid-cols-3 gap-3">
                ${gallery
                  .map(
                    (g, i) => `
                  <button type="button" data-pm="thumb" data-index="${i}" aria-label="${escapeHtml(name)} ${i + 1}" class="relative aspect-square overflow-hidden rounded-xl border-2 bg-white transition-all dark:bg-slate-900 ${
                    i === imageIndex
                      ? 'border-blue-600 dark:border-cyan-400'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }">
                    ${imgTag(g, `${name} ${i + 1}`, 'h-full w-full object-cover', name)}
                  </button>`
                  )
                  .join('')}
              </div>`
            : ''
        }

        <div class="mt-4 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/80 px-3.5 py-2.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
          ${icon('lock', 'w-4 h-4 text-emerald-500')}
          ${escapeHtml(t('checkout_secure'))}
        </div>
      </div>

      <!-- Details -->
      <div class="relative p-5 sm:p-7 lg:pt-8">
        <div class="flex flex-wrap items-center gap-2 pr-12">
          <span class="text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600 dark:text-cyan-400">${escapeHtml(catLabel(product.category))} · ${escapeHtml(product.brand)}</span>
          ${product.badge ? `<span class="rounded-full bg-blue-600/10 px-2.5 py-1 text-[10px] font-extrabold text-blue-700 dark:bg-blue-400/10 dark:text-cyan-300">${escapeHtml(badgeLabel(product.badge))}</span>` : ''}
        </div>

        <h2 class="mt-2 font-display text-2xl font-extrabold leading-tight text-slate-900 dark:text-white sm:text-3xl">${escapeHtml(name)}</h2>
        <p class="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">${escapeHtml(productTagline(product))}</p>
        ${renderStarsRow(product)}

        <div class="mt-4 flex flex-wrap items-end gap-x-3 gap-y-1">
          <span class="font-display text-3xl font-extrabold text-blue-600 dark:text-cyan-400">${formatPrice(unitPrice)}</span>
          ${oldUnitPrice > unitPrice ? `<span class="text-sm text-slate-400 line-through">${formatPrice(oldUnitPrice)}</span>` : ''}
          ${
            oldUnitPrice > unitPrice
              ? `<span class="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">${escapeHtml(t('hero_save', { amount: formatPrice(oldUnitPrice - unitPrice) }))}</span>`
              : ''
          }
        </div>

        ${
          colors.length
            ? `<div class="mt-5">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-bold text-slate-700 dark:text-slate-200">${escapeHtml(t('modal_color'))} <span class="font-semibold text-slate-500 dark:text-slate-400">${escapeHtml(selectedColor?.name || '')}</span></span>
                </div>
                <div class="mt-2.5 flex flex-wrap items-center gap-2.5">
                  ${colors
                    .map(
                      (c, i) => `
                    <button type="button" data-pm="color" data-index="${i}" title="${escapeHtml(c.name)}" aria-label="${escapeHtml(c.name)}" class="flex h-9 w-9 items-center justify-center rounded-full border-2 transition-all ${
                      i === modalState.colorIndex
                        ? 'border-blue-600 ring-2 ring-blue-600/25 dark:border-cyan-400 dark:ring-cyan-400/25'
                        : 'border-slate-200 hover:border-slate-400 dark:border-slate-700'
                    }" style="background-color:${escapeHtml(c.hex)}">
                      ${i === modalState.colorIndex ? icon('check', `w-4 h-4 ${isLightColor(c.hex) ? 'text-slate-900' : 'text-white'}`) : ''}
                    </button>`
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }

        ${
          storages.length
            ? `<div class="mt-5">
                <span class="text-xs font-bold text-slate-700 dark:text-slate-200">${escapeHtml(t('modal_storage'))}</span>
                <div class="mt-2.5 flex flex-wrap gap-2">
                  ${storages
                    .map(
                      (s, i) => `
                    <button type="button" data-pm="storage" data-index="${i}" class="rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                      i === modalState.storageIndex
                        ? 'border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-500/25'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }">
                      ${escapeHtml(s.name)}${s.delta > 0 ? ` <span class="opacity-80">+${formatPrice(s.delta)}</span>` : ''}
                    </button>`
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }

        <!-- Quantity -->
        <div class="mt-5 flex flex-wrap items-center gap-3">
          <span class="text-xs font-bold text-slate-700 dark:text-slate-200">${escapeHtml(t('modal_quantity'))}</span>
          <div class="inline-flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
            <button type="button" data-pm="qty" data-delta="-1" aria-label="-1" class="flex h-10 w-10 items-center justify-center text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">${icon('minus', 'w-4 h-4')}</button>
            <span class="w-10 text-center text-sm font-extrabold text-slate-900 dark:text-white">${modalState.qty}</span>
            <button type="button" data-pm="qty" data-delta="1" aria-label="+1" class="flex h-10 w-10 items-center justify-center text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700">${icon('plus', 'w-4 h-4')}</button>
          </div>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-3">
          <button type="button" data-pm="add" ${canBuy ? '' : 'disabled'} class="btn-primary spotlight !px-4 disabled:cursor-not-allowed disabled:opacity-50" data-spotlight>
            ${icon('cart', 'w-4 h-4')} <span>${escapeHtml(t('modal_add_to_cart'))}</span>
          </button>
          <button type="button" data-pm="buy" ${canBuy ? '' : 'disabled'} class="btn-secondary spotlight !px-4 disabled:cursor-not-allowed disabled:opacity-50" data-spotlight>
            ${icon('zap', 'w-4 h-4 text-amber-500')} <span>${escapeHtml(t('modal_buy_now'))}</span>
          </button>
        </div>

        <div class="mt-3 grid grid-cols-2 gap-3">
          <button type="button" data-pm="wish" class="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition-all hover:border-rose-300 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            ${icon('heart', `w-4 h-4 ${inWishlist ? 'fill-current text-rose-500' : ''}`)} <span>${escapeHtml(t(inWishlist ? 'wishlist_remove' : 'wishlist_add'))}</span>
          </button>
          <a href="${waLink(waMessage)}" target="_blank" rel="noopener" class="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700 transition-all hover:border-emerald-400 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
            ${icon('whatsapp', 'w-4 h-4')} <span>${escapeHtml(t('modal_share_whatsapp'))}</span>
          </a>
        </div>

        <!-- Warranty -->
        <div class="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-200/70 bg-emerald-50/70 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white">${icon('shield', 'w-4 h-4')}</span>
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">${escapeHtml(t('modal_warranty'))}</p>
            <p class="mt-0.5 text-sm font-semibold text-slate-800 dark:text-slate-100">${escapeHtml(productWarranty(product))}</p>
          </div>
        </div>

        <!-- Description -->
        <div class="mt-5">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">${escapeHtml(t('modal_description'))}</h3>
          <p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">${escapeHtml(productDesc(product))}</p>
        </div>

        <!-- Specs -->
        <div class="mt-5">
          <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">${escapeHtml(t('modal_specs'))}</h3>
          <dl class="mt-2.5 grid gap-2 sm:grid-cols-2">
            ${specs
              .map(
                ([key, value]) => `
              <div class="rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
                <dt class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">${escapeHtml(t(`spec_${key}`))}</dt>
                <dd class="mt-0.5 text-xs font-bold leading-relaxed text-slate-800 dark:text-slate-100">${escapeHtml(value)}</dd>
              </div>`
              )
              .join('')}
          </dl>
        </div>
      </div>
    </div>
  `;

  if (panel) {
    requestAnimationFrame(() => {
      panel.scrollTop = prevScroll;
    });
  }
}

function isLightColor(hex) {
  const h = String(hex || '').replace('#', '');
  if (h.length !== 6) return false;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
}

function selectedVariants() {
  const product = getProduct(modalState.productId);
  if (!product) return null;
  const color = product.colors?.[modalState.colorIndex]?.name || '';
  const storage = product.storages?.[modalState.storageIndex]?.name || '';
  return { product, color, storage };
}

function addSelectedToCart(openCartAfter = false) {
  const sel = selectedVariants();
  if (!sel) return false;
  const added = addToCart(sel.product.id, {
    color: sel.color,
    storage: sel.storage,
    qty: modalState.qty,
  });
  if (!added) {
    toast(t('out_of_stock'), 'error');
    return false;
  }
  renderCartDrawer();
  toast(`${productName(sel.product)} ${t('added_to_cart')}`);
  if (openCartAfter) {
    // caller decides whether to open cart or checkout
  }
  return true;
}

/** Re-render the product modal if it is currently open (e.g. after language/currency switch). */
export function refreshProductModal() {
  const overlay = document.getElementById('productModal');
  if (!overlay?.classList.contains('is-open') || !modalState.productId) return;
  renderProductModal();
}

export function initProductModal() {
  const root = document.getElementById('productModal');
  if (!root) return;

  root.addEventListener('click', (e) => {
    const el = e.target.closest('[data-pm]');
    if (!el) return;
    const action = el.dataset.pm;
    const product = getProduct(modalState.productId);
    if (!product) return;

    if (action === 'color') {
      modalState.colorIndex = Number(el.dataset.index) || 0;
      renderProductModal();
    } else if (action === 'storage') {
      modalState.storageIndex = Number(el.dataset.index) || 0;
      renderProductModal();
    } else if (action === 'thumb') {
      modalState.imageIndex = Number(el.dataset.index) || 0;
      renderProductModal();
    } else if (action === 'qty') {
      modalState.qty = Math.min(99, Math.max(1, modalState.qty + (Number(el.dataset.delta) || 0)));
      renderProductModal();
    } else if (action === 'wish') {
      const added = toggleWishlist(product.id);
      toast(t(added ? 'added_to_wishlist' : 'removed_from_wishlist'), added ? 'success' : 'info');
      renderProductModal();
      renderCatalog();
      renderHotDeals();
      // wishlist drawer updates via main-level refresh callback
      document.dispatchEvent(new CustomEvent('e360:wishlist-changed'));
    } else if (action === 'add') {
      addSelectedToCart();
    } else if (action === 'buy') {
      if (addSelectedToCart()) {
        closeOverlay('productModal');
        openCheckout();
      }
    }
  });
}
