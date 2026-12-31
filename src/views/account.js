// Account & Orders modal: profile, order history, resend invoice, reorder.

import { getProduct } from '../data/products.js';
import { icon } from '../lib/icons.js';
import { t } from '../lib/i18n.js';
import {
  addToCart,
  saveProfile,
  state,
} from '../lib/store.js';
import {
  closeOverlay,
  escapeHtml,
  formatBDT,
  formatDate,
  imgTag,
  openOverlay,
  productName,
  toast,
} from '../lib/utils.js';
import { renderCartDrawer } from './cart.js';
import { whatsappOrderLink } from './checkout.js';

let profileDraft = null;

function paymentLabel(payment) {
  if (payment === 'bkash') return t('checkout_bkash');
  if (payment === 'nagad') return t('checkout_nagad');
  return t('checkout_cod');
}

function areaLabel(area) {
  return area === 'outside' ? t('checkout_outside') : t('checkout_inside');
}

function orderItemsSummary(order) {
  return order.items
    .map((item) => {
      const nm = state.lang === 'bn' ? item.nameBn || item.name : item.name;
      const variant = [item.color, item.storage].filter(Boolean).join(' · ');
      return `
        <div class="flex items-center gap-3">
          <div class="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
            ${imgTag(item.image, nm, 'h-full w-full object-cover', nm)}
          </div>
          <div class="min-w-0 flex-1">
            <p class="truncate text-xs font-extrabold text-slate-900 dark:text-white">${escapeHtml(nm)}</p>
            <p class="mt-0.5 truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
              ${variant ? `${escapeHtml(variant)} · ` : ''}× ${item.qty}
            </p>
          </div>
          <span class="shrink-0 text-xs font-extrabold text-slate-900 dark:text-white">${formatBDT(item.lineTotal)}</span>
        </div>`;
    })
    .join('');
}

function orderCard(order) {
  const waHref = whatsappOrderLink(order);
  return `
    <article class="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono text-xs font-extrabold text-blue-600 dark:text-cyan-400">${escapeHtml(order.id)}</span>
            <span class="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
              ${icon('clock', 'w-3 h-3')} ${escapeHtml(t('status_pending'))}
            </span>
          </div>
          <p class="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">${escapeHtml(formatDate(order.date, state.lang))}</p>
        </div>
        <div class="text-right">
          <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">${escapeHtml(t('checkout_total'))}</p>
          <p class="font-display text-lg font-extrabold text-slate-900 dark:text-white">${formatBDT(order.total)}</p>
        </div>
      </div>

      <div class="mt-4 space-y-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
        ${orderItemsSummary(order)}
      </div>

      <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
        <span class="inline-flex items-center gap-1">${icon('pin', 'w-3.5 h-3.5')} ${escapeHtml(areaLabel(order.area))}</span>
        <span class="inline-flex items-center gap-1">${icon('cash', 'w-3.5 h-3.5')} ${escapeHtml(paymentLabel(order.payment))}</span>
        <span class="inline-flex items-center gap-1">${icon('truck', 'w-3.5 h-3.5')} ${formatBDT(order.deliveryFee)}</span>
      </div>
      <p class="mt-2 line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        ${escapeHtml(order.customer?.name || '')} · ${escapeHtml(order.customer?.phone || '')} · ${escapeHtml(order.customer?.address || '')}
      </p>

      <div class="mt-4 grid gap-2 sm:grid-cols-2">
        <a href="${escapeHtml(waHref)}" target="_blank" rel="noopener" class="btn-whatsapp spotlight !py-2.5 text-xs" data-spotlight>
          ${icon('whatsapp', 'w-4 h-4')} <span>${escapeHtml(t('account_resend_wa'))}</span>
        </a>
        <button type="button" data-acc="reorder" data-order-id="${escapeHtml(order.id)}" class="btn-secondary spotlight !py-2.5 text-xs" data-spotlight>
          ${icon('refresh', 'w-4 h-4')} <span>${escapeHtml(t('account_reorder'))}</span>
        </button>
      </div>
    </article>`;
}

