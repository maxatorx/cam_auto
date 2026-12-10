import { useTranslation } from 'react-i18next'
import { vehicleCategories } from '../../constants/vehicleCategories'
import { CategoryCard } from '../vehicles/Catalogue'
import { Section } from './Section'
import { SectionHeading } from './SectionHeading'

export function VehicleCategories() {
  const { t } = useTranslation()

  return (
    <Section aria-labelledby="categories-heading">
      <SectionHeading id="categories-heading">{t('categoriesTitle')}</SectionHeading>
      <ul className="card-grid">
        {vehicleCategories.map((category) => <li key={category}><CategoryCard category={category} id={`category-${category}`} /></li>)}
      </ul>
    </Section>
  )
}
