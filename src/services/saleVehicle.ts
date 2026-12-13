import { catalogueDemoEnabled, saleListings } from './salesCatalogue'
import { specifications, type Vehicle } from '../types/vehicle'

export type SaleVehicleResult =
  | { status: 'ready'; vehicle: Vehicle; similar: readonly Vehicle[]; demo: boolean }
  | { status: 'missing' | 'error' }

function similarity(candidate: Vehicle, current: Vehicle) {
  const shape = (vehicle: Vehicle) => {
    const details = specifications(vehicle)
    return details.body ?? details.truckType ?? details.equipmentType
  }
  const a = shape(candidate)
  const b = shape(current)
  const typePenalty = a && b && a === b ? 0 : 1
  const difference = current.price && candidate.price
    ? Math.abs(Math.log(candidate.price / current.price)) : 1
  return typePenalty + difference
}

export async function fetchSaleVehicle(slug: string, signal: AbortSignal): Promise<SaleVehicleResult> {
  try {
    const listings: readonly Vehicle[] = await saleListings()
    signal.throwIfAborted()
    const vehicle = listings.find((entry) => entry.slug === slug || entry.id === slug)
    if (!vehicle) return { status: 'missing' }
    const similar = listings.filter((entry) => entry.id !== vehicle.id && entry.category === vehicle.category && entry.status === 'available')
      .sort((a, b) => similarity(a, vehicle) - similarity(b, vehicle) || b.publishedAt.localeCompare(a.publishedAt))
      .slice(0, 3)
    return { status: 'ready', vehicle, similar, demo: catalogueDemoEnabled }
  } catch {
    signal.throwIfAborted()
    return { status: 'error' }
  }
}
