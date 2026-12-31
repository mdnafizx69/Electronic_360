// Checkout flow: delivery form, validation, order persistence, confirmation
// screen and a one-click formatted WhatsApp invoice (always in BDT).

import { icon } from '../lib/icons.js';
import { t } from '../lib/i18n.js';
import {
  DELIVERY_FEES,
  PHONE_DISPLAY,
  addOrder,
  cartItemsDetailed,
  cartSubtotal,
  clearCart,
  generateOrderId,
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
  scrollToId,
  toast,
  waLink,
} from '../lib/utils.js';
import { renderCartDrawer } from './cart.js';

const PHONE_RE = /^(?:\+?88)?01[3-9]\d{8}$/;

let lastOrder = null;
let viewMode = 'form'; // 'form' | 'success'
let draft = {
  name: '',
  phone: '',
  address: '',
  area: 'inside',
  payment: 'cod',
};

// ---------------------------------------------------------------------------
// WhatsApp invoice
// ---------------------------------------------------------------------------

export function buildInvoiceMessage(order) {
  const lang = state.lang;
  const divider = '━━━━━━━━━━━━━━━━━━';
  const itemLines = order.items
    .map((item, i) => {
      const nm = lang === 'bn' ? item.nameBn || item.name : item.name;
      const variant = [item.color, item.storage].filter(Boolean).join(' / ');
      return `${i + 1}. ${nm}${variant ? ` (${variant})` : ''}\n   ${item.qty} × ${formatBDT(item.unitPrice)} = ${formatBDT(item.lineTotal)}`;
    })
    .join('\n');

  const areaLabel = t(order.area === 'outside' ? 'checkout_outside' : 'checkout_inside');
  const payKey = order.payment === 'bkash' ? 'checkout_bkash' : order.payment === 'nagad' ? 'checkout_nagad' : 'checkout_cod';
  const payLabel = t(payKey);

  const lines = [
    lang === 'bn' ? '🛒 *ELECTRONIC 360 — অর্ডার ইনভয়েস*' : '🛒 *ELECTRONIC 360 — ORDER INVOICE*',
    divider,
    `📦 *${t('checkout_order_id')}:* ${order.id}`,
    `📅 *${t('checkout_date')}:* ${formatDate(order.date, lang)}`,
    `👤 *${t('checkout_name')}:* ${order.customer.name}`,
    `📞 *${t('checkout_phone')}:* ${order.customer.phone}`,
    `📍 *${t('checkout_address')}:* ${order.customer.address}`,
    `🚚 *${t('checkout_area')}:* ${areaLabel}`,
    `💳 *${t('checkout_payment')}:* ${payLabel}`,
    divider,
    `*${t('checkout_items')}:*`,
    itemLines,
    divider,
    `${t('checkout_subtotal')}: ${formatBDT(order.subtotal)}`,
    `${t('checkout_delivery')}: ${formatBDT(order.deliveryFee)}`,
    `*${t('checkout_total')}: ${formatBDT(order.total)}*`,
    divider,
  ];

  if (order.payment === 'bkash' || order.payment === 'nagad') {
    lines.push(
      lang === 'bn'
        ? `📲 ${payLabel} ${PHONE_DISPLAY} নম্বরে ${formatBDT(order.total)} সেন্ড মানি করে রেফারেন্সে ${order.id} দিন।`
        : `📲 Send ${formatBDT(order.total)} to ${payLabel} ${PHONE_DISPLAY} with reference ${order.id}.`
    );
  }
  lines.push(`✅ ${t('checkout_status')}: ${t('status_pending')}`);
  lines.push(lang === 'bn' ? 'ধন্যবাদ Electronic 360 থেকে কেনার জন্য!' : 'Thank you for shopping with Electronic 360!');
  return lines.join('\n');
}

export function whatsappOrderLink(order) {
  return waLink(buildInvoiceMessage(order));
}

// ---------------------------------------------------------------------------
// Form helpers
// ---------------------------------------------------------------------------

function paymentNoteText(payment) {
  if (payment === 'bkash') return t('checkout_bkash_note');
  if (payment === 'nagad') return t('checkout_nagad_note');
  return t('checkout_cod_note');
}

