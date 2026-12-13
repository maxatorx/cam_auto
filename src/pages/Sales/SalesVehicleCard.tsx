import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { StatusBadge, VehicleCard } from '../../components/vehicles/Catalogue'
import { localePath, type Language } from '../../routes/paths'
import { catalogueDemoEnabled } from '../../services/salesCatalogue'
import type { Vehicle } from '../../types/vehicle'
import { cardItems, detailItems } from '../../catalogue/vehicleDetails'

export function SalesVehicleCard({ vehicle, language }: { vehicle: Vehicle; language: Language }) {
  const { t } = useTranslation()
  const { pathname, search, state } = useLocation()
  const title = `${vehicle.make} ${vehicle.model}`
  const photo = vehicle.photos[0]
  const detail = localePath('saleVehicle', language, vehicle.slug)
  const inCatalogue = pathname === localePath('sales', language)

  return <VehicleCard category={vehicle.category} title={title} subtitle={vehicle.trim || undefined} reserved={vehicle.status === 'reserved'}
    image={photo && { src: photo.preview ?? photo.src, alt: photo.alt?.[language] ?? title }}
    conditionLabel={inCatalogue && vehicle.condition ? t(`salesCatalogue.values.${vehicle.condition}`) : undefined}
    inquiry={inCatalogue && (vehicle.status === 'available' || vehicle.status === 'reserved')
      ? { to: detail + '#vehicle-inquiry', label: t('vehicleDetail.information') } : undefined}
    price={vehicle.price === undefined || vehicle.priceBasis === 'onRequest' ? undefined : {
      amount: vehicle.price, suffix: vehicle.priceBasis && t(`vehicleDetail.price.${vehicle.priceBasis}`),
    }}
    priceFallback={t('vehicleDetail.price.onRequest')}
    specifications={inCatalogue ? cardItems(vehicle, language, t) : detailItems(vehicle, language, t, true)}
    status={vehicle.status !== 'available' && <StatusBadge tone={vehicle.status === 'reserved' ? 'warning' : 'neutral'}>
      {catalogueDemoEnabled ? `${t('salesCatalogue.demoShort')} · ` : ''}{t(`salesCatalogue.status.${vehicle.status}`)}
    </StatusBadge>}
    to={detail} actionLabel={t('homepage.latest.view')}
    linkState={inCatalogue ? { salesSearch: search } : state} />
}
