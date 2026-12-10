import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Minus, Plus } from 'lucide-react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { filterLabelKey, filters, filterRanges, visibleFilters, type CatalogueMode, type FacetKey, type FilterKey, type FilterValues } from '../../catalogue/filters'
import type { CatalogueResult } from '../../catalogue/search'
import { FormField, Input, Select } from '../forms/Controls'
import { Button, IconButton } from '../ui/Button'
import type { VehicleCategory } from '../../constants/vehicleCategories'

const rawFacets = ['make', 'model', 'engine', 'axles', 'euro'] as const

export function facetLabel(key: FilterKey, value: string, t: TFunction) {
  return filters[key].kind === 'number' || (rawFacets as readonly string[]).includes(key)
    ? value
    : t(`salesCatalogue.values.${value}`, { defaultValue: value })
}

export function CatalogueFilters({ mode, category, values, result, open, onClose, onApply, onReset }: {
  mode: CatalogueMode; category?: VehicleCategory; values: FilterValues
  result?: Pick<CatalogueResult, 'facets' | 'modelsByMake' | 'hasPrices'>; open: boolean
  onClose: () => void; onApply: (values: FilterValues) => void; onReset: () => void
}) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState(values)
  const [rangeError, setRangeError] = useState<FilterKey>()
  const [sidebarExpanded, setSidebarExpanded] = useState(true)
  const panel = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialog = panel.current
    if (!dialog) return
    const desktop = matchMedia('(min-width: 60rem)')
    function sync() {
      if (!dialog) return
      if (desktop.matches) {
        if (dialog.matches(':modal')) dialog.close()
        if (!dialog.open) dialog.setAttribute('open', '')
      } else {
        if (dialog.open && !dialog.matches(':modal')) dialog.removeAttribute('open')
        if (open && !dialog.open) dialog.showModal()
        if (!open && dialog.open) dialog.close()
      }
    }
    sync()
    desktop.addEventListener('change', sync)
    return () => desktop.removeEventListener('change', sync)
  }, [open])

  function update(key: FilterKey, value: string) {
    setRangeError(undefined)
    setDraft((current) => ({ ...current, [key]: value, ...(key === 'make' ? { model: undefined } : {}) }))
  }

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const invalid = filterRanges.find(([min, max]) => draft[min] && draft[max] && Number(draft[min]) > Number(draft[max]))
    if (invalid) {
      setRangeError(invalid[1])
      const field = event.currentTarget.elements.namedItem(invalid[1])
      if (field instanceof HTMLElement) field.focus()
      return
    }
    onApply(draft)
  }

  function field(key: FilterKey) {
    const definition = filters[key]
    const value = draft[key] ?? ''
    if (definition.kind === 'number') {
      if (mode === 'rental' && (key === 'priceMin' || key === 'priceMax') && !result?.hasPrices && !value) return null
      return <FormField key={key} label={t(filterLabelKey(key, mode))}
        error={rangeError === key ? t('salesCatalogue.rangeError') : undefined}>
        {(props) => <Input {...props} type="number" inputMode={key === 'cargoVolumeMin' ? 'decimal' : 'numeric'} name={key} value={value}
          min={0} step={key === 'cargoVolumeMin' ? 'any' : 1} onChange={(event) => update(key, event.currentTarget.value)} />}
      </FormField>
    }
    const models = result?.modelsByMake ?? {}
    const options = key === 'model' && draft.make
      ? (Object.hasOwn(models, draft.make) ? models[draft.make] : [])
      : (result?.facets[key as FacetKey] ?? [])
    if (key === 'condition' && !options.length && !value) return null
    const choices = value && !options.includes(value) ? [...options, value] : options
    return <div key={key} className="sales-field--wide">
      <FormField label={t(`salesCatalogue.filters.${key}`)}>
        {(props) => <Select {...props} name={key} value={value} disabled={!choices.length}
          onChange={(event) => update(key, event.currentTarget.value)}>
          <option value="">{t('salesCatalogue.any')}</option>
          {choices.map((choice) => <option key={choice} value={choice}>{facetLabel(key, choice, t)}</option>)}
        </Select>}
      </FormField>
    </div>
  }

  const keys = visibleFilters(category, mode)
  const common = keys.filter((key) => !('categories' in filters[key]))
  const technical = keys.filter((key) => 'categories' in filters[key])

  return (
    <dialog ref={panel} id="sales-filters" aria-labelledby="sales-filters-heading"
      className="sales-filters motion-dialog" onCancel={(event) => {
        event.preventDefault()
        if (panel.current?.matches(':modal')) onClose()
      }}>
      <div className="sales-filters__heading">
        <h2 className="type-h4" id="sales-filters-heading">
          <span className="sales-filters__mobile-title">{t('salesCatalogue.filtersTitle')}</span>
          <button type="button" className="sales-filters__disclosure" aria-expanded={sidebarExpanded}
            aria-controls="sales-filters-form" onClick={() => setSidebarExpanded(!sidebarExpanded)}>
            {t('salesCatalogue.filtersTitle')}{sidebarExpanded ? <Minus size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
          </button>
        </h2>
        <IconButton className="sales-mobile-only" autoFocus variant="ghost" label={t('salesCatalogue.closeFilters')} onClick={onClose}>
          <Minus size={19} aria-hidden="true" />
        </IconButton>
      </div>
      <form id="sales-filters-form" data-sidebar-expanded={sidebarExpanded} onSubmit={apply}>
        <div className="sales-fields">{common.map(field)}</div>
        {!!technical.length && (
          <fieldset className="sales-filter-specs">
            <legend className="type-label">{t('salesCatalogue.technical')}</legend>
            <div className="sales-fields">{technical.map(field)}</div>
          </fieldset>
        )}
        <div className="sales-filter-actions">
          <Button type="submit">{t('salesCatalogue.apply')}</Button>
          <Button variant="ghost" onClick={onReset}>{t('salesCatalogue.reset')}</Button>
        </div>
      </form>
    </dialog>
  )
}