function itemSummaryHTML(items) {
  return items
    .map(
      (item) => `
      <div class="flex items-center gap-3">
        <div class="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
          ${imgTag(item.product.image, productName(item.product), 'h-full w-full object-cover', productName(item.product))}
        </div>
        <div class="min-w-0 flex-1">
          <p class="truncate text-xs font-extrabold text-slate-900 dark:text-white">${escapeHtml(productName(item.product))}</p>
          <p class="mt-0.5 truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
            ${[item.color, item.storage].filter(Boolean).map(escapeHtml).join(' · ')}${[item.color, item.storage].filter(Boolean).length ? ' · ' : ''}× ${item.qty}
          </p>
        </div>
        <span class="shrink-0 text-xs font-extrabold text-slate-900 dark:text-white">${formatBDT(item.lineTotal)}</span>
      </div>`
    )
    .join('');
}

function totalsHTML(subtotal, deliveryFee, total, live = false) {
  return `
    <div class="space-y-2.5">
      <div class="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
        <span>${escapeHtml(t('checkout_subtotal'))}</span>
        <span class="text-slate-900 dark:text-white">${formatBDT(subtotal)}</span>
      </div>
      <div class="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
        <span>${escapeHtml(t('checkout_delivery'))}</span>
        <span class="text-slate-900 dark:text-white" ${live ? 'id="coDelivery"' : ''}>${formatBDT(deliveryFee)}</span>
      </div>
      <div class="flex items-center justify-between border-t border-dashed border-slate-200 pt-3 dark:border-slate-700">
        <span class="text-sm font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('checkout_total'))}</span>
        <span class="font-display text-xl font-extrabold text-blue-600 dark:text-cyan-400" ${live ? 'id="coTotal"' : ''}>${formatBDT(total)}</span>
      </div>
    </div>`;
}

// ---------------------------------------------------------------------------
// Form view
// ---------------------------------------------------------------------------

