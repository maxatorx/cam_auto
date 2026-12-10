import { vehicleCategories, type VehicleCategory } from '../constants/vehicleCategories'

const road = ['cars', 'vans'] as const
const powered = [...road, 'trucks'] as const

export const filters = {
  make: { kind: 'facet' },
  model: { kind: 'facet' },
  condition: { kind: 'facet' },
  priceMin: { kind: 'number', value: 'price', bound: 'min' },
  priceMax: { kind: 'number', value: 'price', bound: 'max' },
  yearMin: { kind: 'number', value: 'year', bound: 'min' },
  yearMax: { kind: 'number', value: 'year', bound: 'max' },
  mileageMax: { kind: 'number', value: 'mileage', bound: 'max', categories: powered },
  engine: { kind: 'facet', categories: powered },
  fuel: { kind: 'facet', categories: road },
  transmission: { kind: 'facet', categories: road },
  powerMin: { kind: 'number', value: 'power', bound: 'min', categories: road },
  body: { kind: 'facet', categories: road },
  axles: { kind: 'facet', categories: ['trucks'] },
  grossWeightMax: { kind: 'number', value: 'grossWeight', bound: 'max', categories: ['trucks'] },
  euro: { kind: 'facet', categories: ['trucks'] },
  truckType: { kind: 'facet', categories: ['trucks'] },
  equipmentType: { kind: 'facet', categories: ['equipment'] },
  hoursMax: { kind: 'number', value: 'hours', bound: 'max', categories: ['equipment'] },
  operatingWeightMax: { kind: 'number', value: 'operatingWeight', bound: 'max', categories: ['equipment'] },
  seatsMin: { kind: 'number', value: 'seats', bound: 'min', categories: road },
  cargoVolumeMin: { kind: 'number', value: 'cargoVolume', bound: 'min', categories: ['vans'] },
  payloadMin: { kind: 'number', value: 'payload', bound: 'min', categories: ['vans'] },
} as const satisfies Record<string,
  ({ kind: 'facet' } | { kind: 'number'; value: string; bound: 'min' | 'max' }) &
  { categories?: readonly VehicleCategory[] }
>

export type FilterKey = keyof typeof filters
export type FacetKey = { [K in FilterKey]: (typeof filters)[K]['kind'] extends 'facet' ? K : never }[FilterKey]
export type FilterValues = Partial<Record<FilterKey, string>>
export const filterKeys = Object.keys(filters) as FilterKey[]
export const sortOptions = ['recent', 'priceAsc', 'priceDesc', 'yearDesc', 'mileageAsc', 'hoursAsc'] as const
export type Sort = (typeof sortOptions)[number]
export type CatalogueMode = 'sales' | 'rental'
const rentalFilters = new Set<FilterKey>(['make', 'model', 'priceMin', 'priceMax', 'engine', 'transmission',
  'body', 'truckType', 'equipmentType', 'operatingWeightMax', 'seatsMin', 'cargoVolumeMin', 'payloadMin'])
const rentalOnly = new Set<FilterKey>(['seatsMin', 'cargoVolumeMin', 'payloadMin'])
export const filterRanges = [['priceMin', 'priceMax'], ['yearMin', 'yearMax']] as const

export interface CatalogueQuery {
  category?: VehicleCategory
  keyword: string
  sort: Sort
  page: number
  filters: FilterValues
}

export function visibleFilters(category?: VehicleCategory, mode: CatalogueMode = 'sales') {
  return filterKeys.filter((key) => {
    if (mode === 'rental' ? !rentalFilters.has(key) : rentalOnly.has(key)) return false
    if (mode === 'rental' && key === 'engine' && category) return true
    const filter = filters[key]
    return !('categories' in filter) || (category !== undefined && (filter.categories as readonly VehicleCategory[]).includes(category))
  })
}

export function visibleSorts(category?: VehicleCategory, mode: CatalogueMode = 'sales') {
  return sortOptions.filter((sort) => {
    if (mode === 'rental') return sort === 'recent' || sort === 'priceAsc' || sort === 'priceDesc'
    if (sort === 'hoursAsc') return category === 'equipment'
    if (sort === 'mileageAsc') return category !== undefined && category !== 'equipment'
    return true
  })
}

function safeInteger(raw: string | null) {
  if (!raw || !/^\d+$/.test(raw)) return undefined
  const value = Number(raw)
  return Number.isSafeInteger(value) ? value : undefined
}

export function parseCatalogueQuery(params: URLSearchParams, mode: CatalogueMode = 'sales',
  categories: readonly VehicleCategory[] = vehicleCategories): CatalogueQuery {
  const category = categories.find((value) => value === params.get('categorie'))
  const values: FilterValues = {}
  for (const key of visibleFilters(category, mode)) {
    const raw = params.get(key)?.trim().slice(0, 100)
    if (!raw) continue
    const numeric = key === 'cargoVolumeMin' && /^\d+(?:\.\d+)?$/.test(raw) && Number.isFinite(Number(raw))
      ? Number(raw) : filters[key].kind === 'number' ? safeInteger(raw) : undefined
    if (filters[key].kind === 'facet') values[key] = raw
    else if (numeric !== undefined) values[key] = String(numeric)
  }
  for (const [min, max] of filterRanges) {
    if (values[min] !== undefined && values[max] !== undefined && Number(values[min]) > Number(values[max])) {
      delete values[max]
    }
  }
  return {
    category,
    keyword: params.get('q')?.trim().slice(0, 120) ?? '',
    sort: visibleSorts(category, mode).find((value) => value === params.get('sort')) ?? 'recent',
    page: Math.max(1, safeInteger(params.get('page')) ?? 1),
    filters: values,
  }
}

export function catalogueParams(query: CatalogueQuery, mode: CatalogueMode = 'sales') {
  const params = new URLSearchParams()
  if (query.category) params.set('categorie', query.category)
  if (query.keyword) params.set('q', query.keyword)
  for (const key of visibleFilters(query.category, mode)) {
    const value = query.filters[key]
    if (value) params.set(key, value)
  }
  if (query.sort !== 'recent' && visibleSorts(query.category, mode).includes(query.sort)) params.set('sort', query.sort)
  if (query.page > 1) params.set('page', String(query.page))
  return params
}

export function filterLabelKey(key: FilterKey, mode: CatalogueMode) {
  return mode === 'rental' && (key === 'priceMin' || key === 'priceMax') ? `rental.${key}` : `salesCatalogue.filters.${key}`
}
