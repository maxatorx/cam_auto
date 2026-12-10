import { useEffect, useState, type ReactNode } from 'react'
import { Mail } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { BrandLink } from '../../components/layout/BrandLink'
import { Checkbox, FileUpload, FormField, Input, RadioGroup, Select, Textarea } from '../../components/forms/Controls'
import { Button, buttonVariants, IconButton } from '../../components/ui/Button'
import { CallToAction } from '../../components/ui/CallToAction'
import { Container } from '../../components/ui/Container'
import { ImageGallery } from '../../components/ui/ImageGallery'
import { ImageWithFallback, VideoPlaceholder } from '../../components/ui/MediaFrame'
import { PageHeading } from '../../components/ui/PageHeading'
import { Section } from '../../components/ui/Section'
import { SectionHeading } from '../../components/ui/SectionHeading'
import { TextLink } from '../../components/ui/TextLink'
import { CategoryCard, EmptyState, FilterButton, Pagination, Skeleton, StatusBadge, VehicleCard } from '../../components/vehicles/Catalogue'
import { vehicleCategories } from '../../constants/vehicleCategories'
import './design-system.css'

const palette = [
  ['Primary', 'primary'], ['Primary foreground', 'primary-foreground'], ['Secondary', 'secondary'],
  ['Accent', 'accent'], ['Background', 'background'], ['Surface', 'surface'], ['Foreground', 'foreground'],
  ['Muted', 'muted'], ['Border', 'border'], ['Success', 'success'], ['Warning', 'warning'], ['Error', 'error'],
] as const

const typography = [
  ['Display', 'display', 'L’automobile, et bien au-delà.'], ['H1', 'h1', 'Recherche personnalisée'],
  ['H2', 'h2', 'Catégories de véhicules'], ['H3', 'h3', 'Informations techniques'],
  ['H4', 'h4', 'Caractéristiques'], ['H5', 'h5', 'Motorisation'], ['H6', 'h6', 'Transmission'],
  ['Introduction', 'lead', 'Une recherche adaptée au véhicule dont vous avez besoin.'],
  ['Texte courant', 'body', 'Les composants s’adaptent à chaque catégorie de véhicule.'],
  ['Texte secondaire', 'small', 'Information secondaire'], ['Label', 'label', 'Catégorie du véhicule'],
  ['Légende', 'caption', 'Illustration de démonstration'], ['Donnée technique', 'data', '2 000 kg'],
  ['Prix', 'price', '12 000 € · démonstration'],
] as const

const sections = [
  ['palette', 'Palette'], ['typographie', 'Typographie'], ['actions', 'Actions'],
  ['formulaires', 'Formulaires'], ['catalogue', 'Catalogue'], ['medias', 'Médias'],
  ['espacements', 'Espacements'],
] as const

function Showcase({ index, children }: { index: number; children: ReactNode }) {
  const [id, label] = sections[index]
  return (
    <Section className="ds-section" id={id} aria-labelledby={`${id}-heading`}>
      <SectionHeading id={`${id}-heading`}>{label}</SectionHeading>
      {children}
    </Section>
  )
}