function renderForm() {
  const content = document.getElementById('checkoutContent');
  if (!content) return;

  const titleEl = document.getElementById('checkoutTitle');
  if (titleEl) titleEl.textContent = t('checkout_heading');

  const items = cartItemsDetailed();
  const subtotal = cartSubtotal();

  if (!items.length) {
    content.innerHTML = `
      <div class="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div class="flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-cyan-400">
          ${icon('cart', 'w-9 h-9')}
        </div>
        <h3 class="mt-5 font-display text-xl font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('checkout_empty'))}</h3>
        <p class="mt-1.5 max-w-xs text-sm text-slate-500 dark:text-slate-400">${escapeHtml(t('cart_empty_desc'))}</p>
        <button type="button" data-action="continue-shopping" class="btn-primary mt-6 spotlight" data-spotlight>
          ${icon('bag', 'w-4 h-4')} <span>${escapeHtml(t('cart_continue'))}</span>
        </button>
      </div>`;
    return;
  }

  const fee = DELIVERY_FEES[draft.area] ?? DELIVERY_FEES.inside;
  const total = subtotal + fee;

  content.innerHTML = `
    <form id="checkoutForm" novalidate class="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.15fr_0.85fr] lg:gap-8">
      <!-- Left: details -->
      <div class="space-y-6">
        <div>
          <div class="flex items-center gap-2.5">
            <span class="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:bg-cyan-400/10 dark:text-cyan-300">${icon('user', 'w-4 h-4')}</span>
            <h3 class="font-display text-sm font-extrabold uppercase tracking-wide text-slate-900 dark:text-white">${escapeHtml(t('checkout_customer'))}</h3>
          </div>

          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="coName" class="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                ${escapeHtml(t('checkout_name'))} <span class="text-rose-500">*</span>
              </label>
              <input id="coName" name="name" type="text" autocomplete="name" class="field-input" placeholder="${escapeHtml(t('checkout_name_ph'))}" value="${escapeHtml(draft.name)}" data-checkout-field="name" />
            </div>
            <div>
              <label for="coPhone" class="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                ${escapeHtml(t('checkout_phone'))} <span class="text-rose-500">*</span>
              </label>
              <input id="coPhone" name="phone" type="tel" inputmode="tel" autocomplete="tel" class="field-input" placeholder="${escapeHtml(t('checkout_phone_ph'))}" value="${escapeHtml(draft.phone)}" data-checkout-field="phone" />
            </div>
          </div>

          <div class="mt-4">
            <label for="coAddress" class="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
              ${escapeHtml(t('checkout_address'))} <span class="text-rose-500">*</span>
            </label>
            <textarea id="coAddress" name="address" rows="2" autocomplete="street-address" class="field-input resize-none" placeholder="${escapeHtml(t('checkout_address_ph'))}" data-checkout-field="address">${escapeHtml(draft.address)}</textarea>
          </div>
        </div>

        <!-- Delivery area -->
        <div>
          <p class="mb-2.5 text-xs font-bold text-slate-700 dark:text-slate-200">${escapeHtml(t('checkout_area'))} <span class="text-rose-500">*</span></p>
          <div class="grid gap-3 sm:grid-cols-2">
            <label class="choice-card ${draft.area === 'inside' ? 'is-selected' : ''}">
              <input type="radio" name="area" value="inside" class="sr-only" ${draft.area === 'inside' ? 'checked' : ''} />
              <span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:bg-cyan-400/10 dark:text-cyan-300">${icon('pin', 'w-4 h-4')}</span>
              <span class="min-w-0 flex-1">
                <span class="flex items-center justify-between gap-2">
                  <span class="text-sm font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('checkout_inside'))}</span>
                  <span class="shrink-0 text-sm font-extrabold text-blue-600 dark:text-cyan-400">${formatBDT(DELIVERY_FEES.inside)}</span>
                </span>
                <span class="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  ${icon('clock', 'w-3 h-3')} ${escapeHtml(t('checkout_inside_time'))}
                </span>
              </span>
            </label>
            <label class="choice-card ${draft.area === 'outside' ? 'is-selected' : ''}">
              <input type="radio" name="area" value="outside" class="sr-only" ${draft.area === 'outside' ? 'checked' : ''} />
              <span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300">${icon('truck', 'w-4 h-4')}</span>
              <span class="min-w-0 flex-1">
                <span class="flex items-center justify-between gap-2">
                  <span class="text-sm font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('checkout_outside'))}</span>
                  <span class="shrink-0 text-sm font-extrabold text-blue-600 dark:text-cyan-400">${formatBDT(DELIVERY_FEES.outside)}</span>
                </span>
                <span class="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  ${icon('clock', 'w-3 h-3')} ${escapeHtml(t('checkout_outside_time'))}
                </span>
              </span>
            </label>
          </div>
        </div>

        <!-- Payment -->
        <div>
          <p class="mb-2.5 text-xs font-bold text-slate-700 dark:text-slate-200">${escapeHtml(t('checkout_payment'))} <span class="text-rose-500">*</span></p>
          <div class="grid gap-3 sm:grid-cols-3">
            ${[
              { id: 'cod', label: t('checkout_cod'), desc: t('checkout_cod_desc'), chip: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300', iconName: 'cash' },
              { id: 'bkash', label: t('checkout_bkash'), desc: t('checkout_bkash_desc'), chip: 'bg-pink-500/15 text-pink-700 dark:text-pink-300', iconName: 'phoneIcon' },
              { id: 'nagad', label: t('checkout_nagad'), desc: t('checkout_nagad_desc'), chip: 'bg-orange-500/15 text-orange-700 dark:text-orange-300', iconName: 'send' },
            ]
              .map(
                (p) => `
              <label class="choice-card ${draft.payment === p.id ? 'is-selected' : ''}">
                <input type="radio" name="payment" value="${p.id}" class="sr-only" ${draft.payment === p.id ? 'checked' : ''} />
                <span class="flex min-w-0 flex-1 flex-col gap-2">
                  <span class="flex items-center gap-2.5">
                    <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${p.chip}">${icon(p.iconName, 'w-4 h-4')}</span>
                    <span class="text-sm font-extrabold text-slate-900 dark:text-white">${escapeHtml(p.label)}</span>
                  </span>
                  <span class="text-[11px] font-medium leading-relaxed text-slate-500 dark:text-slate-400">${escapeHtml(p.desc)}</span>
                </span>
              </label>`
              )
              .join('')}
          </div>

          <div class="mt-3 flex items-start gap-2.5 rounded-2xl border border-amber-200/70 bg-amber-50/80 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200">
            <span class="mt-0.5 shrink-0">${icon('sparkles', 'w-4 h-4')}</span>
            <p id="coPaymentNote" class="font-medium">${escapeHtml(paymentNoteText(draft.payment))}</p>
          </div>
        </div>

        <!-- Error box -->
        <div id="checkoutError" class="hidden rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300" role="alert">
          <div class="flex items-start gap-2.5">
            <span class="mt-0.5 shrink-0">${icon('x', 'w-4 h-4')}</span>
            <ul id="checkoutErrorList" class="list-inside list-disc space-y-1"></ul>
          </div>
        </div>
      </div>

      <!-- Right: summary -->
      <aside class="h-fit rounded-3xl border border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-800/40 lg:sticky lg:top-0">
        <div class="flex items-center justify-between">
          <h3 class="font-display text-base font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('checkout_summary'))}</h3>
          <span class="rounded-full bg-blue-600/10 px-2.5 py-1 text-[10px] font-bold text-blue-700 dark:bg-cyan-400/10 dark:text-cyan-300">${cartItemsDetailed().reduce((n, i) => n + i.qty, 0)} ${escapeHtml(t('checkout_items'))}</span>
        </div>

        <div class="mt-4 max-h-60 space-y-3 overflow-y-auto pr-1">
          ${itemSummaryHTML(items)}
        </div>

        <div class="mt-4 border-t border-slate-200 pt-4 dark:border-slate-700">
          ${totalsHTML(subtotal, fee, total, true)}
        </div>

        <button type="submit" class="btn-primary spotlight mt-5 w-full !py-3.5 text-sm" data-spotlight>
          ${icon('lock', 'w-4 h-4')} <span>${escapeHtml(t('checkout_place'))}</span>
        </button>

        <div class="mt-3 flex items-center justify-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          ${icon('shield', 'w-3.5 h-3.5 text-emerald-500')} ${escapeHtml(t('checkout_secure'))}
        </div>
        <p class="mt-2 text-center text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">${escapeHtml(t('checkout_bdt_note'))}</p>
      </aside>
    </form>`;

  // reflect initial selections after re-render (choice cards already have class)
}

