import type { VehicleCategory } from '../constants/vehicleCategories'

export type SearchCategory = VehicleCategory | 'other'
export type SearchField = 'condition' | 'usage' | 'vehicleType' | 'make' | 'model' | 'trim' | 'body'
  | 'yearMin' | 'yearMax' | 'distance' | 'fuel' | 'engine' | 'gearbox' | 'power' | 'color' | 'equipment'
  | 'volume' | 'payload' | 'dimensions' | 'seats' | 'axles' | 'grossWeight' | 'euro' | 'hours'
  | 'weight' | 'lifting' | 'accessories' | 'budgetMin' | 'budgetMax' | 'flexible' | 'tax' | 'deadline'
  | 'destination' | 'destinationOther' | 'details' | 'essential' | 'alternatives' | 'references'
  | 'profile' | 'firstName' | 'lastName' | 'company' | 'email' | 'phone' | 'city' | 'country' | 'countryOther' | 'contactMethod'

export type VehicleSearchDraft = {
  category: SearchCategory | ''
  values: Partial<Record<SearchField, string>>
}
export type SearchValues<K extends SearchField> = Partial<Record<K, string>>
export type VehicleSearchInquiry = {
  category: SearchCategory
  preferences: SearchValues<'condition' | 'usage' | 'vehicleType'>
  criteria: SearchValues<'make' | 'model' | 'trim' | 'body' | 'yearMin' | 'yearMax' | 'distance' | 'fuel'
    | 'engine' | 'gearbox' | 'power' | 'color' | 'equipment' | 'volume' | 'payload' | 'dimensions' | 'seats'
    | 'axles' | 'grossWeight' | 'euro' | 'hours' | 'weight' | 'lifting' | 'accessories'>
  budget: { currency: 'EUR'; minimum?: number; maximum?: number; flexible?: boolean; tax?: 'ht' | 'ttc' }
  project: SearchValues<'deadline' | 'destination' | 'destinationOther' | 'details' | 'essential' | 'alternatives'>
  references: string[]
  contact: SearchValues<'profile' | 'firstName' | 'lastName' | 'company' | 'email' | 'phone' | 'city' | 'country' | 'countryOther' | 'contactMethod'>
  language: 'fr-FR' | 'pt-PT'
}

export type VehicleSearchRecord = VehicleSearchInquiry & {
  id: string
  createdAt: string
  status: 'new' | 'inProgress' | 'awaitingInformation' | 'proposalSent' | 'completed' | 'archived'
}
