import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { useCurrentPage } from '../../routes/current'
import { localePath, parents } from '../../routes/paths'

export function Breadcrumb({ title, parentTo }: { title?: string; parentTo?: string } = {}) {
  const { t } = useTranslation()
  const { page, language } = useCurrentPage()
  const parent = parents[page]

  return (
    <nav className="breadcrumb" aria-label={t('breadcrumb')}>
      <ol>
        <li><Link to={localePath('home', language)}>{t('pages.home.2')}</Link></li>
        {parent && (
          <li><ChevronRight aria-hidden="true" size={14} /><Link to={parentTo ?? localePath(parent, language)}>{t(`pages.${parent}.0`)}</Link></li>
        )}
        <li><ChevronRight aria-hidden="true" size={14} /><span aria-current="page">{title ?? t(`pages.${page}.0`)}</span></li>
      </ol>
    </nav>
  )
}
