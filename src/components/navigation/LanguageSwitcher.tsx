import { Link, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { rememberLanguage } from '../../locales/preference'
import { sitePath } from '../../config/base'
import { languageConfig, localePath, languages } from '../../routes/paths'
import { useCurrentPage } from '../../routes/current'

export function LanguageSwitcher({ mobile = false, onSelect }: { mobile?: boolean; onSelect?: () => void } = {}) {
  const { t } = useTranslation()
  const { page, language, slug } = useCurrentPage()
  const { search, hash, state } = useLocation()

  return (
    <nav className={`language language--${mobile ? 'mobile' : 'desktop'}`} aria-label={t('language')}>
      {languages.map((option) => {
        const { flag, tag, short, label } = languageConfig[option]
        const params = new URLSearchParams(search)
        const explicit = params.has('lang') && option !== language
        if (explicit) params.set('lang', tag)
        const nextSearch = explicit ? '?' + params.toString() : search
        return (
          <Link key={option} to={localePath(page, option, slug) + nextSearch + hash}
            state={page === 'saleVehicle' || page === 'rentalVehicle' ? state : undefined}
            aria-label={`${short} · ${label}`} lang={tag} hrefLang={tag}
            aria-current={language === option ? 'true' : undefined} onClick={() => {
              rememberLanguage(option)
              onSelect?.()
            }}>
            <img src={sitePath(flag)} alt="" width="20" height="13" loading="lazy" decoding="async" />
            <span className="language__label">{mobile ? label : short}</span>
          </Link>
        )
      })}
    </nav>
  )
}
