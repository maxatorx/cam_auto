import { ArrowDown, Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Breadcrumb } from '../../components/navigation/Breadcrumb'
import { Container } from '../../components/ui/Container'
import { FaqItems } from '../../components/ui/FaqItems'
import { ImageWithFallback } from '../../components/ui/MediaFrame'
import { publishedSales } from '../../services/salesCatalogue'
import { SalesVehicleCard } from '../Sales/SalesVehicleCard'
import '../../components/vehicles/catalogue-page.css'
import { company } from '../../config/company'
import { availableMedia } from '../../config/media'
import { useCurrentPage } from '../../routes/current'
import { ConsignmentForm, stepKeys, useConsignmentDraft } from './ConsignmentForm'
import './consignment.css'

const listings = publishedSales.filter((vehicle) => vehicle.channel === 'consignment' &&
  (vehicle.status === 'available' || vehicle.status === 'reserved'))

const formAnchor = '#consignment-form'

export default function Consignment() {
  const { t } = useTranslation()
  const { language } = useCurrentPage()
  const state = useConsignmentDraft()
  const copy = (key: string) => t(`consignment.${key}`)
  const photo = availableMedia('consignment')
  const mainAction = <a className="button button--primary consignment-gold" href={formAnchor}>
    {copy('action')}<ArrowDown aria-hidden="true" size={18} />
  </a>

  return <div className="consignment">
    <section className="consignment-hero" aria-labelledby="consignment-title">
      <Container>
        <Breadcrumb />
        <div className={`consignment-hero-grid${photo ? '' : ' consignment-hero-grid--text'}`}>
          <div className="consignment-hero-copy">
            <h1 id="consignment-title">{copy('hero.title')} <span>{copy('hero.emphasis')}</span></h1>
            <p className="consignment-lead">{copy('hero.description')}</p>
            {mainAction}
          </div>
          {photo && <div className="consignment-hero-media">
            <ImageWithFallback src={photo} ratio="4 / 3" label={copy('hero.alt')} />
          </div>}
        </div>
      </Container>
    </section>

    <section className="consignment-section" aria-labelledby="consignment-principle">
      <Container className="consignment-editorial">
        <div><h2 id="consignment-principle">{copy('principle.title')}</h2>
          <p className="consignment-lead">{copy('principle.description')}</p><p>{copy('principle.start')}</p>
        </div>
        <div className="consignment-benefits">
          <h3>{copy('benefits.title')}</h3>
          {[0, 1, 2].map((index) => <div key={index}>
            <h4>{copy(`benefits.items.${index}.0`)}</h4><p>{copy(`benefits.items.${index}.1`)}</p>
          </div>)}
        </div>
      </Container>
    </section>

    <section className="consignment-section consignment-journey" aria-labelledby="consignment-journey">
      <Container className="consignment-journey__layout">
        <h2 id="consignment-journey">{copy('journey.title')}</h2>
        <ol role="list" data-reveal="editorial">
          {[0, 1, 2, 3].map((index) => <li key={index}>
            <h3>{copy(`journey.steps.${index}.0`)}</h3><p>{copy(`journey.steps.${index}.1`)}</p>
          </li>)}
        </ol>
      </Container>
    </section>

    <section className="consignment-section consignment-form-section" id="consignment-form" tabIndex={-1} aria-labelledby="consignment-form-heading">
      <Container className="consignment-form-layout">
        <div className="consignment-form-editorial">
          <p className="consignment-form-eyebrow">{copy('form.eyebrow')}</p>
          <h2 id="consignment-form-heading">{copy('form.title')}</h2>
          <p>{copy('form.intro')}</p>
          <div className="consignment-form-tip">
            <p key={state.step}>{copy(`form.tips.${stepKeys[state.step]}`)}</p></div>
          <a className="consignment-phone" href={`tel:${company.phone.international}`}><Phone size={18} aria-hidden="true" />{company.phone.label}</a>
        </div>
        <ConsignmentForm language={language} state={state} />
      </Container>
    </section>

    {listings.length > 0 && <section className="consignment-section" aria-labelledby="consignment-listings">
      <Container>
        <h2 id="consignment-listings">{copy('listings')}</h2>
        <ul className="sales-vehicles">
          {listings.map((vehicle) => <li key={vehicle.id}>
            <SalesVehicleCard vehicle={vehicle} language={language} />
          </li>)}
        </ul>
      </Container>
    </section>}

    <section className="consignment-section" aria-labelledby="consignment-faq">
      <Container className="consignment-editorial consignment-faq">
        <h2 id="consignment-faq">{copy('faq.title')}</h2>
        <FaqItems items={Array.from({ length: 7 }, (_, index) => [copy(`faq.items.${index}.0`), copy(`faq.items.${index}.1`)])} />
      </Container>
    </section>

  </div>
}
