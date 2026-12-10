import type { CatalogueQuery } from '../catalogue/filters'
import { emptyCatalogue, searchVehicles, type CatalogueResult } from '../catalogue/search'
import type { Language } from '../routes/paths'

export const catalogueDemoEnabled = import.meta.env.DEV || import.meta.env.MODE === 'demo'

// Limite de service : un futur adaptateur HTTP peut envoyer la requête normalisée
// et recevoir une page de résultats et ses facettes depuis PHP.
export async function fetchSalesCatalogue(query: CatalogueQuery, language: Language, signal: AbortSignal): Promise<CatalogueResult> {
  if (import.meta.env.DEV || import.meta.env.MODE === 'demo') {
    const { demoVehicles } = await import('../catalogue/demoVehicles')
    signal.throwIfAborted()
    return searchVehicles(demoVehicles, query, language)
  }
  signal.throwIfAborted()
  return emptyCatalogue()
}
