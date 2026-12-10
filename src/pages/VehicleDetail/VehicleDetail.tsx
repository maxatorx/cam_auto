import { useState } from 'react'
import { ArrowLeft, Phone } from 'lucide-react'
import { data, useLoaderData, useLocation, useNavigation, useRevalidator, type LoaderFunctionArgs } from 'react-router'
import { useTranslation } from 'react-i18next'
import { catalogueParams, parseCatalogueQuery } from '../../catalogue/filters'
import { rentalRateText } from '../../catalogue/rentalPricing'
import { detailItems } from '../../catalogue/vehicleDetails'
import { Breadcrumb } from '../../components/navigation/Breadcrumb'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Container } from '../../components/ui/Container'
import { TextLink } from '../../components/ui/TextLink'
import { EmptyState, PriceDisplay, SpecificationItem, StatusBadge } from '../../components/vehicles/Catalogue'
import { company } from '../../config/company'
import { rentalCategories } from '../../config/rental'
import { useCurrentPage } from '../../routes/current'
import { localePath } from '../../routes/paths'
import { fetchSaleVehicle, type SaleVehicleResult } from '../../services/saleVehicle'
import { fetchRentalVehicle, type RentalVehicleResult } from '../../services/rentalCatalogue'
import { ContactForm } from '../Contact/ContactForm'
import type { VehicleRequestContext } from '../Contact/contactRequest'
import { SalesVehicleCard } from '../Sales/SalesVehicleCard'
import { RentalCard } from '../Rental/RentalCard'
import { RentalTerms } from '../Rental/RentalTerms'
import { VehicleContent } from './VehicleContent'
import { VehicleGallery } from './VehicleGallery'
import { VehicleShare } from './VehicleShare'
import './vehicle-detail.css'

export async function vehicleLoader({ params, request }: LoaderFunctionArgs) {
  const result = await fetchSaleVehicle(params.slug ?? '', request.signal)
  return data(result, { status: result.status === 'ready' ? 200 : result.status === 'missing' ? 404 : 503 })
}

export async function rentalVehicleLoader({ params, request }: LoaderFunctionArgs) {
  const result = await fetchRentalVehicle(params.slug ?? '', request.signal)
  return data(result, { status: result.status === 'ready' ? 200 : result.status === 'missing' ? 404 : 503 })
}

export function VehicleDetail() {
  const result = useLoaderData<SaleVehicleResult | RentalVehicleResult>()
  const { language, page } = useCurrentPage()
  const { state } = useLocation()
  const { t } = useTranslation()
  const retry = useRevalidator()
  const navigation = useNavigation()
  const mode = page === 'rentalVehicle' ? 'rental' : 'sales'
  const catalogue = localePath(mode, language)
  const rawSearch = mode === 'rental' ? state?.rentalSearch : state?.salesSearch
  const saved = typeof rawSearch === 'string'
    ? catalogueParams(parseCatalogueQuery(new URLSearchParams(rawSearch), mode, mode === 'rental' ? rentalCategories : undefined), mode).toString() : ''
  const back = saved ? `${catalogue}?${saved}#sales-results` : catalogue

  if (result.status !== 'ready') {
    const missing = result.status === 'missing'
    const title = t(missing ? 'vehicleDetail.missing' : 'vehicleDetail.error')
    return <Container className="detail-page detail-page--empty">
      <Breadcrumb title={title} parentTo={back} />
      <h1 className="type-h1">{title}</h1>
      <p className="page-description">{t(missing ? (mode === 'rental' ? 'rental.missingDescription' : 'vehicleDetail.missingDescription') : 'vehicleDetail.errorDescription')}</p>
      <div className="detail-actions">
        <ButtonLink to={back}>{t('salesCatalogue.back')}</ButtonLink>
        {!missing && <Button variant="outline" loading={retry.state === 'loading'} onClick={() => void retry.revalidate()}>
          {t('salesCatalogue.retry')}
        </Button>}
      </div>
    </Container>
  }

  return <>
    {navigation.state === 'loading' && <p className="sr-only" role="status">{t('loading')}</p>}
    <PublishedVehicle key={'listing' in result ? result.listing.offer.id : result.vehicle.id} result={result} back={back} />
  </>
}

