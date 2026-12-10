export const publicConfig = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api/',
  contactApiEnabled: import.meta.env.VITE_CONTACT_API_ENABLED === 'true',
  consignmentApiEnabled: import.meta.env.VITE_CONSIGNMENT_API_ENABLED === 'true',
  vehicleSearchApiEnabled: import.meta.env.VITE_VEHICLE_SEARCH_API_ENABLED === 'true',
  siteUrl: import.meta.env.VITE_SITE_URL || '',
}
