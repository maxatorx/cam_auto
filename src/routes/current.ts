import { useMatches } from 'react-router'
import { preferredLanguage } from '../locales/preference'
import type { Language, PageId } from './paths'

export interface PageRoute {
  page: PageId
  language?: Language
}

export function useCurrentPage() {
  const match = useMatches().at(-1)
  const { page, language } = match?.handle as PageRoute
  return { page, language: language ?? preferredLanguage(), slug: match?.params.slug }
}
