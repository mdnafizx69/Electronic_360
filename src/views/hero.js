// Hero section: promotional carousel with glassmorphism + 3D tilt deal card.

import { heroSlides } from '../data/content.js';
import { getDiscountPercent, getProduct } from '../data/products.js';
import { icon } from '../lib/icons.js';
import { t } from '../lib/i18n.js';
import {
  catLabel,
  escapeHtml,
  formatPrice,
  imgTag,
  productName,
  stockClasses,
  stockLabel,
} from '../lib/utils.js';

let heroIndex = 0;
let autoTimer = null;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function stars(rating) {
  const full = Math.round(rating);
  return Array.from({ length: 5 }, (_, i) =>
    icon('star', `w-3.5 h-3.5 ${i < full ? 'text-amber-400' : 'text-slate-300 dark:text-slate-600'}`)
  ).join('');
}

export function renderHero() {
  const root = document.getElementById('heroRoot');
  if (!root) return;

  const slide = heroSlides[heroIndex] || heroSlides[0];
  const product = getProduct(slide.productId);
  if (!product) return;

  const discount = getDiscountPercent(product);
  const slideCount = heroSlides.length;

  root.innerHTML = `
    <div class="grid lg:grid-cols-12 gap-10 lg:gap-8 items-center">
      <!-- Copy -->
      <div class="lg:col-span-6 hero-slide-in">
        <div class="flex flex-wrap items-center gap-2">
          <span class="inline-flex items-center gap-2 rounded-full border border-blue-200/70 dark:border-blue-800/60 bg-blue-50/80 dark:bg-blue-950/40 px-3.5 py-1.5 text-xs font-bold text-blue-700 dark:text-cyan-300 backdrop-blur">
            <span class="relative flex h-2 w-2">
              <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75"></span>
              <span class="relative inline-flex h-2 w-2 rounded-full bg-cyan-500"></span>
            </span>
            ${escapeHtml(t(slide.badgeKey))}
          </span>
          <span class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/70 dark:border-emerald-800/60 bg-emerald-50/80 dark:bg-emerald-950/30 px-3 py-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 backdrop-blur">
            ${icon('shield', 'w-3.5 h-3.5')} ${escapeHtml(t('hero_official_store'))}
          </span>
        </div>

        <h1 class="mt-5 font-display text-4xl sm:text-5xl xl:text-[3.7rem] font-extrabold leading-[1.06] tracking-tight text-slate-900 dark:text-white">
          ${escapeHtml(t(slide.titleKey))}
          <span class="mt-2 block bg-gradient-to-r ${slide.accent} bg-clip-text text-transparent">
            ${escapeHtml(t(slide.highlightKey))}
          </span>
        </h1>

        <p class="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300">
          ${escapeHtml(t(slide.subKey))}
        </p>

        <div class="mt-7 flex flex-wrap items-center gap-3">
          <a href="#products" class="btn-primary spotlight" data-spotlight>
            ${icon('bag', 'w-4 h-4')} <span>${escapeHtml(t('hero_shop_now'))}</span>
          </a>
          <a href="#deals" class="btn-secondary spotlight" data-spotlight>
            ${icon('zap', 'w-4 h-4 text-amber-500')} <span>${escapeHtml(t('hero_explore_deals'))}</span>
          </a>
          <a href="tel:01522222000" class="inline-flex items-center gap-2 px-2 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-cyan-400 transition-colors">
            ${icon('phone', 'w-4 h-4')} ${escapeHtml(t('hero_call_now'))}
          </a>
        </div>

        <!-- Mini stats -->
        <div class="mt-8 grid max-w-lg grid-cols-3 gap-3">
          ${[
            ['hero_stat_customers_val', 'hero_stat_customers'],
            ['hero_stat_rating_val', 'hero_stat_rating'],
            ['hero_stat_delivery_val', 'hero_stat_delivery'],
          ]
            .map(
              ([valKey, labelKey]) => `
            <div class="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-900/50 px-3 py-3 backdrop-blur">
              <p class="font-display text-xl font-extrabold text-slate-900 dark:text-white">${escapeHtml(t(valKey))}</p>
              <p class="mt-0.5 text-[11px] font-semibold leading-tight text-slate-500 dark:text-slate-400">${escapeHtml(t(labelKey))}</p>
            </div>`
            )
            .join('')}
        </div>

        <!-- Payment chips + carousel controls -->
        <div class="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center rounded-lg bg-pink-50 dark:bg-pink-950/40 px-2.5 py-1 text-[11px] font-bold text-pink-700 dark:text-pink-300">${escapeHtml(t('hero_payment_bkash'))}</span>
            <span class="inline-flex items-center rounded-lg bg-orange-50 dark:bg-orange-950/40 px-2.5 py-1 text-[11px] font-bold text-orange-700 dark:text-orange-300">${escapeHtml(t('hero_payment_nagad'))}</span>
            <span class="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">${icon('cash', 'w-3.5 h-3.5')} ${escapeHtml(t('hero_payment_cod'))}</span>
          </div>

          <div class="flex items-center gap-2 ml-auto">
            <button type="button" data-hero-prev aria-label="${escapeHtml(t('hero_prev'))}" class="spotlight flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 transition-all hover:border-blue-500 hover:text-blue-600 dark:hover:text-cyan-400" data-spotlight>
              ${icon('arrowLeft', 'w-4 h-4')}
            </button>
            <div class="flex items-center gap-1.5">
              ${heroSlides
                .map(
                  (_, i) => `
                <button type="button" data-hero-dot="${i}" aria-label="${escapeHtml(t('hero_go_slide', { n: i + 1 }))}" class="h-2 rounded-full transition-all duration-300 ${
                  i === heroIndex ? 'w-7 bg-blue-600 dark:bg-cyan-400' : 'w-2 bg-slate-300 dark:bg-slate-600 hover:bg-slate-400'
                }"></button>`
                )
                .join('')}
            </div>
            <button type="button" data-hero-next aria-label="${escapeHtml(t('hero_next'))}" class="spotlight flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 transition-all hover:border-blue-500 hover:text-blue-600 dark:hover:text-cyan-400" data-spotlight>
              ${icon('arrowRight', 'w-4 h-4')}
            </button>
          </div>
        </div>
      </div>

      <!-- Visual stage -->
      <div class="lg:col-span-6 hero-slide-in">
        <div class="relative mx-auto w-full max-w-xl lg:max-w-none">
          <div class="pointer-events-none absolute -left-6 -top-8 h-40 w-40 rounded-full bg-cyan-400/30 blur-3xl" aria-hidden="true"></div>
          <div class="pointer-events-none absolute -bottom-10 -right-4 h-48 w-48 rounded-full bg-blue-500/30 blur-3xl" aria-hidden="true"></div>

          <div class="tilt spotlight relative rounded-[2rem] border border-white/60 dark:border-slate-700/60 bg-white/70 dark:bg-slate-900/70 p-4 sm:p-6 shadow-2xl shadow-blue-500/10 backdrop-blur-xl" data-tilt="5" data-spotlight>
            <div class="relative aspect-[4/3] sm:aspect-square overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-slate-100 via-blue-50 to-cyan-50 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800">
              ${imgTag(product.image, productName(product), 'h-full w-full object-cover transition-transform duration-700 hover:scale-105', productName(product))}
              ${
                discount > 0
                  ? `<span class="absolute left-4 top-4 inline-flex items-center rounded-full bg-rose-500 px-3 py-1 text-xs font-extrabold text-white shadow-lg shadow-rose-500/30">-${discount}%</span>`
                  : ''
              }
              <span class="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/85 dark:bg-slate-900/80 px-3 py-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100 backdrop-blur border border-white/60 dark:border-slate-700">
                ${icon('star', 'w-3.5 h-3.5 text-amber-400')} ${product.rating} <span class="font-medium text-slate-500 dark:text-slate-400">(${product.reviews})</span>
              </span>
            </div>

            <div class="mt-5 flex items-start justify-between gap-4">
              <div class="min-w-0">
                <p class="text-[11px] font-bold uppercase tracking-[0.14em] text-blue-600 dark:text-cyan-400">${escapeHtml(catLabel(product.category))} · ${escapeHtml(product.brand)}</p>
                <h3 class="mt-1 font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(productName(product))}</h3>
                <div class="mt-2 flex items-center gap-1.5">
                  <span class="flex items-center gap-0.5">${stars(product.rating)}</span>
                  <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">${product.rating} · ${product.reviews} ${escapeHtml(t('modal_reviews'))}</span>
                </div>
              </div>
              <div class="shrink-0 text-right">
                ${
                  product.oldPrice
                    ? `<p class="text-xs font-medium text-slate-400 line-through">${formatPrice(product.oldPrice)}</p>`
                    : ''
                }
                <p class="font-display text-2xl font-extrabold text-blue-600 dark:text-cyan-400">${formatPrice(product.price)}</p>
                <p class="mt-1 inline-flex rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  ${escapeHtml(t('hero_save', { amount: formatPrice(Math.max(0, product.oldPrice - product.price)) }))}
                </p>
              </div>
            </div>

            <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
              <span class="inline-flex items-center gap-1.5 rounded-full ${stockClasses(product.stock)} px-3 py-1.5 text-xs font-bold">
                ${icon('package', 'w-3.5 h-3.5')} ${escapeHtml(stockLabel(product.stock))}
              </span>
              <button type="button" data-action="view-product" data-id="${product.id}" class="btn-primary spotlight !px-5 !py-2.5 text-xs" data-spotlight>
                ${icon('eye', 'w-4 h-4')} <span>${escapeHtml(t('hero_view_deal'))}</span>
              </button>
            </div>
          </div>

          <!-- Floating glass chips -->
          <div class="pointer-events-none absolute -right-2 top-10 hidden sm:flex items-center gap-2 rounded-2xl border border-white/60 dark:border-slate-700/60 bg-white/85 dark:bg-slate-900/85 px-3.5 py-2.5 shadow-xl backdrop-blur-xl animate-float">
            <span class="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white">${icon('shield', 'w-4 h-4')}</span>
            <div>
              <p class="text-[11px] font-extrabold text-slate-900 dark:text-white leading-tight">${escapeHtml(t('benefit_warranty_title'))}</p>
              <p class="text-[10px] font-medium text-slate-500 dark:text-slate-400">100% Genuine</p>
            </div>
          </div>
          <div class="pointer-events-none absolute -left-2 bottom-16 hidden sm:flex items-center gap-2 rounded-2xl border border-white/60 dark:border-slate-700/60 bg-white/85 dark:bg-slate-900/85 px-3.5 py-2.5 shadow-xl backdrop-blur-xl animate-float-slow">
            <span class="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white">${icon('truck', 'w-4 h-4')}</span>
            <div>
              <p class="text-[11px] font-extrabold text-slate-900 dark:text-white leading-tight">${escapeHtml(t('benefit_delivery_title'))}</p>
              <p class="text-[10px] font-medium text-slate-500 dark:text-slate-400">${escapeHtml(t('hero_payment_cod'))}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  // keep track of total slides for accessibility on dots (slideCount used in label rendering)
  void slideCount;
}

function setSlide(index) {
  heroIndex = ((index % heroSlides.length) + heroSlides.length) % heroSlides.length;
  renderHero();
}

function startAuto() {
  if (autoTimer || prefersReducedMotion()) return;
  autoTimer = setInterval(() => setSlide(heroIndex + 1), 6500);
}

function stopAuto() {
  if (autoTimer) {
    clearInterval(autoTimer);
    autoTimer = null;
  }
}

export function setHeroSlide(index) {
  setSlide(index);
}

export function initHero() {
  const root = document.getElementById('heroRoot');
  if (!root) return;

  root.addEventListener('click', (e) => {
    const prev = e.target.closest('[data-hero-prev]');
    const next = e.target.closest('[data-hero-next]');
    const dot = e.target.closest('[data-hero-dot]');
    if (prev) setSlide(heroIndex - 1);
    else if (next) setSlide(heroIndex + 1);
    else if (dot) setSlide(Number(dot.dataset.heroDot));
  });

  root.addEventListener('mouseenter', stopAuto);
  root.addEventListener('mouseleave', startAuto);
  root.addEventListener('focusin', stopAuto);
  root.addEventListener('focusout', startAuto);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAuto();
    else startAuto();
  });

  startAuto();
}
