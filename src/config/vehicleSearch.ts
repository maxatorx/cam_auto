import { vehicleCategories } from '../constants/vehicleCategories'
import type { SearchCategory, SearchField } from '../types/vehicleSearch'

export const searchCategories = [...vehicleCategories, 'other'] as const
export const criteriaByCategory = {
  cars: [['make', 'model', 'yearMin', 'yearMax', 'distance'], ['trim', 'body', 'fuel', 'engine', 'gearbox', 'power', 'color', 'equipment']],
  vans: [['make', 'model', 'yearMin', 'yearMax', 'distance'], ['engine', 'volume', 'payload', 'dimensions', 'seats']],
  trucks: [['make', 'model', 'yearMin', 'yearMax', 'distance'], ['axles', 'grossWeight', 'euro', 'power', 'body', 'equipment']],
  equipment: [['make', 'model', 'yearMin', 'yearMax', 'hours'], ['weight', 'power', 'lifting', 'accessories', 'equipment']],
  other: [['make', 'model'], []],
} as const satisfies Record<SearchCategory, readonly [readonly SearchField[], readonly SearchField[]]>

const countries = ['FR', 'PT', 'other']
export const searchOptions: Partial<Record<SearchField, readonly string[]>> = {
  condition: ['new', 'used'], usage: ['personal', 'professional'],
  fuel: ['petrol', 'diesel', 'hybrid', 'electric', 'other'], gearbox: ['manual', 'automatic', 'other'],
  flexible: ['yes', 'no'], tax: ['ttc', 'ht'], destination: countries, country: countries,
  profile: ['personal', 'professional'], contactMethod: ['email', 'phone'],
}
export const searchPreferences = ['condition', 'usage', 'vehicleType'] as const
export const budgetFields = ['budgetMin', 'budgetMax', 'flexible', 'tax'] as const
export const projectFields = ['deadline', 'destination', 'destinationOther', 'details', 'essential', 'alternatives'] as const
export const requiredSearchFields: readonly SearchField[] = ['profile', 'firstName', 'lastName', 'email', 'phone',
  'country', 'countryOther', 'company', 'destinationOther']
export const numericSearchFields: readonly SearchField[] = ['yearMin', 'yearMax', 'distance', 'hours', 'power',
  'seats', 'volume', 'payload', 'grossWeight', 'weight', 'lifting', 'budgetMin', 'budgetMax']
export const referenceLimit = 5

export function searchContactFields(profile?: string, country?: string): SearchField[] {
  return ['profile', 'firstName', 'lastName', ...(profile === 'professional' ? ['company'] as const : []),
    'email', 'phone', 'city', 'country', ...(country === 'other' ? ['countryOther'] as const : []), 'contactMethod']
}
