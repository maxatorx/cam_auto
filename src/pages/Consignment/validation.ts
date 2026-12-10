import { consignmentCategories, vehicleFields } from '../../config/consignment'
import type { ConsignmentInquiry, ConsignmentOwner } from '../../types/consignment'

export const requiredFields = ['category', 'make', 'model', 'year', 'condition', 'ownerType',
  'firstName', 'lastName', 'company', 'email', 'phone', 'city', 'country']

export const yearRange = { min: 1886, max: new Date().getFullYear() + 1 }
export const numericFields = ['year', 'mileage', 'hours', 'price']
export function ownerFields(type: string): (keyof ConsignmentOwner)[] {
  const identity: (keyof ConsignmentOwner)[] = ['ownerType', 'firstName', 'lastName']
  if (type === 'professional') identity.push('company')
  return [...identity, 'email', 'phone', 'city', 'country']
}

export function validateConsignment(draft: ConsignmentInquiry, step: number) {
  const errors: Record<string, string> = {}
  if (step === 0 && !consignmentCategories.some((category) => category === draft.vehicle.category)) {
    return { ...errors, category: 'required' }
  }
  const fields = step === 0 ? vehicleFields(draft.vehicle.category) : step === 2 ? ownerFields(draft.owner.ownerType) : []
  const values: Record<string, string> = { ...draft.vehicle, ...draft.owner }
  for (const field of fields) {
    const value = values[field].trim()
    if (requiredFields.includes(field) && !value) errors[field] = 'required'
    else if (field === 'year' && (!/^\d{4}$/.test(value) || +value < yearRange.min || +value > yearRange.max)) errors[field] = 'year'
    else if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors[field] = 'email'
    else if (field === 'phone' && (!/^\+?[\d\s().-]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g, '')))) errors[field] = 'phone'
    else if (value && numericFields.includes(field) && !(field === 'price' ? /^\d+(?:[.,]\d{1,2})?$/ : /^\d+$/).test(value)) errors[field] = 'number'
  }
  return errors
}