// ---------------------------------------------------------------------------
// Success view
// ---------------------------------------------------------------------------

function renderSuccess(order) {
  const content = document.getElementById('checkoutContent');
  if (!content || !order) return;

  const titleEl = document.getElementById('checkoutTitle');
  if (titleEl) titleEl.textContent = t('checkout_success_title');

  const areaLabel = order.area === 'outside' ? t('checkout_outside') : t('checkout_inside');
  const payLabel = order.payment === 'bkash' ? t('checkout_bkash') : order.payment === 'nagad' ? t('checkout_nagad') : t('checkout_cod');
  const waHref = whatsappOrderLink(order);

  content.innerHTML = `
    <div class="max-h-[80vh] overflow-y-auto p-5 sm:p-8">
      <div class="mx-auto max-w-xl">
        <!-- Success header -->
        <div class="text-center">
          <div class="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-xl shadow-emerald-500/25">
            ${icon('check', 'w-10 h-10')}
          </div>
          <h2 class="mt-5 font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">${escapeHtml(t('checkout_success_title'))}</h2>
          <p class="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">${escapeHtml(t('checkout_success_sub'))}</p>
        </div>

        <!-- Order meta -->
        <div class="mt-6 grid gap-3 sm:grid-cols-3">
          <div class="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-center dark:border-slate-800 dark:bg-slate-800/50">
            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">${escapeHtml(t('checkout_order_id'))}</p>
            <p class="mt-1 break-all font-mono text-xs font-extrabold text-blue-600 dark:text-cyan-400">${escapeHtml(order.id)}</p>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-center dark:border-slate-800 dark:bg-slate-800/50">
            <p class="text-[10px] font-bold uppercase tracking-wider text-slate-400">${escapeHtml(t('checkout_date'))}</p>
            <p class="mt-1 text-xs font-extrabold text-slate-900 dark:text-white">${escapeHtml(formatDate(order.date, state.lang))}</p>
          </div>
          <div class="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-center dark:border-amber-900/50 dark:bg-amber-950/30">
            <p class="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">${escapeHtml(t('checkout_status'))}</p>
            <p class="mt-1 text-xs font-extrabold text-amber-800 dark:text-amber-200">${escapeHtml(t('status_pending'))}</p>
          </div>
        </div>

        <!-- Items -->
        <div class="mt-5 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 class="font-display text-sm font-extrabold text-slate-900 dark:text-white">${escapeHtml(t('checkout_items'))}</h3>
          <div class="mt-4 space-y-3.5">
            ${order.items
              .map(
                (item) => `
              <div class="flex items-center gap-3">
                <div class="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
                  ${imgTag(item.image, state.lang === 'bn' ? item.nameBn : item.name, 'h-full w-full object-cover', item.name)}
                </div>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-xs font-extrabold text-slate-900 dark:text-white">${escapeHtml(state.lang === 'bn' ? item.nameBn || item.name : item.name)}</p>
                  <p class="mt-0.5 truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    ${[item.color, item.storage].filter(Boolean).map(escapeHtml).join(' · ')}${[item.color, item.storage].filter(Boolean).length ? ' · ' : ''}× ${item.qty}
                  </p>
                </div>
                <span class="shrink-0 text-xs font-extrabold text-slate-900 dark:text-white">${formatBDT(item.lineTotal)}</span>
              </div>`
              )
              .join('')}
          </div>

          <div class="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
            ${totalsHTML(order.subtotal, order.deliveryFee, order.total)}
          </div>
        </div>

        <!-- Delivery + payment -->
        <div class="mt-5 grid gap-3 sm:grid-cols-2">
          <div class="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p class="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">${icon('pin', 'w-3.5 h-3.5')} ${escapeHtml(t('checkout_deliver_to'))}</p>
            <p class="mt-1.5 text-sm font-extrabold text-slate-900 dark:text-white">${escapeHtml(order.customer.name)}</p>
            <p class="mt-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">${escapeHtml(order.customer.phone)}</p>
            <p class="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">${escapeHtml(order.customer.address)}</p>
            <span class="mt-2 inline-flex items-center gap-1 rounded-full bg-blue-600/10 px-2.5 py-1 text-[10px] font-bold text-blue-700 dark:bg-cyan-400/10 dark:text-cyan-300">${escapeHtml(areaLabel)}</span>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p class="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">${icon('lock', 'w-3.5 h-3.5')} ${escapeHtml(t('checkout_payment'))}</p>
            <p class="mt-1.5 text-sm font-extrabold text-slate-900 dark:text-white">${escapeHtml(payLabel)}</p>
            <p class="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">${escapeHtml(paymentNoteText(order.payment))}</p>
          </div>
        </div>

        <!-- Actions -->
        <div class="mt-6 space-y-3">
          <a href="${escapeHtml(waHref)}" target="_blank" rel="noopener" class="btn-whatsapp spotlight w-full !py-3.5 text-sm" data-spotlight>
            ${icon('whatsapp', 'w-5 h-5')} <span>${escapeHtml(t('checkout_send_wa'))}</span>
          </a>
          <div class="grid gap-3 sm:grid-cols-2">
            <button type="button" data-action="view-orders" class="btn-secondary spotlight w-full" data-spotlight>
              ${icon('package', 'w-4 h-4')} <span>${escapeHtml(t('checkout_view_orders'))}</span>
            </button>
            <button type="button" data-action="continue-shopping" class="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
              ${escapeHtml(t('checkout_continue'))}
            </button>
          </div>
          <p class="text-center text-[11px] text-slate-400 dark:text-slate-500">${icon('shield', 'mr-1 inline w-3.5 h-3.5 text-emerald-500')} ${escapeHtml(t('checkout_saved_note'))}</p>
        </div>
      </div>
    </div>`;
  content.scrollTop = 0;
}

