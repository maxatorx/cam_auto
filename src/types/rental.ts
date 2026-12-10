import type { LocalizedText, VehicleProfile } from './vehicle'

export type RentalUnit = 'day' | 'week' | 'month'
export type RentalRate = { amount: number; unit: RentalUnit; tax?: 'includingTax' | 'excludingTax'; from?: boolean }
export type RentalPricing = readonly RentalRate[]

export interface RentalTerms {
  minimumDays?: number
  deposit?: number
  includedKm?: number
  extraKmPrice?: number
  documents?: LocalizedText
  pickup?: LocalizedText
  return?: LocalizedText
  insurance?: LocalizedText
  restrictions?: LocalizedText
  use?: LocalizedText
  delivery?: LocalizedText
  fees?: LocalizedText
}

export interface RentalOffer {
  id: string
  vehicleId: string
  slug: string
  reference?: string
  status: 'published' | 'paused' | 'draft'
  pricing?: RentalPricing
  terms?: RentalTerms
  information?: LocalizedText
  createdAt: string
  updatedAt: string
}

export interface RentalListing {
  vehicle: VehicleProfile
  offer: RentalOffer
}

export interface RentalInquiry {
  offerId?: string
  vehicleId?: string
  reference?: string
  slug?: string
  startDate: string
  endDate: string
  customerType?: 'private' | 'business'
  additionalInformation?: string
}
