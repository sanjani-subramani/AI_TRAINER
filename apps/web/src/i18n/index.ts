import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en';
import ta from './locales/ta';
import hi from './locales/hi';

/**
 * UI strings for the training layer. Menu labels stay in English in every language because the
 * real CRM is in English and trainees must learn those exact names.
 * Tamil / Hindi strings are DRAFT translations - to be reviewed by a native speaker (see docs/ASSUMPTIONS.md).
 * Kannada can be added later as locales/kn.ts.
 */
i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ta: { translation: ta }, hi: { translation: hi } },
  lng: localStorage.getItem('kcpl-lang') ?? 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export function setLanguage(lang: string) {
  localStorage.setItem('kcpl-lang', lang);
  i18n.changeLanguage(lang);
}

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
];

export default i18n;
