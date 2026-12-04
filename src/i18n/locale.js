import de from './locales/de.json' with { type: 'json' };
import fr from './locales/fr.json' with { type: 'json' };
import ja from './locales/ja.json' with { type: 'json' };
import tr from './locales/tr.json' with { type: 'json' };

export const languages = Object.freeze({
  en: 'English',
  tr: 'Türkçe',
  de: 'Deutsch',
  ja: '日本語',
  fr: 'Français',
});

const dictionaries = { de, fr, ja, tr };
const preferenceKey = 'neo-glide-language';

export function resolveLanguage(preference, deviceLanguages = []) {
  if (Object.hasOwn(languages, preference)) return preference;
  for (const locale of deviceLanguages) {
    const language = locale.toLowerCase().split(/[-_]/)[0];
    if (Object.hasOwn(languages, language)) return language;
  }
  return 'en';
}

function savedPreference() {
  try { return globalThis.localStorage?.getItem(preferenceKey); }
  catch { return null; }
}

const deviceLanguages = () => globalThis.navigator?.languages?.length
  ? globalThis.navigator.languages : [globalThis.navigator?.language || 'en'];

let preference = savedPreference();
let language = resolveLanguage(preference, deviceLanguages());
const listeners = new Set();
export const languagePreference = () => preference;
export const getLanguage = () => language;
export function subscribeLanguage(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function applyLanguage() {
  language = resolveLanguage(preference, deviceLanguages());
  if (globalThis.document) globalThis.document.documentElement.lang = language;
  for (const listener of listeners) listener();
}

export function setLanguagePreference(language) {
  if (language && !Object.hasOwn(languages, language)) return;
  preference = language || null;
  try {
    if (preference) globalThis.localStorage?.setItem(preferenceKey, preference);
    else globalThis.localStorage?.removeItem(preferenceKey);
  } catch { /* The current session can still use the selected language. */ }
  applyLanguage();
}

export function initializeLanguage() {
  applyLanguage();
  globalThis.addEventListener?.('languagechange', applyLanguage);
}

export function translate(language, source, values = []) {
  if (typeof source !== 'string') return source;
  const dictionary = dictionaries[language];
  const message = dictionary && Object.hasOwn(dictionary, source) ? dictionary[source] : source;
  return message.replace(/\{(\d+)\}/g, (token, index) => values[index] ?? token);
}

const translators = Object.fromEntries(Object.keys(languages).map(language => [
  language, (source, values) => translate(language, source, values),
]));
const numberFormats = Object.fromEntries(Object.keys(languages).map(language => [
  language, new Intl.NumberFormat(language),
]));

export function translator(language = getLanguage()) {
  return translators[language];
}

export function formatGameNumber(value) {
  return numberFormats[getLanguage()].format(value);
}

export function localizedError(error, fallback) {
  const message = typeof error === 'string' ? error : error?.message;
  const language = getLanguage();
  if (message && (language === 'en' || Object.hasOwn(dictionaries[language], message))) {
    return translate(language, message);
  }
  return translate(language, fallback);
}
