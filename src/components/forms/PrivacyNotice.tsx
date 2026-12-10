import { LockKeyhole } from 'lucide-react'
import { Trans, useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useCurrentPage } from '../../routes/current'
import { localePath } from '../../routes/paths'
import { Checkbox } from './Controls'
import './privacy-notice.css'

export function PrivacyNotice() {
  const { t } = useTranslation()
  const { language } = useCurrentPage()
  return <div className="privacy-notice">
    <p>
      <LockKeyhole size={17} aria-hidden="true" />
      <span><Trans i18nKey="privacyNotice.message" components={{
        policy: <Link to={localePath('privacy', language)} target="_blank" rel="noopener noreferrer"
          aria-label={t('privacyNotice.linkLabel')} />,
      }} /></span>
    </p>
    <Checkbox label={t('privacyNotice.acknowledgement')} />
  </div>
}
