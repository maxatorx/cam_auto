import { vehicleCategories, type VehicleCategory } from '../constants/vehicleCategories'
import type { ConsignmentVehicle } from '../types/consignment'

export const consignmentCategories: readonly VehicleCategory[] = vehicleCategories
type TechnicalKey = 'trim' | 'mileage' | 'hours' | 'fuel' | 'engine' | 'gearbox' | 'equipmentType'
const roadFields = ['trim', 'mileage', 'fuel', 'gearbox'] as const
export const technicalFields: Record<VehicleCategory, readonly TechnicalKey[]> = {
  cars: [...roadFields, 'engine'],
  vans: [...roadFields, 'engine'],
  trucks: ['mileage', 'engine', 'gearbox'],
  equipment: ['equipmentType', 'hours', 'engine'],
}
export const vehicleFields = (category: ConsignmentVehicle['category']): (keyof ConsignmentVehicle)[] => [
  'category', 'make', 'model', 'year', ...(category ? technicalFields[category] : []), 'condition', 'price',
]

export const fileRules = {
  photos: { count: 8, megabytes: 8, formats: { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' } },
  documents: { count: 3, megabytes: 5, formats: { pdf: 'application/pdf' } },
}
export const totalMegabytes = 32
export const megabyte = 1024 ** 2
