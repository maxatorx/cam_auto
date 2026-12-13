import type { SaleOffer, Vehicle, VehicleProfile } from '../types/vehicle'

type Channel = { channel: 'consignment' | 'direct' }
export type PublishedSale = Vehicle & Channel & { publication: 'published' }
type DraftSale = VehicleProfile & Channel & Partial<Omit<SaleOffer, 'vehicleId'>> & {
  publication: 'draft'
  slug: string
}

export const inventory: readonly (DraftSale | PublishedSale)[] = [
  {
    id: 'ford-transit',
    slug: 'ford-transit',
    publication: 'draft',
    channel: 'consignment',
    category: 'vans',
    make: 'Ford',
    model: 'Transit',
    specifications: {},
    description: {},
    photos: [],
  },
]
