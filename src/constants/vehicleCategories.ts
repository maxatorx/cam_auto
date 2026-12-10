export const vehicleCategories = ['cars', 'vans', 'trucks', 'equipment'] as const
export type VehicleCategory = (typeof vehicleCategories)[number]
