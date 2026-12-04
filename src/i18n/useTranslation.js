import { useSyncExternalStore } from 'react';
import { getLanguage, languagePreference, subscribeLanguage, translator } from './locale.js';

export function useLanguage() {
  return useSyncExternalStore(subscribeLanguage, getLanguage);
}

export function useTranslation() {
  return translator(useLanguage());
}

export function useLanguagePreference() {
  return useSyncExternalStore(subscribeLanguage, languagePreference);
}
