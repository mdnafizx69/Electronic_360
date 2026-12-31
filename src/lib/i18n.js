import { translations } from '../data/translations.js';
import { state } from './store.js';

/** Translate a key, optionally replacing {placeholders}. Falls back to English. */
export function t(key, vars) {
  const dict = translations[state.lang] || translations.en;
  let str = dict[key];
  if (str === undefined) str = translations.en[key];
  if (str === undefined) return key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}

/** Apply translations to static HTML elements marked with data-i18n* attributes. */
export function applyStaticI18n() {
  document.documentElement.lang = state.lang === 'bn' ? 'bn' : 'en';

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder));
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const value = t(el.dataset.i18nTitle);
    el.setAttribute('title', value);
    el.setAttribute('aria-label', value);
  });
}
