import type { TFunction } from 'i18next'
import type { RentalOffer, RentalRate } from '../types/rental'

export function dailyRentalPrice(offer: RentalOffer) {
  return offer.pricing?.find(({ unit }) => unit === 'day')?.amount
}

export function rentalRateText(rate: RentalRate, t: TFunction) {
  return {
    amount: rate.amount,
    prefix: rate.from ? t('rental.from') : undefined,
    suffix: [t(`rental.units.${rate.unit}`), rate.tax && t(`vehicleDetail.price.${rate.tax}`)].filter(Boolean).join(' · '),
  }
}
