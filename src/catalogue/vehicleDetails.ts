import type { TFunction } from 'i18next'
import type { VehicleCategory } from '../constants/vehicleCategories'
import type { Language } from '../routes/paths'
import { specifications, type EquipmentGroup, type LocalizedText, type VehicleProfile } from '../types/vehicle'

const road = ['mileage', 'fuel', 'engine', 'power', 'transmission'] as const
const technical = {
  cars: [...road, 'drivetrain', 'doors', 'seats', 'exteriorColor', 'body'],
  vans: [...road, 'cargoDimensions', 'cargoVolume', 'payload', 'grossWeight', 'seats', 'body'],
  trucks: ['mileage', 'engine', 'power', 'axles', 'payload', 'grossWeight', 'combinedWeight', 'euro', 'truckType', 'transmission'],
  equipment: ['equipmentType', 'hours', 'engine', 'power', 'operatingWeight', 'dimensions', 'liftingCapacity'],
} as const

const highlights = {
  cars: ['mileage', 'fuel', 'transmission'],
  vans: ['mileage', 'fuel', 'payload'],
  trucks: ['mileage', 'axles', 'grossWeight'],
  equipment: ['hours', 'operatingWeight', 'equipmentType'],
} as const

const rentalHighlights = {
  cars: ['seats', 'fuel', 'transmission'],
  vans: ['seats', 'cargoVolume', 'payload'],
  trucks: ['axles', 'grossWeight', 'power'],
  equipment: ['equipmentType', 'operatingWeight', 'liftingCapacity'],
} as const

const cardHighlights = {
  cars: ['mileage', 'fuel', 'transmission', 'power', 'seats', 'body'],
  vans: ['mileage', 'cargoVolume', 'payload', 'cargoDimensions', 'seats', 'fuel', 'transmission'],
  trucks: ['mileage', 'axles', 'power', 'payload', 'grossWeight', 'euro', 'transmission', 'truckType'],
  equipment: ['equipmentType', 'hours', 'operatingWeight', 'liftingCapacity', 'power', 'dimensions'],
} as const

const cardLabels = new Set(['seats', 'cargoVolume', 'payload', 'cargoDimensions', 'grossWeight', 'operatingWeight', 'liftingCapacity', 'dimensions'])

export const equipmentGroups = {
  cars: ['comfort', 'safety', 'technology', 'exterior', 'interior', 'accessories'],
  vans: ['professional', 'comfort', 'safety', 'technology', 'exterior', 'interior', 'accessories'],
  trucks: ['professional', 'safety', 'technology', 'comfort', 'exterior', 'interior', 'accessories'],
  equipment: ['professional', 'accessories', 'safety', 'technology', 'comfort'],
} as const satisfies Record<VehicleCategory, readonly EquipmentGroup[]>

const units: Record<string, string> = {
  mileage: 'km', hours: 'h', grossWeight: 'kg', combinedWeight: 'kg', operatingWeight: 'kg',
  payload: 'kg', liftingCapacity: 'kg', cargoVolume: 'm³',
}
const translated = ['fuel', 'transmission', 'body', 'drivetrain', 'truckType', 'equipmentType']

export function localized(text: LocalizedText | undefined, language: Language) {
  return text?.[language]?.trim() || text?.fr?.trim() || text?.['pt-PT']?.trim()
}

export function detailItems(vehicle: VehicleProfile, language: Language, t: TFunction, summary: boolean | 'rental' | 'card' = false) {
  const values = specifications(vehicle)
  const number = new Intl.NumberFormat(language)
  const format = (key: keyof typeof values) => {
    const value = values[key]
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) return undefined
      const unit = key === 'power' ? t('vehicleDetail.powerUnit') : units[key]
      return unit ? `${number.format(value)} ${unit}` : number.format(value)
    }
    if (typeof value === 'object') return localized(value, language)
    if (!value?.trim()) return undefined
    return translated.includes(key) ? t(`salesCatalogue.values.${value}`, { defaultValue: value }) : value
  }

  const shared = summary ? [] : [
    { key: 'make', value: vehicle.make }, { key: 'model', value: vehicle.model }, { key: 'trim', value: vehicle.trim },
    { key: 'condition', value: vehicle.condition === 'used'
      ? t(`vehicleDetail.usedCondition.${vehicle.conditionGrade ?? 'unspecified'}`, {
        defaultValue: t('vehicleDetail.usedCondition.unspecified'),
      })
      : vehicle.condition && t(`salesCatalogue.values.${vehicle.condition}`) },
  ]
  const registration = !summary && vehicle.category === 'cars' && vehicle.firstRegistration
    ? new Date(vehicle.firstRegistration + 'T00:00:00Z') : undefined
  return [
    ...shared,
    { key: vehicle.category === 'equipment' ? 'manufactureYear' : 'year', value: vehicle.year && String(vehicle.year) },
    { key: 'firstRegistration', value: registration && Number.isFinite(registration.getTime())
      ? new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'UTC' }).format(registration) : undefined },
    ...(summary === 'card' ? cardHighlights : summary === 'rental' ? rentalHighlights : summary ? highlights : technical)[vehicle.category]
      .map((key) => ({ key, value: format(key) })),
  ].flatMap(({ key, value }) => value ? [{ key, label: t(`vehicleDetail.specs.${key}`), value }] : [])
}

export function cardItems(vehicle: VehicleProfile, language: Language, t: TFunction) {
  const technicalItems = detailItems(vehicle, language, t, 'card')
  const features = [...(vehicle.equipment?.professional ?? []), ...(vehicle.equipment?.accessories ?? [])]
    .map((item) => localized(item, language))
    .filter((item): item is string => Boolean(item))
  const equipmentItems = [...new Set(features)].slice(0, 2).map((value) => ({
    key: `equipment-${value}`, label: t('vehicleDetail.descriptionParts.highlights'), value,
  }))

  return [...technicalItems.slice(0, 7), ...equipmentItems].map((item) => ({
    ...item, showLabel: cardLabels.has(item.key),
  }))
}
