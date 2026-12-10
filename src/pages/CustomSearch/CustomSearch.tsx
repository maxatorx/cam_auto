import { ArrowDown, ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { Breadcrumb } from '../../components/navigation/Breadcrumb'
import { Container } from '../../components/ui/Container'
import { FaqItems } from '../../components/ui/FaqItems'
import { ImageWithFallback } from '../../components/ui/MediaFrame'
import { TextLink } from '../../components/ui/TextLink'
import { availableMedia } from '../../config/media'
import { searchCategories } from '../../config/vehicleSearch'
import { useCurrentPage } from '../../routes/current'
import { localePath } from '../../routes/paths'
import { SearchForm, useSearchDraft } from './SearchForm'
import './custom-search.css'

const formAnchor = '#search-form'

export default function CustomSearch() {
  const { t } = useTranslation()
  const { language } = useCurrentPage()
  const [params] = useSearchParams()
  const state = useSearchDraft(searchCategories.find((category) => category === params.get('category')) ?? '')
  const copy = (key: string) => t(`vehicleSearch.${key}`)
  const cataloguePhoto = availableMedia('customSearchCatalogue')
  const action = <a className="button button--primary search-gold" href={formAnchor}>{copy('action')}<ArrowDown size={18} aria-hidden="true" /></a>

  return <div className="custom-search">
    <section className="search-hero" aria-labelledby="search-title">
      <Container>
        <Breadcrumb />
        <div className="search-hero-grid">
          <div className="search-hero-copy">
            <h1 id="search-title">{copy('hero.title')} <span>{copy('hero.emphasis')}</span></h1>
            <p className="search-lead">{copy('hero.description')}</p>
            {action}
          </div>
          {availableMedia('customSearch') ? <div className="search-hero-media"><ImageWithFallback ratio="5 / 4" src={availableMedia('customSearch')} label={copy('hero.alt')} /></div>
            : <div className="search-hero-context"><h2>{copy('service.title')}</h2><p>{copy('service.description')}</p></div>}
        </div>
      </Container>
    </section>

    <section className="search-section search-form-section" id="search-form" tabIndex={-1} aria-labelledby="search-form-title">
      <Container className="search-form-layout">
        <div><h2 id="search-form-title">{copy('form.title')}</h2><p>{copy('form.intro')}</p><p>{copy('service.next')}</p>
          <TextLink className="search-form-contact" to={localePath('contact', language) + '?service=search'}>{t('contactAction')}</TextLink>
        </div>
        <SearchForm language={language} state={state} />
      </Container>
    </section>

    <section className="search-section search-journey" aria-labelledby="search-journey-title">
      <Container>
        <h2 id="search-journey-title">{copy('journey.title')}</h2>
        <ol role="list" data-reveal="editorial">{[0, 1, 2].map((index) => <li key={index}>
          <h3>{copy(`journey.steps.${index}.0`)}</h3><p>{copy(`journey.steps.${index}.1`)}</p>
        </li>)}</ol>
      </Container>
    </section>

    <section className="search-section search-catalogue" aria-labelledby="search-catalogue-title">
      <Container className={`search-catalogue__layout${cataloguePhoto ? ' search-catalogue__layout--photo' : ''}`}>
        <h2 id="search-catalogue-title">{copy('catalogue.title')}</h2>
        <div className="search-catalogue__copy">
          <p>{copy('catalogue.description')}</p>
          <TextLink className="search-catalogue__link" to={localePath('sales', language)}>
            {copy('catalogue.action')}<ArrowRight size={20} aria-hidden="true" />
          </TextLink>
        </div>
        {cataloguePhoto && <div className="search-catalogue__photo" data-reveal="media">
          <ImageWithFallback src={cataloguePhoto} ratio="16 / 10" label="" loading="lazy" />
        </div>}
      </Container>
    </section>

    <section className="search-section search-faq" aria-labelledby="search-faq-title">
      <Container className="search-editorial"><h2 id="search-faq-title">{copy('faq.title')}</h2>
        <FaqItems items={Array.from({ length: 8 }, (_, index) => [copy(`faq.items.${index}.0`), copy(`faq.items.${index}.1`)])} />
      </Container>
    </section>

  </div>
}
