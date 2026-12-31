// Homepage sections: benefits, categories, hot deals, product catalog, testimonials.

import { benefits, testimonials } from '../data/content.js';
import {
  categories,
  getDiscountPercent,
  hotProducts,
  products,
} from '../data/products.js';
import { icon, categoryIcon } from '../lib/icons.js';
import { t } from '../lib/i18n.js';
import { isWishlisted, state } from '../lib/store.js';
import {
  badgeLabel,
  catLabel,
  escapeHtml,
  formatPrice,
  imgTag,
  productName,
  productTagline,
  stockClasses,
  stockLabel,
} from '../lib/utils.js';

// ---------------------------------------------------------------------------
// Product card
// ---------------------------------------------------------------------------

export function productCard(product, options = {}) {
  const { showCountdown = false } = options;
  const discount = getDiscountPercent(product);
  const inWishlist = isWishlisted(product.id);
  const name = productName(product);
  const canBuy = product.stock !== 'out';

  return `
    <article class="group card-base tilt spotlight relative flex flex-col overflow-hidden transition-shadow duration-300 hover:shadow-xl hover:shadow-blue-500/10" data-tilt="6" data-spotlight>
      <div class="relative aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-800">
        <button type="button" data-action="view-product" data-id="${product.id}" class="block h-full w-full" aria-label="${escapeHtml(name)}">
          ${imgTag(product.image, name, 'h-full w-full object-cover transition-transform duration-700 group-hover:scale-105', name)}
        </button>
        <div class="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          ${
            discount > 0
              ? `<span class="rounded-full bg-rose-500 px-2.5 py-1 text-[10px] font-extrabold text-white shadow-lg shadow-rose-500/30">-${discount}%</span>`
              : ''
          }
          ${
            product.badge
              ? `<span class="rounded-full bg-blue-600/95 px-2.5 py-1 text-[10px] font-extrabold text-white shadow-lg shadow-blue-600/20 backdrop-blur">${escapeHtml(badgeLabel(product.badge))}</span>`
              : ''
          }
        </div>
        <button type="button" data-action="toggle-wishlist" data-id="${product.id}" aria-label="${escapeHtml(t(inWishlist ? 'wishlist_remove' : 'wishlist_add'))}" title="${escapeHtml(t(inWishlist ? 'wishlist_remove' : 'wishlist_add'))}" class="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/70 dark:border-slate-700 bg-white/85 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 shadow-sm backdrop-blur transition-all hover:scale-110 hover:text-rose-500 ${inWishlist ? 'text-rose-500' : ''}">
          ${icon('heart', `w-4 h-4 ${inWishlist ? 'fill-current' : ''}`)}
        </button>
        ${
          product.stock === 'low'
            ? `<span class="absolute bottom-3 left-3 rounded-full bg-amber-500/95 px-2.5 py-1 text-[10px] font-extrabold text-white backdrop-blur">${escapeHtml(stockLabel('low'))}</span>`
            : ''
        }
      </div>

      <div class="flex flex-1 flex-col p-4">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[10px] font-bold uppercase tracking-[0.14em] text-blue-600 dark:text-cyan-400">${escapeHtml(catLabel(product.category))}</span>
          <span class="inline-flex items-center gap-1 text-[11px] font-bold text-amber-500">
            ${icon('star', 'w-3 h-3')} ${product.rating.toFixed(1)}
            <span class="font-medium text-slate-400">(${product.reviews})</span>
          </span>
        </div>

        <h3 class="mt-1.5 font-display text-[15px] font-extrabold leading-snug text-slate-900 dark:text-white">
          <button type="button" data-action="view-product" data-id="${product.id}" class="text-left transition-colors hover:text-blue-600 dark:hover:text-cyan-400">
            ${escapeHtml(name)}
          </button>
        </h3>
        <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">${escapeHtml(productTagline(product))}</p>

        <div class="mt-3 flex items-end justify-between gap-2">
          <div>
            ${product.oldPrice ? `<p class="text-[11px] font-medium text-slate-400 line-through">${formatPrice(product.oldPrice)}</p>` : ''}
            <p class="font-display text-lg font-extrabold leading-tight text-slate-900 dark:text-white">${formatPrice(product.price)}</p>
          </div>
          <span class="mb-0.5 inline-flex items-center rounded-full ${stockClasses(product.stock)} px-2.5 py-1 text-[10px] font-bold">
            ${escapeHtml(stockLabel(product.stock))}
          </span>
        </div>

        ${
          showCountdown
            ? `<div class="mt-3 flex items-center justify-between rounded-xl bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-[11px] font-bold text-rose-600 dark:text-rose-300">
                <span class="inline-flex items-center gap-1.5">${icon('clock', 'w-3.5 h-3.5')} ${escapeHtml(t('deal_ends_in'))}</span>
                <span data-countdown="short" class="tabular-nums">--</span>
              </div>`
            : ''
        }

        <div class="mt-4 grid flex-1 grid-cols-[1fr_auto] items-end gap-2">
          <button type="button" data-action="add-to-cart" data-id="${product.id}" ${canBuy ? '' : 'disabled'} class="btn-primary spotlight !px-3 !py-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-50" data-spotlight>
            ${icon('cart', 'w-4 h-4')} <span>${escapeHtml(t('add_to_cart'))}</span>
          </button>
          <button type="button" data-action="view-product" data-id="${product.id}" aria-label="${escapeHtml(t('quick_view'))}" title="${escapeHtml(t('quick_view'))}" class="flex h-[42px] w-11 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 transition-all hover:border-blue-500 hover:text-blue-600 dark:hover:text-cyan-400">
            ${icon('eye', 'w-4 h-4')}
          </button>
        </div>
      </div>
    </article>
  `;
}

