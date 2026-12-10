import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useCurrentPage } from '../../routes/current'
import { Breadcrumb } from '../navigation/Breadcrumb'
import { Container } from '../ui/Container'
import { PageHeading } from '../ui/PageHeading'

export function PageIntro({ children, title }: { children?: ReactNode; title?: string }) {
  const { t } = useTranslation()
  const { page } = useCurrentPage()

  return (
    <div className="page-intro">
      <Container>
        <Breadcrumb />
        <PageHeading title={title ?? t(`pages.${page}.0`)} description={t(`pages.${page}.1`)} />
        {children}
      </Container>
    </div>
  )
}
