import { useEffect, useState } from 'react'
import type { CatalogueQuery } from '../../catalogue/filters'
import type { CatalogueResult } from '../../catalogue/search'
import type { Language } from '../../routes/paths'
type RequestState<T> = { query: CatalogueQuery; language: Language } & (
  { status: 'ready'; result: CatalogueResult<T> } | { status: 'error' }
)

export type CatalogueFetcher<T> = (query: CatalogueQuery, language: Language, signal: AbortSignal) => Promise<CatalogueResult<T>>

export function useCatalogue<T>(fetchCatalogue: CatalogueFetcher<T>, query: CatalogueQuery, language: Language, attempt: number) {
  const [settled, setSettled] = useState<(RequestState<T> & { attempt: number })>()

  useEffect(() => {
    const controller = new AbortController()
    void fetchCatalogue(query, language, controller.signal).then(
      (result) => {
        if (!controller.signal.aborted) setSettled({ query, language, attempt, status: 'ready', result })
      },
      () => {
        if (!controller.signal.aborted) setSettled({ query, language, attempt, status: 'error' })
      },
    )
    return () => controller.abort()
  }, [fetchCatalogue, query, language, attempt])

  return settled?.query === query && settled.language === language && settled.attempt === attempt
    ? settled
    : { status: 'loading' as const }
}