function PublishedVehicle({ result, back }: {
  result: Extract<SaleVehicleResult | RentalVehicleResult, { status: 'ready' }>; back: string
}) {
  const { t } = useTranslation()
  const { language } = useCurrentPage()
  const rental = 'listing' in result ? result : undefined
  const sale = 'vehicle' in result ? result.vehicle : undefined
  const vehicle = 'listing' in result ? result.listing.vehicle : result.vehicle
  const offer = rental?.listing.offer
  const { similar, demo } = result
  const [intent, setIntent] = useState<VehicleRequestContext['intent']>('interest')
  const title = `${vehicle.make} ${vehicle.model}`
  const summary = detailItems(vehicle, language, t, offer ? 'rental' : true)
  const canInquire = offer ? offer.status === 'published' : sale?.status === 'available' || sale?.status === 'reserved'
  const personalized = rental ? localePath('contact', language) + '?service=rental#contact-form-heading'
    : localePath('customSearch', language) + `?category=${vehicle.category}`
  const inquiry = sale && { id: sale.id, reference: sale.reference, slug: sale.slug, title, intent, demo }
  const rentalInquiry = offer && { offerId: offer.id, vehicleId: vehicle.id, reference: offer.reference,
    slug: offer.slug, title, minimumDays: offer.terms?.minimumDays, demo }
  const rate = offer?.pricing?.[0]
  const reference = offer?.reference ?? sale?.reference
  const category = t(vehicle.category === 'cars' ? 'homepage.categories.carsTitle' : `categories.${vehicle.category}`)

  return (
    <Container className="detail-page">
      <Breadcrumb title={title} parentTo={back} />
      <TextLink className="detail-back" to={back}><ArrowLeft size={17} aria-hidden="true" />{t('salesCatalogue.back')}</TextLink>
      <header className="detail-heading">
        <div>
          <p className="detail-category">{category}</p>
          <h1 className="type-h1">{title}</h1>
          {vehicle.trim && <p className="detail-trim">{vehicle.trim}</p>}
        </div>
        <div className="detail-heading__actions">
          <StatusBadge tone={sale?.status === 'available' ? 'success' : sale?.status === 'reserved' ? 'warning' : 'neutral'}>
            {offer ? t(`rental.status.${offer.status}`) : t(`salesCatalogue.status.${sale?.status}`)}
          </StatusBadge>
          <VehicleShare path={localePath(offer ? 'rentalVehicle' : 'saleVehicle', language, offer?.slug ?? sale?.slug)} title={title} />
        </div>
      </header>
      {demo && <p className="detail-demo">{t(offer ? 'rental.demoNotice' : 'salesCatalogue.demoNotice')}</p>}
      <div className="detail-overview">
        <VehicleGallery vehicle={vehicle} title={title} language={language} reserved={sale?.status === 'reserved'} />
        <aside className="detail-summary" aria-labelledby="vehicle-summary">
          <h2 className="type-h4" id="vehicle-summary">{t('vehicleDetail.summary')}</h2>
          {rate ? <PriceDisplay {...rentalRateText(rate, t)} /> :
            sale?.price !== undefined && sale.priceBasis !== 'onRequest' ? (
            <PriceDisplay amount={sale.price} suffix={sale.priceBasis && t(`vehicleDetail.price.${sale.priceBasis}`)} />
          ) : <p className="price">{t(offer ? 'rental.onRequest' : 'vehicleDetail.price.onRequest')}</p>}
          {reference && <p className="type-small">{t('vehicleDetail.reference')} · {reference}</p>}
          {offer && <p className="type-small">{t('rental.requestOnly')}</p>}
          {!!summary.length && <dl className="detail-summary__specs">
            {summary.map(({ key, label, value }) => <SpecificationItem key={key} label={label} value={value} />)}
          </dl>}
          {canInquire ? (
            <div className="detail-actions detail-actions--stack">
              <a className="button button--primary" href="#vehicle-inquiry" onClick={() => setIntent('interest')}>
                {t(offer ? 'rental.inquiryTitle' : 'vehicleDetail.interested')}
              </a>
              <a className="button button--outline" href={`tel:${company.phone.international}`}><Phone size={17} aria-hidden="true" />{t('vehicleDetail.call')}</a>
              {!offer && <a className="text-link detail-info" href="#vehicle-inquiry" onClick={() => setIntent('information')}>{t('vehicleDetail.information')}</a>}
            </div>
          ) : <ButtonLink to={personalized} variant="outline">{t(offer ? 'rental.inquiryTitle' : 'pages.customSearch.0')}</ButtonLink>}
        </aside>
      </div>
      {offer && <RentalTerms offer={offer} language={language} />}
      <VehicleContent vehicle={vehicle} language={language} />
      {canInquire && (
        <div className="detail-inquiry" id="vehicle-inquiry" tabIndex={-1}>
          <ContactForm vehicle={inquiry} rental={rentalInquiry} />
          <aside className="detail-export" aria-labelledby="detail-export-heading">
            <h2 className="type-h4" id="detail-export-heading">{t(offer ? 'rental.afterRequest' : 'homepage.hero.territory')}</h2>
            <p>{t(offer ? 'rental.steps.discuss.description' : 'vehicleDetail.exportDescription')}</p>
            {!offer && <>
              <a className="text-link detail-info" href="#vehicle-inquiry" onClick={() => setIntent('export')}>{t('vehicleDetail.export')}</a>
              <p className="type-small" role="status">{intent === 'export' && t('vehicleDetail.exportSelected')}</p>
            </>}
          </aside>
        </div>
      )}
      <section className="detail-section" aria-labelledby="detail-similar">
        <h2 className="type-h2" id="detail-similar">{t(offer ? 'rental.similar' : 'vehicleDetail.similar')}</h2>
        {similar.length ? (
          <ul className="detail-similar-grid">
            {similar.map((item) => 'offer' in item
              ? <li key={item.offer.id}><RentalCard listing={item} language={language} /></li>
              : <li key={item.id}><SalesVehicleCard vehicle={item} language={language} /></li>)}
          </ul>
        ) : <EmptyState title={t('vehicleDetail.noSimilar')} action={<ButtonLink to={back} variant="outline">{t('salesCatalogue.back')}</ButtonLink>} />}
      </section>
    </Container>
  )
}
