import type { VehicleCategory } from '../constants/vehicleCategories'

export type ConsignmentVehicle = {
  category: VehicleCategory | ''
  make: string; model: string; trim: string; year: string
  mileage: string; hours: string; fuel: string; engine: string; gearbox: string; equipmentType: string
  condition: string; price: string
}

export type ConsignmentOwner = {
  ownerType: string; firstName: string; lastName: string; company: string
  email: string; phone: string; city: string; country: string
}

export type ConsignmentNotes = { description: string; defects: string; additional: string }

export type ConsignmentInquiry = {
  vehicle: ConsignmentVehicle
  owner: ConsignmentOwner
  notes: ConsignmentNotes
  photos: File[]
  documents: File[]
}
