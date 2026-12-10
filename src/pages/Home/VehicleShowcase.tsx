import { useId, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Container } from '../../components/ui/Container'
import { ImageWithFallback } from '../../components/ui/MediaFrame'
import { SectionHeading } from '../../components/ui/SectionHeading'
import { TextLink } from '../../components/ui/TextLink'
import { categoryIcons } from '../../components/vehicles/categoryIcons'
import { availableMedia, homeVehicleMedia } from '../../config/media'
import { sitePath } from '../../config/base'
import { vehicleCategories, type VehicleCategory } from '../../constants/vehicleCategories'
import './vehicle-showcase.css'

export function VehicleShowcase({ catalogue }: { catalogue: string }) {
  const { t } = useTranslation()
  const [category, setCategory] = useState<VehicleCategory>('cars')
  const group = useId()
  const config = homeVehicleMedia[category]
  const desktop = availableMedia(category)
  const small = availableMedia(config.small)
  const picture = desktop ?? small
  const srcSet = desktop && small ? `${sitePath(small)} 800w, ${sitePath(desktop)} 1600w` : undefined
  const Icon = categoryIcons[category]
  const name = (key: VehicleCategory) => t(key === 'cars' ? 'homepage.categories.carsTitle' : `categories.${key}`)
  const style = {
    '--vehicle-focus-wide': config.wide,
    '--vehicle-focus-compact': config.compact,
  } as CSSProperties

  return <section className="home-section vehicle-showcase" aria-labelledby="home-categories-heading">
    <Container>
      <header className="vehicle-showcase__intro">
        <SectionHeading id="home-categories-heading">{t('homepage.categories.title')}</SectionHeading>
        <p>{t('homepage.categories.intro')}</p>
      </header>
      <div className="vehicle-showcase__layout">
        <fieldset className="vehicle-showcase__choices">
          <legend className="sr-only">{t('homepage.categories.choose')}</legend>
          <div>{vehicleCategories.map((key) => <label key={key}>
            <input className="sr-only" type="radio" name={group} value={key} checked={category === key}
              onChange={() => setCategory(key)} />
            <span>{name(key)}</span>
          </label>)}</div>
        </fieldset>
        <div className="vehicle-showcase__stage" style={style}>
          <div className="vehicle-showcase__media" key={category}>
            <ImageWithFallback src={picture} srcSet={srcSet} sizes="(min-width: 90rem) 68rem, (min-width: 56rem) 74vw, 94vw"
              ratio="16 / 10" label={t(`homepage.categories.alt.${category}`)} loading="lazy"
              fallback={<span className="vehicle-showcase__placeholder"><Icon strokeWidth={1.15} aria-hidden="true" /></span>} />
          </div>
          <div className="vehicle-showcase__content">
            <div key={category} className="vehicle-showcase__caption">
              <h3>{name(category)}</h3>
              <p>{t(`homepage.categories.${category}`)}</p>
            </div>
            <TextLink to={`${catalogue}?categorie=${category}`} className="vehicle-showcase__link"
              aria-label={t('homepage.categories.openCategory', { category: name(category) })}>
              {t('homepage.categories.open')}
              <svg width="35" height="16" viewBox="0 0 35 16" fill="none" stroke="currentColor"
                strokeWidth="1.25" aria-hidden="true">
                <path className="vehicle-showcase__arrow-line" d="M1 8h32" />
                <path d="m27 2 6 6-6 6" />
              </svg>
            </TextLink>
          </div>
        </div>
      </div>
    </Container>
  </section>
}
