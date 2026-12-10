import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import { copy } from './copy'
import { languageConfig, languages } from '../routes/paths'
import { basePath } from '../config/base'

export const i18n = i18next.createInstance()

export function initializeLanguage() {
  const pathname = window.location.pathname.slice(basePath.length)
  const language = languages.find((option) => {
    const { prefix } = languageConfig[option]
    return prefix && (pathname === prefix || pathname.startsWith(prefix + '/'))
  }) ?? 'fr'

  return i18n.use(initReactI18next).init({
    resources: Object.fromEntries(languages.map((option) => [languageConfig[option].tag, { translation: copy[option] }])),
    lng: languageConfig[language].tag,
    fallbackLng: languageConfig.fr.tag,
    load: 'currentOnly',
    interpolation: { escapeValue: false },
  })
}
