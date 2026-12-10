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
    if (import.meta.env.DEV || import.meta.env.MODE === 'demo') {
      const { demoVehicles } = await import('../catalogue/demoVehicles')
      signal.throwIfAborted()
      const vehicle = demoVehicles.find((entry) => entry.slug === slug || entry.id === slug)
      if (!vehicle) return { status: 'missing' }
      const similar = demoVehicles.filter((entry) => entry.id !== vehicle.id && entry.category === vehicle.category && entry.status === 'available')
        .sort((a, b) => similarity(a, vehicle) - similarity(b, vehicle) || b.publishedAt.localeCompare(a.publishedAt))
        .slice(0, 3)
      return { status: 'ready', vehicle, similar, demo: true }
    }
    // Point d'intégration du futur service PHP, qui renverra la fiche publique et ses suggestions.
    return { status: 'missing' }
  } catch {
    signal.throwIfAborted()
    return { status: 'error' }
  }
}
