import { ArrowDown, ArrowUpRight, Building2, MapPin, Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { Breadcrumb } from '../../components/navigation/Breadcrumb'
import { Container } from '../../components/ui/Container'
import { ProtectedEmail } from '../../components/ui/ProtectedEmail'
import { SocialLinks } from '../../components/ui/SocialLinks'
import { company } from '../../config/company'
import { ContactForm } from './ContactForm'
import { services } from './contactRequest'

export default function Contact() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const initialService = services.find((service) => service === params.get('service'))

  return (
    <div className="contact-page">
      <header className="contact-hero">
        <Container>
          <Breadcrumb />
          <div className="contact-hero__copy">
            <p>{t('contactPage.eyebrow')}</p>
            <h1>{t('contactPage.title')}</h1>
            <p>{t('contactPage.description')}</p>
          </div>
          <a className="contact-hero__jump" href="#contact-form-heading">{t('contactForm.title')}<ArrowDown size={18} aria-hidden="true" /></a>
        </Container>
      </header>
      <Container className="contact-layout">
        <ContactForm key={initialService} initialService={initialService} standalone />
        <aside className="contact-details" aria-labelledby="contact-direct">
          <h2 className="type-h3" id="contact-direct">{t('contactForm.direct')}</h2>
          <div className="contact-details__links">
            <a href={`tel:${company.phone.international}`}><Phone size={19} aria-hidden="true" />{company.phone.label}</a>
            <ProtectedEmail />
          </div>
          <div className="contact-details__group">
            <h3 className="type-h5"><MapPin size={18} aria-hidden="true" />{t('company.visitTitle')}</h3>
            <address>{company.appointments.address}</address>
            <p>{t('company.appointmentOnly')}</p>
            <a className="contact-directions" href={company.appointments.map}>{t('contactPage.directions')}<ArrowUpRight size={16} aria-hidden="true" /></a>
          </div>
          <div className="contact-details__group">
            <h3 className="type-h5"><Building2 size={18} aria-hidden="true" />{t('company.headquarters')}</h3>
            <address>{company.headquarters.address}</address>
          </div>
          <div className="contact-details__group">
            <h3 className="type-h5">{t('social')}</h3>
            <SocialLinks />
          </div>
        </aside>
      </Container>
    </div>
  )
}