function renderAccount() {
  const content = document.getElementById('accountContent');
  if (!content) return;

  const orders = state.orders || [];
  const profile = state.profile || { name: '', phone: '' };
  if (!profileDraft) profileDraft = { name: profile.name || '', phone: profile.phone || '' };

  const totalSpent = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const wishlistCount = state.wishlist.length;
  const firstName = (profile.name || '').trim().split(/\s+/)[0];

  content.innerHTML = `
    <div class="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white/90 px-5 py-4 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/90 sm:px-7">
      <div class="min-w-0">
        <h2 class="font-display text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
          ${escapeHtml(firstName ? t('account_welcome', { name: firstName }) : t('account_heading'))}
        </h2>
        <p class="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">${escapeHtml(t('account_sub'))}</p>
      </div>
      <button type="button" data-close aria-label="${escapeHtml(t('account_close'))}" class="shrink-0 rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800">
        ${icon('x', 'w-5 h-5')}
      </button>
    </div>

    <div class="space-y-6 p-5 sm:p-7">
      <!-- Stats -->
      <div class="grid grid-cols-3 gap-3">
        <div class="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
          <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">${escapeHtml(t('account_total_orders'))}</p>
          <p class="mt-1 font-display text-xl font-extrabold text-slate-900 dark:text-white">${orders.length}</p>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
          <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">${escapeHtml(t('account_total_spent'))}</p>
          <p class="mt-1 font-display text-xl font-extrabold text-blue-600 dark:text-cyan-400">${formatBDT(totalSpent)}</p>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
          <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">${escapeHtml(t('account_wishlist_items'))}</p>
          <p class="mt-1 font-display text-xl font-extrabold text-rose-500">${wishlistCount}</p>
        </div>
      </div>

      <!-- Profile -->
      <section class="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div class="flex items-center gap-2.5">
          <span class="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:bg-cyan-400/10 dark:text-cyan-300">${icon('user', 'w-4 h-4')}</span>
          <h3 class="font-display text-sm font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('account_profile'))}</h3>
        </div>
        <form id="accountProfileForm" novalidate class="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label for="accName" class="mb-1.5 block text-[11px] font-bold text-slate-600 dark:text-slate-300">${escapeHtml(t('account_name'))}</label>
            <input id="accName" name="name" type="text" autocomplete="name" class="field-input !py-2.5 text-xs" placeholder="${escapeHtml(t('checkout_name_ph'))}" value="${escapeHtml(profileDraft.name)}" />
          </div>
          <div>
            <label for="accPhone" class="mb-1.5 block text-[11px] font-bold text-slate-600 dark:text-slate-300">${escapeHtml(t('account_phone'))}</label>
            <input id="accPhone" name="phone" type="tel" inputmode="tel" autocomplete="tel" class="field-input !py-2.5 text-xs" placeholder="${escapeHtml(t('checkout_phone_ph'))}" value="${escapeHtml(profileDraft.phone)}" />
          </div>
          <button type="submit" class="btn-primary spotlight !px-4 !py-2.5 text-xs" data-spotlight>
            ${icon('check', 'w-4 h-4')} <span>${escapeHtml(t('account_save_profile'))}</span>
          </button>
        </form>
      </section>

      <!-- Orders -->
      <section>
        <div class="mb-3 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <span class="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300">${icon('package', 'w-4 h-4')}</span>
            <h3 class="font-display text-sm font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('account_orders'))}</h3>
          </div>
          ${orders.length ? `<span class="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">${orders.length}</span>` : ''}
        </div>

        ${
          orders.length
            ? `<div class="space-y-3.5">${orders.map(orderCard).join('')}</div>`
            : `<div class="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-10 text-center dark:border-slate-700 dark:bg-slate-800/30">
                <div class="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-500">
                  ${icon('package', 'w-8 h-8')}
                </div>
                <h4 class="mt-4 font-display text-base font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('account_no_orders_title'))}</h4>
                <p class="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">${escapeHtml(t('account_no_orders_desc'))}</p>
                <button type="button" data-acc="shop" class="btn-primary spotlight mt-5 !px-5 !py-2.5 text-xs" data-spotlight>
                  ${icon('bag', 'w-4 h-4')} <span>${escapeHtml(t('checkout_continue'))}</span>
                </button>
              </div>`
        }
      </section>
    </div>`;
  content.scrollTop = 0;
}

function reorder(orderId) {
  const order = state.orders.find((o) => o.id === orderId);
  if (!order) return;
  let addedCount = 0;
  order.items.forEach((item) => {
    const product = getProduct(item.id);
    if (!product || product.stock === 'out') return;
    const color = product.colors?.some((c) => c.name === item.color) ? item.color : product.colors?.[0]?.name || '';
    const storage = product.storages?.some((s) => s.name === item.storage)
      ? item.storage
      : product.storages?.[0]?.name || '';
    const added = addToCart(product.id, { color, storage, qty: Math.max(1, Number(item.qty) || 1) });
    if (added) addedCount += 1;
  });

  if (!addedCount) {
    toast(t('out_of_stock'), 'error');
    return;
  }
  renderCartDrawer();
  closeOverlay('accountModal');
  openOverlay('cartDrawer');
  toast(t('account_reordered'));
}

export function openAccount() {
  profileDraft = null;
  renderAccount();
  openOverlay('accountModal');
}

export function refreshAccount() {
  const overlay = document.getElementById('accountModal');
  if (!overlay?.classList.contains('is-open')) return;
  const nameEl = document.getElementById('accName');
  const phoneEl = document.getElementById('accPhone');
  if (nameEl || phoneEl) {
    profileDraft = { name: nameEl?.value || '', phone: phoneEl?.value || '' };
  }
  renderAccount();
}

export function initAccount() {
  const root = document.getElementById('accountModal');
  if (!root) return;

  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-acc]');
    if (!btn) return;
    const action = btn.dataset.acc;
    if (action === 'reorder') {
      reorder(btn.dataset.orderId);
    } else if (action === 'shop') {
      profileDraft = null;
      closeOverlay('accountModal');
      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  root.addEventListener('submit', (e) => {
    if (e.target.id !== 'accountProfileForm') return;
    e.preventDefault();
    const form = e.target;
    const name = form.querySelector('[name="name"]')?.value.trim() || '';
    const phone = form.querySelector('[name="phone"]')?.value.trim() || '';
    profileDraft = { name, phone };
    saveProfile({ name, phone });
    document.dispatchEvent(new CustomEvent('e360:profile-changed'));
    toast(t('account_profile_saved'));
    renderAccount();
  });

  document.addEventListener('e360:orders-changed', () => {
    const overlay = document.getElementById('accountModal');
    if (overlay?.classList.contains('is-open')) renderAccount();
  });
}