// ---------------------------------------------------------------------------
// Benefits strip
// ---------------------------------------------------------------------------

export function renderBenefits() {
  const el = document.getElementById('benefitsGrid');
  if (!el) return;
  el.innerHTML = benefits
    .map(
      (b) => `
      <div class="card-base tilt spotlight relative rounded-2xl p-5 transition-shadow duration-300 hover:shadow-lg hover:shadow-blue-500/10" data-tilt="4" data-spotlight>
        <div class="flex items-start gap-4">
          <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${b.iconBg} text-white shadow-lg shadow-blue-500/20">
            ${icon(b.icon, 'w-5 h-5')}
          </div>
          <div>
            <h3 class="font-display text-sm font-extrabold text-slate-900 dark:text-white">${escapeHtml(t(b.titleKey))}</h3>
            <p class="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">${escapeHtml(t(b.descKey))}</p>
          </div>
        </div>
      </div>`
    )
    .join('');
}

// ---------------------------------------------------------------------------
// Category cards
// ---------------------------------------------------------------------------

export function renderCategories() {
  const el = document.getElementById('categoriesGrid');
  if (!el) return;
  el.innerHTML = categories
    .map((cat) => {
      const count = products.filter((p) => p.category === cat.id).length;
      const label = catLabel(cat.id);
      return `
        <button type="button" data-action="set-category" data-category="${cat.id}" class="group card-base tilt spotlight relative overflow-hidden rounded-3xl text-left transition-shadow duration-300 hover:shadow-xl hover:shadow-blue-500/10" data-tilt="6" data-spotlight>
          <div class="relative h-44 sm:h-48 overflow-hidden">
            ${imgTag(cat.image, label, 'h-full w-full object-cover transition-transform duration-700 group-hover:scale-110', label)}
            <div class="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/5"></div>
            <span class="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl border border-white/30 bg-white/15 text-white backdrop-blur-md">
              ${icon(categoryIcon(cat.id), 'w-4 h-4')}
            </span>
            <div class="absolute inset-x-0 bottom-0 p-4">
              <h3 class="font-display text-lg font-extrabold text-white">${escapeHtml(label)}</h3>
              <div class="mt-1 flex items-center justify-between text-[11px] font-semibold text-white/75">
                <span>${escapeHtml(t('category_products', { count }))}</span>
                <span class="inline-flex items-center gap-1 text-cyan-300 transition-transform group-hover:translate-x-1">
                  ${escapeHtml(t('category_explore'))} ${icon('arrowRight', 'w-3.5 h-3.5')}
                </span>
              </div>
            </div>
          </div>
        </button>`;
    })
    .join('');
}

// ---------------------------------------------------------------------------
// Hot deals
// ---------------------------------------------------------------------------

