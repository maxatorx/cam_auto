import { Mail } from 'lucide-react'
import { sitePath } from '../../config/base'
import { useTranslation } from 'react-i18next'
import './protected-email.css'

export function ProtectedEmail({ background = 'dark', iconSize = 19 }: { background?: 'light' | 'dark'; iconSize?: number }) {
  const { t } = useTranslation()
  return <span className="protected-email">
    <Mail size={iconSize} aria-hidden="true" />
    <img src={sitePath(`/assets/contact-email-${background}.png`)} alt={t('company.emailLabel')}
      width={151} height={22} draggable={false} />
  </span>
}
