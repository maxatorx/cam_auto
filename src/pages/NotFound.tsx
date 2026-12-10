import { useTranslation } from 'react-i18next'
import { PageIntro } from '../components/layout/PageIntro'
import { ButtonLink } from '../components/ui/Button'
import { useCurrentPage } from '../routes/current'
import { localePath } from '../routes/paths'

export default function NotFound() {
  const { t } = useTranslation()
  const { language } = useCurrentPage()

  return (
    <PageIntro>
      <div className="mt-8"><ButtonLink to={localePath('home', language)}>{t('back')}</ButtonLink></div>
    </PageIntro>
  )
}
