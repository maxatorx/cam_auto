import { categoryIcons } from './categoryIcons'
import { ReservedRibbon } from './ReservedRibbon'
import type { ReactNode } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { MediaPath } from '../../config/media'
import type { VehicleCategory } from '../../constants/vehicleCategories'
import { Button, ButtonLink } from '../ui/Button'
import { ImageWithFallback } from '../ui/MediaFrame'
import { TextLink } from '../ui/TextLink'


export function CategoryCard({ category, to, id }: { category: VehicleCategory; to?: string; id?: string }) {
  const { t } = useTranslation()
  const Icon = categoryIcons[category]
  const content = <><Icon aria-hidden="true" size={27} strokeWidth={1.6} /><span>{t(`categories.${category}`)}</span></>
  return to ? <TextLink to={to} id={id} className="category-card">{content}</TextLink>
    : <div id={id} className="category-card">{content}</div>
}

export function PriceDisplay({ amount, currency = 'EUR', suffix, prefix }: { amount: number; currency?: string; suffix?: string; prefix?: string }) {
  const { i18n } = useTranslation()
  const price = new Intl.NumberFormat(i18n.language, { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount)
  return <p className="price">{prefix && <small className="type-small">{prefix} </small>}{price}{suffix && <small className="type-small"> {suffix}</small>}</p>
}

export function SpecificationItem({ label, value, showLabel }: { label: string; value: ReactNode; showLabel?: boolean }) {
  return <div className="specification" data-show-label={showLabel || undefined}><dt>{label}</dt><dd className="type-data">{value}</dd></div>
}

export function StatusBadge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'success' | 'warning' | 'error' }) {
  return <span className="status-badge" data-tone={tone}>{children}</span>
}

export function VehicleCard({ category, title, subtitle, image, price, specifications, status, to, actionLabel, linkState, priceFallback, reserved, conditionLabel, inquiry }: {
  category: VehicleCategory; title: string; subtitle?: string; image?: { src: MediaPath; alt: string }
  price?: { amount: number; currency?: string; suffix?: string; prefix?: string }
  specifications?: readonly { key?: string; label: string; value: ReactNode; showLabel?: boolean }[]
  status?: ReactNode; to?: string; actionLabel?: string; linkState?: unknown; priceFallback?: string
  reserved?: boolean
  conditionLabel?: string
  inquiry?: { to: string; label: string }
}) {
  const { t } = useTranslation()
  const Icon = categoryIcons[category]

  return (
    <article className="vehicle-card">
      <div className="vehicle-card__visual">
        <ImageWithFallback src={image?.src} label={image?.alt ?? ''} ratio="4 / 3" loading="lazy"
          fallback={<span className="media-frame__placeholder vehicle-card__silhouette"><Icon size={64} aria-hidden="true" /></span>} />
        {reserved && <ReservedRibbon />}
        {conditionLabel && <span className="vehicle-card__condition">{conditionLabel}</span>}
      </div>
      <div className="vehicle-card__body">
        <p className="type-small vehicle-card__category">{t(`categories.${category}`)}</p>
        <h3 className="type-h3">{to && !actionLabel ? <TextLink to={to}>{title}</TextLink> : title}</h3>
        {subtitle && <p className="type-small">{subtitle}</p>}
        {status}
        {price && <PriceDisplay {...price} />}
        {!price && priceFallback && <p className="price">{priceFallback}</p>}
        {!!specifications?.length && <dl className="specifications">
          {specifications.map(({ key, label, value, showLabel }) =>
            <SpecificationItem key={key ?? label} label={label} value={value} showLabel={showLabel} />)}
        </dl>}
      </div>
      {to && actionLabel && <div className="vehicle-card__actions">
        {inquiry && <ButtonLink to={inquiry.to} state={linkState} aria-label={`${inquiry.label} · ${title}`}>{inquiry.label}</ButtonLink>}
        <ButtonLink to={to} state={linkState} variant="outline" aria-label={`${actionLabel} · ${title}`}>{actionLabel}</ButtonLink>
      </div>}
    </article>
  )
}

export function FilterButton({ label, pressed, onClick, disabled }: {
  label: string; pressed: boolean; onClick: () => void; disabled?: boolean
}) {
  return <Button variant={pressed ? 'secondary' : 'outline'} aria-pressed={pressed} disabled={disabled} onClick={onClick}>
    <SlidersHorizontal size={17} aria-hidden="true" />{label}
  </Button>
}

export function Pagination({ current, previous, next }: { current: number; previous?: string; next?: string }) {
  const { t } = useTranslation()
  return <nav className="pagination" aria-label={t('catalogue.pagination')}>
    <ButtonLink variant="outline" to={previous ?? ''} disabled={!previous}>{t('catalogue.previous')}</ButtonLink>
    <span aria-current="page">{t('catalogue.page', { page: current })}</span>
    <ButtonLink variant="outline" to={next ?? ''} disabled={!next}>{t('catalogue.next')}</ButtonLink>
  </nav>
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="empty-state">
    <p className="type-h3">{title}</p>
    {description && <p>{description}</p>}
    {action}
  </div>
}

export function Skeleton({ ratio }: { ratio?: string }) {
  return <span className="skeleton" style={{ aspectRatio: ratio }} aria-hidden="true" />
}
