import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PageIntro } from '../../components/layout/PageIntro'
import { Section } from '../../components/ui/Section'
import { SectionHeading } from '../../components/ui/SectionHeading'
import { company } from '../../config/company'
import { sitePath } from '../../config/base'
import { ProtectedEmail } from '../../components/ui/ProtectedEmail'
import { TextLink } from '../../components/ui/TextLink'
import { useCurrentPage } from '../../routes/current'
import { localePath } from '../../routes/paths'
import './legal.css'

export function Legal() {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  useEffect(() => {
    const request = new AbortController()
    void fetch(sitePath('/assets/legal-contact.txt'), { signal: request.signal })
      .then((response) => response.ok && response.headers.get('Content-Type')?.startsWith('text/plain') ? response.text() : '')
      .then((text) => { if (!request.signal.aborted) setEmail(text.trim()) })
      .catch(() => undefined)
    return () => request.abort()
  }, [])
  return (
    <div className="legal-page">
      <PageIntro />
      <Section aria-labelledby="legal-contact">
        <SectionHeading id="legal-contact">{t('company.headquarters')}</SectionHeading>
        <address className="not-italic">
          <p>CAM AUTO</p>
          <p>{company.headquarters.address}</p>
          <p><a className="text-link" href={`tel:${company.phone.international}`}>{company.phone.label}</a></p>
          <p>{email || <ProtectedEmail background="light" iconSize={16} />}</p>
        </address>
      </Section>
    </div>
  )
}

export function Privacy() {
  const { t } = useTranslation()
  const { language } = useCurrentPage()
  return <div className="legal-page">
    <PageIntro />
    <Section aria-labelledby="privacy-requests">
      <SectionHeading id="privacy-requests">{t('legalPrivacy.requests')}</SectionHeading>
      <p>{t('legalPrivacy.description')}</p>
      <p>{t('legalPrivacy.details')}</p>
      <TextLink to={localePath('contact', language)}>{t('contactAction')}</TextLink>
    </Section>
  </div>
}