export function renderHotDeals() {
  const grid = document.getElementById('hotDealsGrid');
  if (!grid) return;
  grid.innerHTML = hotProducts.map((p) => productCard(p, { showCountdown: true })).join('');

  const units = ['days', 'hours', 'mins', 'secs'];
  const labelEl = document.getElementById('dealsCountdownLabel');
  if (labelEl) labelEl.textContent = t('deals_ends_in');
  const full = document.getElementById('dealsCountdown');
  if (full) {
    full.dataset.countdown = 'full';
    full.querySelectorAll('[data-cd]').forEach((node) => {
      const u = node.dataset.cd;
      const label = node.parentElement?.querySelector('[data-cd-label]');
      if (label) label.textContent = t(`unit_${u}`);
    });
  }
}

// ---------------------------------------------------------------------------
// Catalog
// ---------------------------------------------------------------------------

export function filteredProducts() {
  const q = state.search.trim().toLowerCase();
  const list = products.filter((p) => {
    const catOk = state.category === 'All' || p.category === state.category;
    if (!catOk) return false;
    if (!q) return true;
    return [p.name, p.nameBn, p.brand, p.category, p.tagline, p.taglineBn, p.desc, p.descBn]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });

  switch (state.sort) {
    case 'price-asc':
      list.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      list.sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      list.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
      break;
    case 'discount':
      list.sort((a, b) => getDiscountPercent(b) - getDiscountPercent(a));
      break;
    default:
      list.sort(
        (a, b) =>
          Number(Boolean(b.hot)) - Number(Boolean(a.hot)) ||
          Number(b.badge === 'best') - Number(a.badge === 'best')
      );
  }
  return list;
}

export function renderCatalog() {
  const grid = document.getElementById('catalogGrid');
  const tabs = document.getElementById('categoryTabs');
  const countEl = document.getElementById('catalogCount');
  const emptyEl = document.getElementById('catalogEmpty');
  if (!grid) return;

  const list = filteredProducts();

  if (tabs) {
    const allCats = ['All', ...categories.map((c) => c.id)];
    tabs.innerHTML = allCats
      .map((cat) => {
        const active = state.category === cat;
        const label = cat === 'All' ? t('cat_all') : catLabel(cat);
        return `<button type="button" data-action="set-category" data-category="${cat}" class="rounded-xl border px-3.5 py-2 text-xs font-bold transition-all sm:text-[13px] ${
          active
            ? 'border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-500/25'
            : 'border-slate-200 bg-white/80 text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:border-cyan-500/60'
        }">${escapeHtml(label)}</button>`;
      })
      .join('');
  }

  grid.innerHTML = list.map((p) => productCard(p)).join('');

  if (countEl) {
    countEl.textContent = t('catalog_count', { count: list.length, total: products.length });
  }
  if (emptyEl) {
    emptyEl.classList.toggle('hidden', list.length > 0);
    emptyEl.classList.toggle('flex', list.length === 0);
  }

  // keep the sort control in sync
  const sortSelect = document.getElementById('sortSelect');
  if (sortSelect && sortSelect.value !== state.sort) sortSelect.value = state.sort;
}

// ---------------------------------------------------------------------------
// Testimonials
// ---------------------------------------------------------------------------

export function renderTestimonials() {
  const el = document.getElementById('testimonialsGrid');
  if (!el) return;

  el.innerHTML = testimonials
    .map((item) => {
      const fullStars = Array.from({ length: 5 }, (_, i) =>
        icon('star', `w-4 h-4 ${i < item.rating ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600'}`)
      ).join('');
      return `
        <article class="card-base spotlight relative flex h-full flex-col rounded-3xl p-5 transition-shadow duration-300 hover:shadow-xl hover:shadow-blue-500/10" data-spotlight>
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-0.5">${fullStars}</div>
            <span class="text-5xl font-serif leading-none text-slate-200 dark:text-slate-700" aria-hidden="true">&ldquo;</span>
          </div>
          <p class="mt-3 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            ${escapeHtml(t(item.textKey))}
          </p>
          <div class="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${item.avatarBg} text-xs font-extrabold text-white shadow-md">
              ${item.initials}
            </div>
            <div class="min-w-0">
              <p class="truncate text-sm font-extrabold text-slate-900 dark:text-white">${escapeHtml(t(item.nameKey))}</p>
              <p class="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">${escapeHtml(t(item.roleKey))}</p>
            </div>
            <span class="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
              ${icon('check', 'w-3 h-3')} ${escapeHtml(t('testi_verified'))}
            </span>
          </div>
        </article>`;
    })
    .join('');
}
