import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { catalogueParams, type CatalogueMode } from '../../catalogue/filters'
import { Select } from '../../components/forms/Controls'
import { Button } from '../../components/ui/Button'
import { TextLink } from '../../components/ui/TextLink'
import { rentalCategories } from '../../config/rental'
import { vehicleCategories, type VehicleCategory } from '../../constants/vehicleCategories'
import { localePath, type Language } from '../../routes/paths'

const modes = ['sales', 'rental'] as const

export function QuickVehicleSearch({ language }: { language: Language }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [mode, setMode] = useState<CatalogueMode>('sales')
  const [category, setCategory] = useState<VehicleCategory>()
  const categories = mode === 'rental' ? rentalCategories : vehicleCategories

  return (
    <section id="quick-vehicle-search" className="home-quick-search" aria-labelledby="quick-search-title" tabIndex={-1}>
        <div className="home-quick-search__intro">
          <h2 id="quick-search-title">{t('homepage.quickSearch.title')}</h2>
          <TextLink to={{ pathname: localePath('customSearch', language), search: category ? new URLSearchParams({ category }).toString() : '' }}>
            {t('pages.customSearch.0')}
          </TextLink>
        </div>
        <form className="home-quick-search__form" onSubmit={(event) => {
          event.preventDefault()
          const search = catalogueParams({ category, keyword: '', filters: {}, sort: 'recent', page: 1 }, mode)
          void navigate({ pathname: localePath(mode, language), search: search.toString() })
        }}>
          <fieldset>
            <legend>{t('homepage.quickSearch.purpose')}</legend>
            <div className="home-quick-search__modes">
              {modes.map((option) => (
                <label key={option}>
                  <input className="sr-only" type="radio" name="quick-search-mode" value={option} checked={mode === option} onChange={() => {
                    setMode(option)
                    if (option === 'rental' && category && !rentalCategories.includes(category)) setCategory(undefined)
                  }} />
                  {t(`homepage.quickSearch.${option}`)}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="home-quick-search__category">
            <label htmlFor="quick-search-category">{t('homepage.quickSearch.category')}</label>
            <Select id="quick-search-category" value={category ?? ''} onChange={(event) =>
              setCategory(categories.find((value) => value === event.target.value))}>
              <option value="">{t('salesCatalogue.allVehicles')}</option>
              {categories.map((value) => <option key={value} value={value}>{t(value === 'cars' ? 'homepage.categories.carsTitle' : `categories.${value}`)}</option>)}
            </Select>
          </div>
          <Button type="submit" className="home-button--gold">{t('homepage.quickSearch.submit')}</Button>
        </form>
    </section>
  )
}