// ---------------------------------------------------------------------------
// Live summary updates
// ---------------------------------------------------------------------------

function syncChoiceCards(form) {
  form.querySelectorAll('.choice-card').forEach((card) => {
    const input = card.querySelector('input[type="radio"]');
    if (input) card.classList.toggle('is-selected', input.checked);
  });
}

function updateSummary() {
  const form = document.getElementById('checkoutForm');
  if (!form) return;

  const areaInput = form.querySelector('input[name="area"]:checked');
  const payInput = form.querySelector('input[name="payment"]:checked');
  draft.area = areaInput?.value === 'outside' ? 'outside' : 'inside';
  draft.payment = ['cod', 'bkash', 'nagad'].includes(payInput?.value) ? payInput.value : 'cod';

  const fee = DELIVERY_FEES[draft.area];
  const total = cartSubtotal() + fee;

  const deliveryEl = document.getElementById('coDelivery');
  const totalEl = document.getElementById('coTotal');
  const noteEl = document.getElementById('coPaymentNote');
  if (deliveryEl) deliveryEl.textContent = formatBDT(fee);
  if (totalEl) totalEl.textContent = formatBDT(total);
  if (noteEl) noteEl.textContent = paymentNoteText(draft.payment);

  syncChoiceCards(form);
}

function collectDraft() {
  const form = document.getElementById('checkoutForm');
  if (!form) return;
  const name = form.querySelector('[name="name"]');
  const phone = form.querySelector('[name="phone"]');
  const address = form.querySelector('[name="address"]');
  if (name) draft.name = name.value;
  if (phone) draft.phone = phone.value;
  if (address) draft.address = address.value;
}

// ---------------------------------------------------------------------------
// Validation + submit
// ---------------------------------------------------------------------------

