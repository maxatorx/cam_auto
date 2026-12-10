import { useTranslation } from 'react-i18next'
import { company } from '../../config/company'
import './social-links.css'

export function SocialLinks() {
  const { t } = useTranslation()
  return (
    <ul className="social-links" aria-label={t('social')} role="list">
      <li><a className="social-links__icon" href={company.instagram.url} target="_blank" rel="noopener noreferrer"
        aria-label={`Instagram ${company.instagram.label} · ${t('footerContent.socialNewTab')}`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.8" r="1" fill="currentColor" stroke="none" />
        </svg>
      </a></li>
      <li><span className="social-links__icon" role="img" aria-label={t('footerContent.facebookUnavailable')}
        title={t('footerContent.facebookUnavailable')}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M14 22v-9h3l.5-3.5H14V7.25c0-1 .3-1.75 1.8-1.75h1.9V2.35A24 24 0 0 0 15 2c-2.8 0-4.7 1.7-4.7 4.85V9.5H7.2V13h3.1v9z" />
        </svg>
      </span></li>
    </ul>
  )
}
