import { categoryIcons } from './categoryIcons'
import { useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { LayoutGrid, Plus, Search, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { catalogueParams, filterKeys, filterLabelKey, parseCatalogueQuery, visibleSorts, type CatalogueMode, type CatalogueQuery, type FilterKey, type Sort } from '../../catalogue/filters'
import { FormField, Input, Select } from '../forms/Controls'
import { PageIntro } from '../layout/PageIntro'
import { catalogueDemoEnabled } from '../../services/salesCatalogue'
import { Button, ButtonLink } from '../ui/Button'
import { Container } from '../ui/Container'
import { TextLink } from '../ui/TextLink'
import { EmptyState, Pagination, Skeleton } from './Catalogue'
import { vehicleCategories, type VehicleCategory } from '../../constants/vehicleCategories'
import { useCurrentPage } from '../../routes/current'
import { localePath, type Language } from '../../routes/paths'
import { CatalogueFilters, facetLabel } from './CatalogueFilters'
import { useCatalogue, type CatalogueFetcher } from './useCatalogue'
import './catalogue-page.css'


export function CataloguePage<T>({ mode, fetchCatalogue, categories = vehicleCategories, itemKey, renderCard, children }: {
  mode: CatalogueMode; fetchCatalogue: CatalogueFetcher<T>; categories?: readonly VehicleCategory[]
  itemKey: (item: T) => string; renderCard: (item: T, language: Language) => ReactNode; children?: ReactNode
}) {
  const [params, setParams] = useSearchParams()
  const { t } = useTranslation()
  const { language } = useCurrentPage()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [filterVersion, setFilterVersion] = useState(0)
  const filterToggle = useRef<HTMLButtonElement>(null)
  const resultsHeading = useRef<HTMLHeadingElement>(null)
  const query = useMemo(() => parseCatalogueQuery(params, mode, categories), [params, mode, categories])
  const request = useCatalogue(fetchCatalogue, query, language, attempt)
  const result = request.status === 'ready' ? request.result : undefined
  const rental = mode === 'rental'
  const sales = localePath(mode, language)
  const personalized = rental ? localePath('contact', language) + '?service=rental#contact-form-heading'
    : localePath('customSearch', language) + (query.category ? `?category=${query.category}` : '')
  const actionLabel = t(rental ? 'rental.inquiryTitle' : 'pages.customSearch.0')
  const active = filterKeys.flatMap((key) => {
    const value = query.filters[key]
    return value ? [{ key, value }] : []
  })
  const hasCriteria = !!query.keyword || active.length > 0
  const categoryLabel = (category: CatalogueQuery['category']) => category === 'cars'
    ? t('homepage.categories.carsTitle')
    : category ? t(`categories.${category}`) : t('salesCatalogue.allVehicles')

  const apply = (changes: Partial<CatalogueQuery>) => {
    const next = catalogueParams({ ...query, page: 1, ...changes }, mode)
    if (next.toString() !== params.toString()) setParams(next, { preventScrollReset: true })
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const keyword = String(new FormData(event.currentTarget).get('keyword') ?? '').trim().slice(0, 120)
    apply({ keyword })
  }

  function reset() {
    apply({ keyword: '', filters: {} })
    setFilterVersion((version) => version + 1)
  }

  function remove(key: FilterKey) {
    const filters = { ...query.filters }
    delete filters[key]
    if (key === 'make') delete filters.model
    resultsHeading.current?.focus({ preventScroll: true })
    apply({ filters })
  }

  function closeFilters() {
    if (!filtersOpen) return
    setFiltersOpen(false)
    requestAnimationFrame(() => filterToggle.current?.focus({ preventScroll: true }))
  }

  function link(next: CatalogueQuery, anchor = '') {
    const search = catalogueParams(next, mode).toString()
    return sales + (search ? `?${search}` : '') + anchor
  }

  return (
    <div className={`sales-catalogue${rental ? ' rental-catalogue' : ''}`}>
      <PageIntro title={rental ? t('rental.heading') : undefined}>
        <div className={`sales-intro__action${rental ? ' sales-intro__action--rental' : ''}`}>
          {rental && <a className="button button--primary" href="#sales-results">{t('rental.browse')}</a>}
          <TextLink to={personalized}>{actionLabel}</TextLink>
        </div>
      </PageIntro>

      <Container className="sales-content">
        <nav className="sales-category-nav" aria-label={t('categoriesTitle')}>
          <ul>
            {[undefined, ...categories].map((category) => {
              const Icon = category ? categoryIcons[category] : LayoutGrid
              const isSelected = query.category === category
              return <li key={category ?? 'all'}>
                <Link to={link(isSelected ? query : { ...query, category, filters: { ...query.filters, make: undefined, model: undefined }, page: 1 })}
                  preventScrollReset aria-current={isSelected ? 'true' : undefined}>
                  <Icon size={24} strokeWidth={1.6} aria-hidden="true" />
                  <span>{categoryLabel(category)}</span>
                </Link>
              </li>
            })}
          </ul>
        </nav>


        <div className="sales-toolbar">
          <form onSubmit={search} role="search" aria-label={t('salesCatalogue.keyword')}>
            <FormField label={t('salesCatalogue.keyword')}>
              {(props) => <Input {...props} key={JSON.stringify([query.keyword, filterVersion])} type="search" name="keyword"
                defaultValue={query.keyword} maxLength={120} placeholder={t('salesCatalogue.keywordPlaceholder')} />}
            </FormField>
            <Button type="submit"><Search size={17} aria-hidden="true" />{t('salesCatalogue.search')}</Button>
          </form>
          <FormField label={t('salesCatalogue.sortTitle')}>
            {(props) => <Select {...props} value={query.sort} onChange={(event) => apply({ sort: event.currentTarget.value as Sort })}>
              {visibleSorts(query.category, mode).map((sort) => <option key={sort} value={sort}
                disabled={rental && result?.hasPrices === false && sort !== 'recent' && sort !== query.sort}>
                {t(rental && (sort === 'priceAsc' || sort === 'priceDesc') ? `rental.${sort}` : `salesCatalogue.sort.${sort}`)}
              </option>)}
            </Select>}
          </FormField>
        </div>

        <div className="sales-layout">
          <Button className="sales-mobile-only sales-filter-toggle" variant="outline" ref={filterToggle}
            aria-haspopup="dialog" aria-expanded={filtersOpen} aria-controls="sales-filters" onClick={() => setFiltersOpen(true)}>
            {t('salesCatalogue.filtersTitle')}<Plus size={17} aria-hidden="true" />
          </Button>

          <CatalogueFilters key={JSON.stringify([query.category, query.filters, filterVersion])}
            mode={mode} category={query.category} values={query.filters} result={result} open={filtersOpen}
            onClose={closeFilters} onReset={reset} onApply={(values) => {
              const clean = parseCatalogueQuery(catalogueParams({ ...query, filters: values, page: 1 }, mode), mode, categories)
              apply({ filters: clean.filters })
              closeFilters()
            }} />

          <section className="sales-results" id="sales-results" aria-labelledby="sales-results-heading">
            <h2 className="type-h3" id="sales-results-heading" ref={resultsHeading} tabIndex={-1}>{categoryLabel(query.category)}</h2>
            <p className="type-small sales-count" role="status">
              {result ? t('salesCatalogue.resultCount', { count: result.total }) : request.status === 'loading' ? t('loading') : ''}
            </p>
            {hasCriteria && <ul className="sales-chips" aria-label={t('salesCatalogue.activeFilters')}>
              {query.keyword && <li><Button variant="outline" onClick={() => {
                resultsHeading.current?.focus({ preventScroll: true })
                apply({ keyword: '' })
              }}
                aria-label={t('salesCatalogue.remove', { label: t('salesCatalogue.keyword') })}>
                {query.keyword}<X size={14} aria-hidden="true" />
              </Button></li>}
              {active.map(({ key, value }) => {
                const label = t(filterLabelKey(key, mode))
                return <li key={key}><Button variant="outline" onClick={() => remove(key)}
                  aria-label={t('salesCatalogue.remove', { label: `${label} · ${facetLabel(key, value, t)}` })}>
                  {label} · {facetLabel(key, value, t)}<X size={14} aria-hidden="true" />
                </Button></li>
              })}
            </ul>}
            {request.status === 'loading' && <div className="sales-vehicles" aria-hidden="true">
              {Array.from({ length: 3 }, (_, index) => <Skeleton key={index} ratio="4 / 3" />)}
            </div>}
            {catalogueDemoEnabled && <p role="note">{t(rental ? 'rental.demoNotice' : 'salesCatalogue.demoNotice')}</p>}
            {request.status === 'error' && <EmptyState title={t('salesCatalogue.error')}
              action={<Button onClick={() => setAttempt((value) => value + 1)}>{t('salesCatalogue.retry')}</Button>} />}
            {result && !result.total && <EmptyState
              title={t(hasCriteria ? 'salesCatalogue.noMatch' : rental ? 'rentalAvailability.empty' : 'salesCatalogue.noStock')}
              description={t(rental ? 'rental.ctaDescription' : 'salesCatalogue.emptyDescription')}
              action={<div className="sales-filter-actions">
                <ButtonLink to={personalized}>{actionLabel}</ButtonLink>
                {hasCriteria && <Button variant="outline" onClick={reset}>{t('salesCatalogue.reset')}</Button>}
              </div>} />}
            {!!result?.items.length && <>
              <ul className="sales-vehicles sales-vehicles--results">
                {result.items.map((item) => <li key={itemKey(item)} data-reveal="vehicle">{renderCard(item, language)}</li>)}
              </ul>
              {result.pages > 1 && <Pagination current={result.page}
                previous={result.page > 1 ? link({ ...query, page: result.page - 1 }, '#sales-results') : undefined}
                next={result.page < result.pages ? link({ ...query, page: result.page + 1 }, '#sales-results') : undefined} />}
            </>}
          </section>
        </div>
        {children}
      </Container>
    </div>
  )
}