function validate() {
  const errors = [];
  const name = draft.name.trim();
  const phoneRaw = draft.phone.trim();
  const phone = phoneRaw.replace(/[\s\-()]/g, '');
  const address = draft.address.trim();

  const mark = (field, invalid) => {
    const el = document.querySelector(`[data-checkout-field="${field}"]`);
    if (el) el.classList.toggle('is-invalid', invalid);
  };

  if (name.length < 2) {
    errors.push({ field: 'name', msg: t('checkout_err_name') });
  }
  if (!PHONE_RE.test(phone)) {
    errors.push({ field: 'phone', msg: t('checkout_err_phone') });
  }
  if (address.length < 6) {
    errors.push({ field: 'address', msg: t('checkout_err_address') });
  }

  ['name', 'phone', 'address'].forEach((f) => mark(f, errors.some((e) => e.field === f)));

  const box = document.getElementById('checkoutError');
  const list = document.getElementById('checkoutErrorList');
  if (box && list) {
    if (errors.length) {
      list.innerHTML = errors.map((e) => `<li>${escapeHtml(e.msg)}</li>`).join('');
      box.classList.remove('hidden');
    } else {
      box.classList.add('hidden');
      list.innerHTML = '';
    }
  }

  return { ok: errors.length === 0, errors, name, phone: phoneRaw, address };
}

function placeOrder() {
  const result = validate();
  if (!result.ok) {
    const first = result.errors[0]?.field;
    const el = first && document.querySelector(`[data-checkout-field="${first}"]`);
    el?.focus();
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return;
  }

  const items = cartItemsDetailed();
  if (!items.length) return;

  const subtotal = cartSubtotal();
  const deliveryFee = DELIVERY_FEES[draft.area] ?? DELIVERY_FEES.inside;
  const total = subtotal + deliveryFee;

  const order = {
    id: generateOrderId(),
    date: new Date().toISOString(),
    customer: { name: result.name, phone: result.phone, address: result.address },
    area: draft.area,
    payment: draft.payment,
    items: items.map((i) => ({
      id: i.id,
      name: i.product.name,
      nameBn: i.product.nameBn || i.product.name,
      color: i.color,
      storage: i.storage,
      qty: i.qty,
      unitPrice: i.unitPrice,
      lineTotal: i.lineTotal,
      image: i.product.image,
    })),
    subtotal,
    deliveryFee,
    total,
    status: 'pending',
  };

  addOrder(order);
  saveProfile({ name: result.name, phone: result.phone });
  clearCart();
  renderCartDrawer();
  document.dispatchEvent(new CustomEvent('e360:orders-changed'));
  document.dispatchEvent(new CustomEvent('e360:profile-changed'));

  lastOrder = order;
  viewMode = 'success';
  renderSuccess(order);
  toast(t('toast_order_placed'));
}

// ---------------------------------------------------------------------------
// Public API + events
// ---------------------------------------------------------------------------

export function openCheckout() {
  draft = {
    name: state.profile?.name || '',
    phone: state.profile?.phone || '',
    address: '',
    area: draft.area === 'outside' ? 'outside' : 'inside',
    payment: draft.payment || 'cod',
  };
  lastOrder = null;
  viewMode = 'form';
  renderForm();
  openOverlay('checkoutModal');
}

/** Re-render an open checkout (e.g. after a language/currency switch). */
export function refreshCheckout() {
  const overlay = document.getElementById('checkoutModal');
  if (!overlay?.classList.contains('is-open')) return;
  if (viewMode === 'success' && lastOrder) {
    renderSuccess(lastOrder);
  } else {
    collectDraft();
    renderForm();
  }
}

export function initCheckout() {
  const root = document.getElementById('checkoutModal');
  if (!root) return;

  root.addEventListener('input', (e) => {
    if (e.target.matches('[data-checkout-field]')) {
      collectDraft();
      const field = e.target.dataset.checkoutField;
      e.target.classList.remove('is-invalid');
      void field;
    }
  });

  root.addEventListener('change', (e) => {
    if (e.target.matches('input[name="area"], input[name="payment"]')) {
      updateSummary();
    }
  });

  root.addEventListener('submit', (e) => {
    if (e.target.id !== 'checkoutForm') return;
    e.preventDefault();
    collectDraft();
    placeOrder();
  });

  root.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'continue-shopping') {
      closeOverlay('checkoutModal');
      scrollToId('products');
    } else if (action === 'view-orders') {
      closeOverlay('checkoutModal');
      document.dispatchEvent(new CustomEvent('e360:open-account'));
    }
  });
}
