import { Phone, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { company } from '../../config/company'
import { Button } from '../ui/Button'
import './unavailable-notice.css'

export function UnavailableNotice({ onDismiss, children }: { onDismiss: () => void; children?: ReactNode }) {
  const { t } = useTranslation()
  return <div className="contact-feedback">
    <div role="status">{t('contactPage.unavailable', { phone: company.phone.label })}</div>
    <Button className="contact-feedback__close" variant="ghost" aria-label={t('contactPage.dismiss')} onClick={onDismiss}>
      <X size={19} aria-hidden="true" />
    </Button>
    <a className="button button--outline" href={`tel:${company.phone.international}`}>
      <Phone size={17} aria-hidden="true" />{t('vehicleDetail.call')}
    </a>
    {children}
  </div>
}
