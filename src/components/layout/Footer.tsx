import { Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { vehicleCategories } from '../../constants/vehicleCategories'
import { company } from '../../config/company'
import { legalPages, localePath, servicePages, type Language } from '../../routes/paths'
import { Container } from '../ui/Container'
import { TextLink } from '../ui/TextLink'
import { ProtectedEmail } from '../ui/ProtectedEmail'
import { BrandLink } from './BrandLink'
import { SocialLinks } from '../ui/SocialLinks'
import './footer.css'

export function Footer({ language }: { language: Language }) {
  const { t } = useTranslation()
  const catalogue = localePath('sales', language)

  return (
    <footer className="site-footer">
      <Container>
        <div className="footer-inner">
          <div className="footer-brand">
            <BrandLink language={language} loading="lazy" />
            <p className="footer-territory">{t('homepage.hero.territory')}</p>
            <p className="footer-description">{t('footerContent.description')}</p>
            <SocialLinks />
          </div>
          <nav aria-labelledby="footer-services">
            <h2 id="footer-services">{t('services')}</h2>
            <ul>
              {servicePages.map((page) => <li key={page}>
                <TextLink to={localePath(page, language)}>{t(`pages.${page}.0`)}</TextLink>
              </li>)}
            </ul>
          </nav>
          <nav aria-labelledby="footer-categories">
            <h2 id="footer-categories">{t('footerContent.vehicles')}</h2>
            <ul>
              {vehicleCategories.map((category) => <li key={category}>
                <TextLink to={`${catalogue}?categorie=${category}`}>
                  {t(category === 'cars' ? 'homepage.categories.carsTitle' : `categories.${category}`)}
                </TextLink>
              </li>)}
            </ul>
          </nav>
          <div className="footer-contact">
            <h2>{t('footerContact')}</h2>
            <address>
              <div className="footer-contact__links">
                <a className="text-link" href={`tel:${company.phone.international}`}>
                  <Phone size={16} aria-hidden="true" />{company.phone.label}
                </a>
                <ProtectedEmail iconSize={16} />
              </div>
              <dl className="footer-addresses">
                <div>
                  <dt>{t('company.visitTitle')}</dt>
                  <dd>{company.appointments.address}</dd>
                  <dd>{t('company.appointmentOnly')}</dd>
                </div>
                <div>
                  <dt>{t('company.headquarters')}</dt>
                  <dd>{company.headquarters.address}</dd>
                </div>
              </dl>
            </address>
            <TextLink to={localePath('contact', language)}>{t('contactAction')}</TextLink>
          </div>
        </div>
        <div className="footer-bottom">
          <small>{t('footerContent.copyright', { year: new Date().getFullYear() })}</small>
          <nav aria-label={t('footerContent.legal')}>
            <ul>
              {legalPages.map((page) => <li key={page}>
                <TextLink to={localePath(page, language)}>{t(`pages.${page}.0`)}</TextLink>
              </li>)}
            </ul>
          </nav>
        </div>
      </Container>
    </footer>
  )
}
