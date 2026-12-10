import { languageConfig, languages, localePath, type Language } from '../routes/paths'
import { basePath, sitePath } from '../config/base'

const storageKey = 'cam-auto.language'

export function rememberLanguage(language: Language) {
  try {
    localStorage.setItem(storageKey, languageConfig[language].tag)
  } catch {
    // Les URLs localisées restent utilisables si le stockage est bloqué.
  }
}

export function restorePreferredLanding() {
  const { pathname, search, hash } = window.location
  if (pathname !== sitePath('/') && pathname !== basePath) return
  const explicit = new URLSearchParams(search).get('lang')
  const language = languages.find((option) => languageConfig[option].tag === explicit || option === explicit)
    ?? preferredLanguage()
  if (language === 'fr') return
  window.history.replaceState(window.history.state, '', sitePath(localePath('home', language)) + search + hash)
}

export function preferredLanguage(): Language {
  try {
    return localStorage.getItem(storageKey) === 'pt-PT' ? 'pt-PT' : 'fr'
  } catch {
    return 'fr'
  }
}
