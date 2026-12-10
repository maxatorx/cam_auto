import { useTranslation } from 'react-i18next'
import { rentalRateText } from '../../catalogue/rentalPricing'
import { localized } from '../../catalogue/vehicleDetails'
import { PriceDisplay, SpecificationItem } from '../../components/vehicles/Catalogue'
import type { Language } from '../../routes/paths'
import type { RentalOffer } from '../../types/rental'

const termKeys = ['documents', 'pickup', 'return', 'insurance', 'restrictions', 'use', 'delivery', 'fees'] as const

export function RentalTerms({ offer, language }: { offer: RentalOffer; language: Language }) {
  const { t } = useTranslation()
  const { terms } = offer
  const euro = new Intl.NumberFormat(language, { style: 'currency', currency: 'EUR' })
  const number = new Intl.NumberFormat(language)
  const numeric = [
    { key: 'minimumDays', value: terms?.minimumDays === undefined ? undefined : t('rental.days', { count: terms.minimumDays }) },
    { key: 'deposit', value: terms?.deposit === undefined ? undefined : euro.format(terms.deposit) },
    { key: 'includedKm', value: terms?.includedKm === undefined ? undefined : `${number.format(terms.includedKm)} km` },
    { key: 'extraKmPrice', value: terms?.extraKmPrice === undefined ? undefined : `${euro.format(terms.extraKmPrice)} / km` },
  ].filter(({ value }) => value !== undefined)
  const descriptions = termKeys.flatMap((key) => {
    const value = localized(terms?.[key], language)
    return value ? [{ key, value }] : []
  })
  const information = localized(offer.information, language)

  return <>
    <section className="detail-section" aria-labelledby="rental-rates">
      <h2 className="type-h2" id="rental-rates">{t('rental.prices')}</h2>
      {offer.pricing?.length ? (
        <ul className="detail-spec-grid">
          {offer.pricing.map((rate, index) => <li key={`${rate.unit}-${index}`}><PriceDisplay {...rentalRateText(rate, t)} /></li>)}
        </ul>
      ) : <p>{t('rental.onRequest')}</p>}
    </section>
    {!!(numeric.length || descriptions.length || information) && <section className="detail-section" aria-labelledby="rental-terms">
      <h2 className="type-h2" id="rental-terms">{t('rental.termsTitle')}</h2>
      {(!!numeric.length || !!descriptions.length) && <dl className="detail-spec-grid">
        {[...numeric, ...descriptions].map(({ key, value }) =>
          <SpecificationItem key={key} label={t(`rental.terms.${key}`)} value={value} />)}
      </dl>}
      {information && <p className="page-description">{information}</p>}
    </section>}
  </>
}
