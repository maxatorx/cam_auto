import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'
import { localePath, servicePages, type Language } from '../../routes/paths'

const navigation = ['home', ...servicePages, 'contact'] as const

export function Navigation({ language, mobile = false, close }: {
  language: Language
  mobile?: boolean
  close?: () => void
}) {
  const { t } = useTranslation()

  return (
    <nav aria-label={t('nav')} className={mobile ? 'mobile-nav__links' : 'desktop-nav'}>
      <ul>
        {navigation.map((page) => (
          <li key={page}>
            <NavLink end to={localePath(page, language)} onClick={close}>
              {t(page === 'home' ? 'pages.home.2' : `pages.${page}.0`)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
