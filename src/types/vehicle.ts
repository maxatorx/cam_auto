import type { MediaPath } from '../config/media'
import type { VehicleCategory } from '../constants/vehicleCategories'
import type { Language } from '../routes/paths'

export interface RoadSpecifications {
  mileage?: number
  engine?: string
  fuel?: 'petrol' | 'diesel' | 'hybrid' | 'electric'
  transmission?: 'manual' | 'automatic'
  power?: number
  drivetrain?: 'fwd' | 'rwd' | 'awd'
  doors?: number
  seats?: number
  exteriorColor?: Partial<Record<Language, string>>
  cargoDimensions?: string
  cargoVolume?: number
  payload?: number
  grossWeight?: number
  body?: 'hatchback' | 'saloon' | 'suv' | 'estate' | 'coupe' | 'panelVan' | 'pickup' | 'refrigerated'
}

export interface TruckSpecifications {
  mileage?: number
  payload?: number
  engine?: string
  axles?: '4x2' | '6x2' | '6x4' | '8x4'
  grossWeight?: number
  combinedWeight?: number
  power?: number
  transmission?: RoadSpecifications['transmission']
  euro?: 'Euro 5' | 'Euro 6'
  truckType?: 'tractor' | 'boxTruck' | 'tipper' | 'flatbed'
}

export interface EquipmentSpecifications {
  equipmentType?: 'excavator' | 'loader' | 'telehandler' | 'compactor'
  hours?: number
  operatingWeight?: number
  engine?: string
  power?: number
  dimensions?: string
  liftingCapacity?: number
}

export type LocalizedText = Partial<Record<Language, string>>
export type DescriptionSection = 'condition' | 'history' | 'maintenance' | 'highlights' | 'additional'
export type EquipmentGroup = 'comfort' | 'safety' | 'technology' | 'exterior' | 'interior' | 'professional' | 'accessories'
export type PublicDocumentKind = 'specification' | 'manufacturer' | 'brochure' | 'equipment'

interface VehicleBase {
  id: string
  make: string
  model: string
  trim?: string
  description: Partial<Record<Language, string>>
  descriptionSections?: Partial<Record<DescriptionSection, LocalizedText>>
  year?: number
  firstRegistration?: string
  condition?: 'new' | 'used'
  conditionGrade?: 'veryGood' | 'good' | 'fair'
  photos: readonly { src: MediaPath; preview?: MediaPath; alt?: Partial<Record<Language, string>> }[]
  video?: { src: MediaPath; captions?: Partial<Record<Language, MediaPath>> }
  equipment?: Partial<Record<EquipmentGroup, readonly LocalizedText[]>>
  publicDocuments?: readonly { kind: PublicDocumentKind; src: `/assets/documents/${string}.pdf`; title?: LocalizedText }[]
  seo?: { title?: LocalizedText; description?: LocalizedText; image?: MediaPath }
}

export interface SaleOffer {
  id: string
  vehicleId: string
  slug: string
  price?: number
  priceBasis?: 'includingTax' | 'excludingTax' | 'onRequest'
  reference?: string
  status: 'available' | 'reserved' | 'sold' | 'unavailable'
  publishedAt: string
  updatedAt: string
}

type Entry<Category extends VehicleCategory, Specs> = VehicleBase & {
  category: Category
  specifications: Specs
}

export type VehicleProfile =
  | Entry<'cars' | 'vans', RoadSpecifications>
  | Entry<'trucks', TruckSpecifications>
  | Entry<'equipment', EquipmentSpecifications>

// Projection conservée pour les écrans de vente existants.
export type Vehicle = VehicleProfile & Omit<SaleOffer, 'vehicleId'>

export type Specifications = RoadSpecifications & TruckSpecifications & EquipmentSpecifications

export function specifications(vehicle: VehicleProfile): Specifications {
  return vehicle.specifications
}
