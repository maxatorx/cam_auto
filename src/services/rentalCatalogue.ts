import type { CatalogueQuery } from '../catalogue/filters'
import { dailyRentalPrice } from '../catalogue/rentalPricing'
import { emptyCatalogue, searchCatalogue, type CatalogueResult } from '../catalogue/search'
import { rentalCategories } from '../config/rental'
import type { Language } from '../routes/paths'
import type { RentalListing } from '../types/rental'
import { specifications } from '../types/vehicle'

export type RentalVehicleResult =
  | { status: 'ready'; listing: RentalListing; similar: readonly RentalListing[]; demo: boolean }
  | { status: 'missing' | 'error' }

async function rentalListings(signal: AbortSignal): Promise<readonly RentalListing[]> {
  if (import.meta.env.DEV || import.meta.env.MODE === 'demo') {
    const { demoRentals } = await import('../catalogue/demoRentals')
    signal.throwIfAborted()
    return demoRentals.filter(({ offer, vehicle }) => offer.status !== 'draft' && rentalCategories.includes(vehicle.category))
  }
  signal.throwIfAborted()
  return []
}

export async function fetchRentalCatalogue(query: CatalogueQuery, language: Language, signal: AbortSignal): Promise<CatalogueResult<RentalListing>> {
  const listings = (await rentalListings(signal)).filter(({ offer }) => offer.status === 'published')
  if (!listings.length) return emptyCatalogue()
  return searchCatalogue(listings, query, language, 'rental', ({ vehicle, offer }) => ({
    vehicle, price: dailyRentalPrice(offer), publishedAt: offer.createdAt, id: offer.id,
  }))
}

function distance(a: RentalListing, b: RentalListing) {
  const type = (listing: RentalListing) => {
    const specs = specifications(listing.vehicle)
    return specs.body ?? specs.truckType ?? specs.equipmentType
  }
  const left = a.offer.pricing?.[0]
  const right = left && b.offer.pricing?.find(({ unit, tax }) => unit === left.unit && tax === left.tax)
  const price = left && right && left.amount > 0 && right.amount > 0 ? Math.abs(Math.log(left.amount / right.amount)) : 1
  const sa = specifications(a.vehicle)
  const sb = specifications(b.vehicle)
  const capacity = ([['seats', 3], ['cargoVolume', 6], ['payload', 1000], ['operatingWeight', 5000]] as const)
    .reduce((sum, [key, scale]) => sa[key] !== undefined && sb[key] !== undefined ? sum + Math.min(Math.abs(sa[key] - sb[key]) / scale, 1) : sum, 0)
  return (type(a) && type(a) === type(b) ? 0 : 2) + price + capacity
}

export async function fetchRentalVehicle(slug: string, signal: AbortSignal): Promise<RentalVehicleResult> {
  try {
    const listings = await rentalListings(signal)
    const listing = listings.find(({ offer }) => offer.slug === slug)
    if (!listing) return { status: 'missing' }
    const similar = listings.filter(({ vehicle, offer }) => offer.status === 'published' &&
      vehicle.id !== listing.vehicle.id && vehicle.category === listing.vehicle.category)
      .sort((a, b) => distance(listing, a) - distance(listing, b)).slice(0, 3)
    return { status: 'ready', listing, similar, demo: import.meta.env.DEV || import.meta.env.MODE === 'demo' }
  } catch {
    signal.throwIfAborted()
    return { status: 'error' }
  }
}
