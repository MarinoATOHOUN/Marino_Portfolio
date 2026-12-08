import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

import en from './locales/en.json'
import fr from './locales/fr.json'
import es from './locales/es.json'

const STORAGE_KEY = 'portfolio_lng'
const SUPPORTED_LANGUAGES = ['fr', 'en', 'es']

/**
 * Réduit une locale navigateur (`en-US`, `es-419`, `fr-FR`) à l'une des trois
 * langues du site. Retourne `fr` pour toute langue non supportée.
 */
export function normalizeLanguage(lng) {
  const base = String(lng || '').toLowerCase().split('-')[0]
  return SUPPORTED_LANGUAGES.includes(base) ? base : 'fr'
}

function syncHtmlLang(lng) {
  if (typeof document === 'undefined') return
  const language = normalizeLanguage(lng)
  document.documentElement.lang = language
  document.title = i18n.t('meta.title')

  const metaContent = (selector, value) => {
    const element = document.querySelector(selector)
    if (element && value) element.setAttribute('content', value)
  }
  const description = i18n.t('meta.description')
  metaContent('meta[name="description"]', description)
  metaContent('meta[property="og:title"]', i18n.t('meta.title'))
  metaContent('meta[property="og:description"]', description)
  metaContent('meta[name="twitter:title"]', i18n.t('meta.title'))
  metaContent('meta[name="twitter:description"]', description)
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      fr: { translation: fr },
      en: { translation: en },
      es: { translation: es },
    },
    supportedLngs: SUPPORTED_LANGUAGES,
    nonExplicitSupportedLngs: true,
    load: 'languageOnly',
    fallbackLng: 'fr',
    detection: {
      // ?lang= permet de partager un lien déjà localisé (hreflang du site).
      order: ['querystring', 'localStorage', 'navigator', 'htmlTag'],
      lookupQuerystring: 'lang',
      lookupLocalStorage: STORAGE_KEY,
      caches: ['localStorage'],
      // `navigator.language` renvoie souvent `en-US` ou `es-419`.
      convertDetectedLanguage: normalizeLanguage,
    },
    interpolation: {
      escapeValue: false,
    },
  })

i18n.on('languageChanged', (lng) => {
  const language = normalizeLanguage(lng)
  localStorage.setItem(STORAGE_KEY, language)
  syncHtmlLang(language)
})

syncHtmlLang(i18n.language)

export default i18n
