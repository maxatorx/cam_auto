import type { Language } from '../routes/paths'
import { specifications, type Vehicle, type VehicleProfile } from '../types/vehicle'
import { filters, visibleFilters, type CatalogueMode, type FacetKey, type CatalogueQuery } from './filters'

export type CatalogueFacets = Partial<Record<FacetKey, readonly string[]>>
export const pageSize = 6

export interface CatalogueResult<T = Vehicle> {
  items: readonly T[]
  facets: CatalogueFacets
  modelsByMake: Readonly<Record<string, readonly string[]>>
  total: number
  page: number
  pages: number
  hasPrices: boolean
}

export function emptyCatalogue<T>(): CatalogueResult<T> {
  return { items: [], facets: {}, modelsByMake: {}, total: 0, page: 1, pages: 1, hasPrices: false }
}

function normalize(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

export function searchVehicles(vehicles: readonly Vehicle[], query: CatalogueQuery, language: Language): CatalogueResult {
  return searchCatalogue(vehicles, query, language, 'sales', (vehicle) => ({
    vehicle, price: vehicle.priceBasis === 'onRequest' ? undefined : vehicle.price,
    publishedAt: vehicle.publishedAt, id: vehicle.id,
  }))
}

interface SearchFields { vehicle: VehicleProfile; price?: number; publishedAt: string; id: string }

export function searchCatalogue<T>(items: readonly T[], query: CatalogueQuery, language: Language, mode: CatalogueMode,
  fields: (item: T) => SearchFields): CatalogueResult<T> {
  const keys = visibleFilters(query.category, mode)
  const categoryItems = items.map((item) => ({ item, ...fields(item) }))
    .filter(({ vehicle }) => !query.category || vehicle.category === query.category)
  const facets: CatalogueFacets = {}
  const groupedModels = new Map<string, Set<string>>()
  for (const { vehicle: { make, model } } of categoryItems) {
    const models = groupedModels.get(make) ?? new Set<string>()
    models.add(model)
    groupedModels.set(make, models)
  }
  const modelsByMake = Object.fromEntries([...groupedModels].map(([make, models]) => [
    make, [...models].sort((a, b) => a.localeCompare(b, language, { numeric: true })),
  ]))
  for (const key of keys) {
    if (filters[key].kind !== 'facet') continue
    const facet = key as FacetKey
    const choices = new Set<string>()
    for (const { vehicle } of categoryItems) {
      const value = { ...specifications(vehicle), ...vehicle }[facet]
      if (value) choices.add(value)
    }
    facets[facet] = [...choices].sort((a, b) => a.localeCompare(b, language, { numeric: true }))
  }

  const words = normalize(query.keyword).split(/\s+/).filter(Boolean)
  const matches = categoryItems.filter(({ vehicle, price }) => {
    if (words.length) {
      const description = vehicle.description[language] ?? vehicle.description.fr ?? ''
      const text = normalize([vehicle.make, vehicle.model, vehicle.trim, description, vehicle.year].join(' '))
      if (!words.every((word) => text.includes(word))) return false
    }
    const attributes = { ...specifications(vehicle), ...vehicle, price }
    return keys.every((key) => {
      const selected = query.filters[key]
      if (selected === undefined) return true
      const filter = filters[key]
      if (filter.kind === 'facet') return attributes[key as FacetKey] === selected
      const value = attributes[filter.value]
      return typeof value === 'number' && (filter.bound === 'min' ? value >= Number(selected) : value <= Number(selected))
    })
  })

  const sortValue = {
    recent: (v: SearchFields) => -Date.parse(v.publishedAt),
    priceAsc: (v: SearchFields) => v.price,
    priceDesc: (v: SearchFields) => v.price === undefined ? undefined : -v.price,
    yearDesc: ({ vehicle }: SearchFields) => vehicle.year === undefined ? undefined : -vehicle.year,
    mileageAsc: ({ vehicle }: SearchFields) => specifications(vehicle).mileage,
    hoursAsc: ({ vehicle }: SearchFields) => specifications(vehicle).hours,
  }[query.sort]
  matches.sort((a, b) => {
    const left = sortValue(a)
    const right = sortValue(b)
    if (left === undefined || right === undefined) return Number(left === undefined) - Number(right === undefined)
    return left - right || b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id)
  })
  const pages = Math.max(1, Math.ceil(matches.length / pageSize))
  const page = Math.min(query.page, pages)
  return { items: matches.slice((page - 1) * pageSize, page * pageSize).map(({ item }) => item),
    total: matches.length, page, pages, facets, modelsByMake,
    hasPrices: categoryItems.some(({ price }) => price !== undefined),
  }
}
