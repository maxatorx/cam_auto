import type { PublishedSale } from '../catalogue/inventory'
import type { CatalogueQuery } from '../catalogue/filters'
import { searchVehicles, type CatalogueResult } from '../catalogue/search'
import type { Language } from '../routes/paths'

export const catalogueDemoEnabled = import.meta.env.MODE === 'demo'


declare const __PUBLISHED_SALES__: readonly PublishedSale[]
export const publishedSales = __PUBLISHED_SALES__

export async function saleListings() {
  if (import.meta.env.MODE === 'demo') return (await import('../catalogue/demoVehicles')).demoVehicles
  return publishedSales
}

// Limite de service : un futur adaptateur HTTP peut envoyer la requête normalisée
// et recevoir une page de résultats et ses facettes depuis PHP.
export async function fetchSalesCatalogue(query: CatalogueQuery, language: Language, signal: AbortSignal): Promise<CatalogueResult> {
  const listings = await saleListings()
  signal.throwIfAborted()
  return searchVehicles(listings, query, language)
}
