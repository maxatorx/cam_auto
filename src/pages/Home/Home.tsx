import { ClipboardList, KeyRound, Repeat2, Search } from 'lucide-react'
import type { ComponentProps, CSSProperties } from 'react'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Container } from '../../components/ui/Container'
import { ImageWithFallback } from '../../components/ui/MediaFrame'
import { PageHeading } from '../../components/ui/PageHeading'
import { SectionHeading } from '../../components/ui/SectionHeading'
import { TextLink } from '../../components/ui/TextLink'
import { VehicleCard } from '../../components/vehicles/Catalogue'
import { availableMedia, homeCompanyMedia } from '../../config/media'
import { useCurrentPage } from '../../routes/current'
import { localePath, servicePages } from '../../routes/paths'
import { HeroMedia } from './HeroMedia'
import { QuickVehicleSearch } from './QuickVehicleSearch'
import { VehicleShowcase } from './VehicleShowcase'
import './home.css'

const serviceIcons = { sales: Repeat2, rental: KeyRound, consignment: ClipboardList, customSearch: Search }


function LatestVehicles({ vehicles = [], catalogue }: {
  vehicles?: readonly (ComponentProps<typeof VehicleCard> & { id: string })[]
  catalogue: string
}) {
  const { t } = useTranslation()
  if (!vehicles.length) return null
  return (
    <section className="home-section home-latest" aria-labelledby="latest-heading">
      <Container>
        <div className="home-section__heading">
          <SectionHeading id="latest-heading">{t('homepage.latest.title')}</SectionHeading>
          <TextLink to={catalogue}>{t('homepage.latest.catalogue')}</TextLink>
        </div>
      <ul className="home-latest__grid">
          {vehicles.map(({ id, ...vehicle }) => <li key={id}><VehicleCard {...vehicle} actionLabel={t('homepage.latest.view')} /></li>)}
      </ul>
      </Container>
    </section>
  )
}

export default function Home() {
  const { t } = useTranslation()
  const { language } = useCurrentPage()
  const sales = localePath('sales', language)
  const companyPhoto = availableMedia(homeCompanyMedia.image)

  return (
    <div className="home">
      <section id="home-hero" className="home-hero" aria-labelledby="home-heading">
        <HeroMedia />
        <Container className="home-hero__content">
          <div className="home-hero__copy">
            <div className="home-hero__logo">
              <ImageWithFallback src={availableMedia('logo')} ratio="520 / 296" label="CAM AUTO" fit="contain" fallback="CAM AUTO" />
            </div>
            <PageHeading id="home-heading" display
              title={<>{t('homepage.hero.titleLead')}{' '}<span className="home-hero__title-line">{t('homepage.hero.titleAccent')}</span></>}
              description={t('homepage.hero.description')} />
            <div className="home-actions">
              <a className="home-hero__services" href="#services-heading">{t('homepage.hero.services')}</a>
            </div>
          </div>
          <QuickVehicleSearch language={language} />
        </Container>
      </section>

      <section className="home-section home-services" aria-labelledby="services-heading">
        <Container>
          <SectionHeading id="services-heading">{t('services')}</SectionHeading>
          <ul className="home-service-list" role="list">
            {servicePages.map((page) => {
              const Icon = serviceIcons[page]
              return <li key={page} className="home-service">
                <span className="home-service__icon" aria-hidden="true"><Icon size={24} strokeWidth={1.7} /></span>
                <h3>{t(`pages.${page}.0`)}</h3>
                <p>{t(`homepage.services.${page}`)}</p>
                <Link className="home-service__action" to={localePath(page, language)}>
                  {t(`homepage.services.actions.${page}`)}
                </Link>
              </li>
            })}
          </ul>
        </Container>
      </section>

      <VehicleShowcase catalogue={sales} />

      <LatestVehicles catalogue={sales} />

      <section className="home-section home-about" aria-labelledby="home-about-heading">
        <Container className="home-about__layout">
          <div className="home-about__copy" data-reveal="portrait-copy">
            <SectionHeading id="home-about-heading">{t('homepage.about.title')}</SectionHeading>
            <p>{t('homepage.about.description')}</p>
          </div>
          <div className="home-about__image" aria-hidden={!companyPhoto || undefined} data-reveal={companyPhoto ? 'portrait-image' : undefined}
            style={{
              '--company-position-desktop': homeCompanyMedia.desktopPosition,
              '--company-position-mobile': homeCompanyMedia.mobilePosition,
            } as CSSProperties}>
            <ImageWithFallback src={companyPhoto} ratio="3 / 2" label={t('homepage.about.image')} loading="lazy"
              fallback={<span className="media-frame__placeholder" aria-hidden="true" />} />
          </div>
        </Container>
      </section>

    </div>
  )
}
