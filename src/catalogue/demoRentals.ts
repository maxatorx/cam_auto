import type { RentalListing, RentalOffer } from '../types/rental'
import { demoVehicles } from './demoVehicles'

const offers: readonly [number, Omit<RentalOffer, 'id' | 'vehicleId' | 'reference' | 'createdAt' | 'updatedAt'>][] = [
  [21, { slug: 'demo-porsche-macan', status: 'published', pricing: [
    { amount: 125, unit: 'day', tax: 'includingTax', from: true },
    { amount: 690, unit: 'week', tax: 'includingTax' },
  ], terms: { minimumDays: 2, includedKm: 200, extraKmPrice: 0.3 } }],
  [14, { slug: 'demo-tesla-model-3', status: 'published', pricing: [{ amount: 490, unit: 'week', tax: 'includingTax' }] }],
  [5, { slug: 'demo-renault-clio', status: 'published', pricing: [{ amount: 45, unit: 'day', tax: 'includingTax' }] }],
  [20, { slug: 'demo-renault-trafic', status: 'published', pricing: [
    { amount: 75, unit: 'day', tax: 'excludingTax' }, { amount: 960, unit: 'month', tax: 'excludingTax' },
  ], terms: { minimumDays: 3, deposit: 450, pickup: { fr: 'Exemple fictif : retrait sur rendez-vous.', 'pt-PT': 'Exemplo fictício: levantamento por marcação.' } } }],
  [16, { slug: 'demo-ford-transit-custom', status: 'published', pricing: [{ amount: 58, unit: 'day', tax: 'excludingTax' }] }],
  [3, { slug: 'demo-citroen-e-berlingo', status: 'paused' }],
  [10, { slug: 'demo-daf-lf', status: 'published' }],
  [15, { slug: 'demo-man-tgs', status: 'published', pricing: [{ amount: 1250, unit: 'week', tax: 'excludingTax' }] }],
  [13, { slug: 'demo-kubota-kx057-4', status: 'published', pricing: [{ amount: 140, unit: 'day', tax: 'excludingTax' }],
    terms: { minimumDays: 1 } }],
  [4, { slug: 'demo-caterpillar-906m', status: 'draft' }],
  [9, { slug: 'demo-jcb-535-95', status: 'published' }],
]

export const demoRentals: readonly RentalListing[] = offers.flatMap(([id, fields]) => {
  const sale = demoVehicles.find((entry) => entry.id === `demo-${id}`)
  if (!sale) return []
  const { slug: _slug, reference: _reference, price: _price, priceBasis: _basis, status: _status,
    publishedAt, updatedAt, ...vehicle } = sale as import('../types/vehicle').Vehicle
  return [{ vehicle, offer: { ...fields, id: `rental-demo-${id}`, vehicleId: vehicle.id,
    reference: `LOC-DEMO-${String(id).padStart(3, '0')}`, createdAt: publishedAt, updatedAt } }]
})