export default function DesignSystem() {
  const { t } = useTranslation()
  const [filters, setFilters] = useState(false)
  const [search] = useSearchParams()
  const currentPage = search.get('page') === '2' ? 2 : 1

  useEffect(() => {
    document.title = 'Design System | CAM AUTO'
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex'
    document.head.append(robots)
    return () => robots.remove()
  }, [])

  return (
    <div className="design-system" lang="fr">
      <a className="skip-link" href="#ds-main">Aller au contenu</a>
      <header className="ds-header">
        <Container>
          <BrandLink language="fr" />
          <span>Prévisualisation locale</span>
        </Container>
      </header>
      <main id="ds-main" tabIndex={-1}>
        <section className="ds-hero" aria-labelledby="ds-heading">
          <Container className="ds-hero-grid">
            <div>
              <p className="hero-territory">Identité visuelle</p>
              <PageHeading id="ds-heading" title="Design System"
                description="Bibliothèque de composants CAM AUTO. Les véhicules, tarifs et états ci-dessous sont des exemples de démonstration." />
            </div>
            <div className="ds-color-blocks" aria-hidden="true"><span /><span /><span /></div>
          </Container>
        </section>
        <nav className="ds-index" aria-label="Sommaire du Design System">
          <Container><ul>{sections.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ul></Container>
        </nav>

        <Showcase index={0}>
          <ul className="ds-palette">{palette.map(([label, token]) => (
            <li key={token}><span className="ds-swatch" style={{ backgroundColor: `var(--theme-${token})` }} />
              <span className="ds-swatch-label"><strong>{label}</strong><code>--color-{token}</code></span>
            </li>
          ))}</ul>
        </Showcase>
        <Showcase index={1}>
          <dl className="ds-type-list">{typography.map(([label, role, example]) => (
            <div key={role}><dt>{label}</dt><dd className={role === 'price' ? 'price' : `type-${role}`}>{example}</dd></div>
          ))}</dl>
        </Showcase>
        <Showcase index={2}>
          <div className="ds-flow">
            <div className="ds-row">
              {buttonVariants.map((variant) => <Button key={variant} variant={variant}>{variant}</Button>)}
              <Button disabled>Désactivé</Button>
              <Button loading>Chargement</Button>
              <IconButton label="Contacter CAM AUTO" variant="outline"><Mail size={18} aria-hidden="true" /></IconButton>
              <TextLink to="/">Lien texte</TextLink>
            </div>
            <CallToAction heading="Parlons de votre projet" description="Exemple d’appel à l’action."
              label="Nous contacter" to="/contact" />
          </div>
        </Showcase>
        <Showcase index={3}>
          <div className="ds-form-grid">
            <FormField label="Nom" hint="Exemple de champ standard.">{(props) => <Input {...props} autoComplete="name" />}</FormField>
            <FormField label="Adresse électronique" error="Saisissez une adresse électronique valide.">
              {(props) => <Input {...props} type="email" defaultValue="adresse-invalide" />}
            </FormField>
            <FormField label="Référence" success="Format de référence valide.">
              {(props) => <Input {...props} defaultValue="DEMO-01" />}
            </FormField>
            <FormField label="Champ désactivé">{(props) => <Input {...props} disabled />}</FormField>
            <FormField label="Catégorie">{(props) => <Select {...props} defaultValue="">
              <option value="" disabled>Choisir une catégorie</option>
              {vehicleCategories.map((category) => <option key={category} value={category}>{t(`categories.${category}`)}</option>)}
            </Select>}</FormField>
            <FormField label="Pièce jointe" hint="Sélection locale de démonstration.">{(props) => <FileUpload {...props} />}</FormField>
            <FormField label="Message">{(props) => <Textarea {...props} rows={3} />}</FormField>
            <div className="field">
              <RadioGroup legend="Type de recherche" name="demo-service" defaultValue="vente"
                options={[{ value: 'vente', label: 'Achat' }, { value: 'location', label: 'Location' }]} />
              <Checkbox label="Option de démonstration" />
              <Checkbox label="Option désactivée" disabled />
            </div>
          </div>
        </Showcase>
        <Showcase index={4}>
          <div className="ds-flow">
            <div className="ds-row">
              <FilterButton label="Filtres" pressed={filters} onClick={() => setFilters(!filters)} />
              <StatusBadge>Information</StatusBadge><StatusBadge tone="success">Disponible · démo</StatusBadge>
              <StatusBadge tone="warning">En attente</StatusBadge><StatusBadge tone="error">Indisponible</StatusBadge>
            </div>
            <ul className="card-grid">{vehicleCategories.map((category) => <li key={category}><CategoryCard category={category} /></li>)}</ul>
            <div className="ds-cards">
              <VehicleCard category="vans" title="Utilitaire de démonstration" price={{ amount: 12000 }}
                status={<StatusBadge>Démo</StatusBadge>}
                specifications={[{ label: 'Transmission', value: 'Manuelle' }, { label: 'Kilométrage', value: '42 000 km' }]} />
              <VehicleCard category="equipment" title="Engin de démonstration" price={{ amount: 150, suffix: '/ jour' }}
                status={<StatusBadge tone="success">Démo</StatusBadge>}
                specifications={[{ label: 'Masse', value: '2 000 kg' }, { label: 'Usage', value: 'Travaux publics' }]} />
              <div className="ds-loading">
                <Skeleton ratio="4 / 3" /><Skeleton /><Skeleton />
                <p className="type-small">Aperçu de l’état de chargement</p>
              </div>
            </div>
            <Pagination current={currentPage} previous={currentPage === 2 ? '?page=1#catalogue' : undefined}
              next={currentPage === 1 ? '?page=2#catalogue' : undefined} />
            <EmptyState title="Aucun véhicule à afficher" description="Exemple d’état vide après une recherche." />
          </div>
        </Showcase>
        <Showcase index={5}>
          <div className="ds-media">
            <ImageWithFallback ratio="16 / 9" label="" />
            <VideoPlaceholder />
          </div>
          <h3 className="type-h3 ds-gallery-title">Galerie simple</h3>
          <ImageGallery label="Galerie de démonstration" images={[{ alt: '' }, { alt: '' }, { alt: '' }]} />
        </Showcase>
        <Showcase index={6}>
          <dl className="ds-spacing">{Array.from({ length: 7 }, (_, index) => {
            const token = `--space-${index + 1}`
            return <div key={token}><dt><code>{token}</code></dt><dd><span style={{ width: `var(${token})` }} /></dd></div>
          })}</dl>
          <div className="ds-row ds-geometry">
            <span>Rayon 4 px</span><span>Rayon 8 px</span><span>Ombre légère</span>
          </div>
        </Showcase>
      </main>
    </div>
  )
}
