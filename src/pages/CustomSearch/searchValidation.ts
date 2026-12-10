import { numericSearchFields, referenceLimit, requiredSearchFields } from '../../config/vehicleSearch'
import type { SearchField, VehicleSearchDraft } from '../../types/vehicleSearch'

export const searchYearRange = { min: 1886, max: new Date().getFullYear() + 1 }
export const searchNumber = (value: string) => Number(value.replace(',', '.'))
export const referenceLines = (value = '') => value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)

export function validateSearch(draft: VehicleSearchDraft, fields: readonly SearchField[], step: number) {
  const issues: Partial<Record<SearchField | 'category', string>> = {}
  const { values } = draft
  if (step === 0 && !draft.category) issues.category = 'required'
  for (const field of fields) {
    const value = values[field]?.trim() ?? ''
    if (!value) {
      if (requiredSearchFields.includes(field)) issues[field] = 'required'
      continue
    }
    if (numericSearchFields.includes(field)) {
      const integer = ['yearMin', 'yearMax', 'distance', 'hours', 'seats', 'power'].includes(field)
      const number = searchNumber(value)
      if (!(integer ? /^\d+$/ : /^\d+(?:[.,]\d{1,2})?$/).test(value) || !Number.isFinite(number)) issues[field] = 'number'
      else if ((field === 'yearMin' || field === 'yearMax') && (number < searchYearRange.min || number > searchYearRange.max)) issues[field] = 'year'
    }
    if (field === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) issues[field] = 'email'
    if (field === 'phone' && (!/^\+?[\d\s().-]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g, '')))) issues[field] = 'phone'
    if (field === 'references') {
      const links = referenceLines(value)
      if (links.length > referenceLimit) issues[field] = 'linkCount'
      else if (links.some((link) => {
        if (!/^https?:\/\//i.test(link) || /\s/.test(link)) return true
        try { const url = new URL(link); return !url.hostname || Boolean(url.username || url.password) }
        catch { return true }
      })) issues[field] = 'link'
    }
  }
  for (const [min, max, issue] of [['yearMin', 'yearMax', 'yearOrder'], ['budgetMin', 'budgetMax', 'budgetOrder']] as const) {
    if (fields.includes(max) && !issues[min] && !issues[max] && values[min]?.trim() && values[max]?.trim()
      && searchNumber(values[min]) > searchNumber(values[max])) issues[max] = issue
  }
  return issues
}
