import { useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { rentalRateText } from '../../catalogue/rentalPricing'
import { cardItems, detailItems } from '../../catalogue/vehicleDetails'
import { StatusBadge, VehicleCard } from '../../components/vehicles/Catalogue'
import { localePath, type Language } from '../../routes/paths'
import type { RentalListing } from '../../types/rental'

export function RentalCard({ listing, language }: { listing: RentalListing; language: Language }) {
  const { t } = useTranslation()
  const { pathname, search, state } = useLocation()
  const { vehicle, offer } = listing
  const title = `${vehicle.make} ${vehicle.model}`
  const photo = vehicle.photos[0]
  const rate = offer.pricing?.[0]
  const detail = localePath('rentalVehicle', language, offer.slug)
  const inCatalogue = pathname === localePath('rental', language)
  return <VehicleCard category={vehicle.category} title={title} subtitle={vehicle.trim || undefined}
    image={photo && { src: photo.src, alt: photo.alt?.[language] ?? title }}
    price={rate && rentalRateText(rate, t)} priceFallback={t('rental.onRequest')}
    specifications={inCatalogue ? cardItems(vehicle, language, t) : detailItems(vehicle, language, t, 'rental')}
    conditionLabel={inCatalogue && vehicle.condition ? t(`salesCatalogue.values.${vehicle.condition}`) : undefined}
    inquiry={inCatalogue && offer.status === 'published'
      ? { to: detail + '#vehicle-inquiry', label: t('rental.inquiryTitle') } : undefined}
    status={offer.status !== 'published' && <StatusBadge>{t(`rental.status.${offer.status}`)}</StatusBadge>}
    to={detail} actionLabel={t('rental.view')}
    linkState={inCatalogue ? { rentalSearch: search } : state} />
}
