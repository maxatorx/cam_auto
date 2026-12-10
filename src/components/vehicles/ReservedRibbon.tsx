import { useTranslation } from 'react-i18next'

export function ReservedRibbon() {
  const { t } = useTranslation()
  return <span className="reserved-ribbon" aria-hidden="true">{t('salesCatalogue.status.reserved')}</span>
}
