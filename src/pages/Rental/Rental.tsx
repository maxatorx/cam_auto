import { useTranslation } from 'react-i18next'
import { CataloguePage } from '../../components/vehicles/CataloguePage'
import { rentalCategories } from '../../config/rental'
import { fetchRentalCatalogue } from '../../services/rentalCatalogue'
import { RentalCard } from './RentalCard'
import './rental.css'

const steps = ['choose', 'request', 'discuss'] as const

export function Rental() {
  const { t } = useTranslation()
  return <CataloguePage mode="rental" fetchCatalogue={fetchRentalCatalogue} categories={rentalCategories}
    itemKey={({ offer }) => offer.id} renderCard={(listing, language) => <RentalCard listing={listing} language={language} />}>
    <section className="rental-process" aria-labelledby="rental-process-heading">
      <h2 className="type-h2" id="rental-process-heading">{t('rental.processTitle')}</h2>
      <ol data-reveal="editorial">
        {steps.map((key) => <li key={key}>
          <h3 className="type-h4">{t(`rental.steps.${key}.title`)}</h3>
          <p>{t(`rental.steps.${key}.description`)}</p>
        </li>)}
      </ol>
    </section>
  </CataloguePage>
}
