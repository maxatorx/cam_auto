import { copy } from '../locales/copy.ts'
import { mediaPaths } from '../config/media.ts'
import type { Vehicle, VehicleProfile } from '../types/vehicle.ts'
import type { SaleVehicleResult } from '../services/saleVehicle.ts'
import type { RentalVehicleResult } from '../services/rentalCatalogue.ts'
import type { RentalOffer } from '../types/rental.ts'
import { languageConfig, languages, localePath, type Language, type PageId } from './paths.ts'

export function pageMetadata(page: PageId, language: Language, siteUrl: string, slug?: string, options?: {
  filtered?: boolean; demo?: boolean; saleVehicle?: SaleVehicleResult; rentalVehicle?: RentalVehicleResult
}) {
  const [defaultHeading, defaultDescription] = copy[language].pages[page]
  const isDetail = page === 'saleVehicle' || page === 'rentalVehicle'
  const detail = page === 'saleVehicle' ? options?.saleVehicle : page === 'rentalVehicle' ? options?.rentalVehicle : undefined
  const sale = detail?.status === 'ready' && 'vehicle' in detail ? detail.vehicle : undefined
  const listing = detail?.status === 'ready' && 'listing' in detail ? detail.listing : undefined
  const vehicle = listing?.vehicle ?? sale
  const canonicalSlug = listing?.offer.slug ?? sale?.slug ?? slug
  const title = vehicle ? [vehicle.make, vehicle.model, vehicle.trim].filter(Boolean).join(' ')
    : page === 'consignment' ? copy[language].consignment.seoTitle
    : page === 'home' || page === 'sales' || page === 'rental' || page === 'customSearch' ? copy[language].pageTitles[page]
    : defaultHeading
  const heading = vehicle?.seo?.title?.[language] || (detail?.status === 'missing' ? copy[language].vehicleDetail.missing
    : detail?.status === 'error' ? copy[language].vehicleDetail.error
    : listing ? `${copy[language].pages.rental[0]} · ${title}` : title)
  const description = vehicle?.seo?.description?.[language] || vehicle?.description[language]
    || vehicle?.description.fr || defaultDescription
  const noindex = page === 'notFound' || options?.demo ||
    (isDetail && (!vehicle || detail?.status !== 'ready' || detail.demo))
  const origin = siteUrl.replace(/\/+$/, '')
  const tags: Record<string, string>[] = [{ name: 'description', content: description }]

  if (noindex || options?.filtered) tags.push({ name: 'robots', content: noindex ? 'noindex' : 'noindex, follow' })

  const links: Record<string, string>[] = []
  let structuredData: Record<string, unknown> | undefined
  if (origin && !noindex) {
    const url = origin + localePath(page, language, canonicalSlug)
    links.push({ rel: 'canonical', href: url })
    for (const alternate of [...languages, 'x-default'] as const) {
      links.push({
        rel: 'alternate',
        hreflang: alternate === 'x-default' ? alternate : languageConfig[alternate].tag,
        href: origin + localePath(page, alternate === 'x-default' ? 'fr' : alternate, canonicalSlug),
      })
    }
    if (vehicle) {
      const photo = vehicle.seo?.image ?? vehicle.photos[0]?.src
      tags.push(
        { property: 'og:type', content: 'product' },
        { property: 'og:title', content: heading + ' | CAM AUTO' },
        { property: 'og:description', content: description },
        { property: 'og:url', content: url },
        { property: 'og:locale', content: language === 'fr' ? 'fr_FR' : 'pt_PT' },
        { property: 'og:image', content: origin + (photo ?? '/assets/logos/cam-auto-logo.webp') },
      )
      structuredData = vehicleSchema(vehicle, origin, url, title, description, sale, listing?.offer)
    }
    if (page === 'consignment' || page === 'customSearch') {
      tags.push(
        { property: 'og:type', content: 'website' },
        { property: 'og:title', content: heading + ' | CAM AUTO' },
        { property: 'og:description', content: description },
        { property: 'og:url', content: url },
        { property: 'og:locale', content: languageConfig[language].tag.replace('-', '_') },
        { property: 'og:image', content: origin + mediaPaths.logo },
      )
    }
  }

  return { title: heading + ' | CAM AUTO', tags, links, structuredData }
}

function vehicleSchema(vehicle: VehicleProfile, origin: string, url: string, name: string, description: string,
  sale?: Vehicle, rental?: RentalOffer) {
  const availability = sale?.status === 'available' ? 'InStock' : sale?.status === 'sold' ? 'SoldOut' : 'OutOfStock'
  const rate = rental?.pricing?.find(({ tax, from }) => tax === 'includingTax' && !from)
  return {
    '@context': 'https://schema.org',
    '@type': vehicle.category === 'cars' ? 'Car' : vehicle.category === 'equipment' ? 'Product' : 'Vehicle',
    name,
    description,
    url,
    brand: { '@type': 'Brand', name: vehicle.make },
    model: vehicle.model,
    sku: rental?.reference ?? sale?.reference,
    image: vehicle.photos.length ? vehicle.photos.map((photo) => origin + photo.src) : undefined,
    itemCondition: vehicle.condition ? 'https://schema.org/' + (vehicle.condition === 'new' ? 'NewCondition' : 'UsedCondition') : undefined,
    offers: sale?.price !== undefined && sale.priceBasis === 'includingTax' ? {
      '@type': 'Offer', url, price: sale.price, priceCurrency: 'EUR', availability: 'https://schema.org/' + availability,
    } : rental?.status === 'published' && rate ? {
      '@type': 'Offer', url, businessFunction: 'http://purl.org/goodrelations/v1#LeaseOut',
      priceSpecification: {
        '@type': 'UnitPriceSpecification', price: rate.amount, priceCurrency: 'EUR',
        unitCode: { day: 'DAY', week: 'WEE', month: 'MON' }[rate.unit],
      },
    } : undefined,
  }
}
