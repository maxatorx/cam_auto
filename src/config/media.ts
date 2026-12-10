export type MediaPath = `/assets/${string}`

export const mediaPaths = {
  homeVideo: '/assets/videos/hero.mp4',
  homeVideoMobile: '/assets/videos/hero-mobile.mp4',
  homePoster: '/assets/images/hero.webp',
  company: '/assets/images/cam-auto-activite.webp',
  consignment: '/assets/images/depot-vente.webp',
  customSearch: '/assets/images/recherche-personnalisee.webp',
  customSearchCatalogue: '/assets/images/recherche-catalogue.webp',
  logo: '/assets/logos/cam-auto-logo.webp',
  cars: '/assets/images/categories/automobiles.webp',
  vans: '/assets/images/categories/utilitaires.webp',
  trucks: '/assets/images/categories/poids-lourds.webp',
  equipment: '/assets/images/categories/engins-tp.webp',
  carsSmall: '/assets/images/categories/automobiles-800.webp',
  vansSmall: '/assets/images/categories/utilitaires-800.webp',
  trucksSmall: '/assets/images/categories/poids-lourds-800.webp',
  equipmentSmall: '/assets/images/categories/engins-tp-800.webp',
} as const satisfies Record<string, MediaPath>

export const homeVehicleMedia = {
  cars: { small: 'carsSmall', wide: '66% 53%', compact: '58% 47%' },
  vans: { small: 'vansSmall', wide: '66% 50%', compact: '57% 47%' },
  trucks: { small: 'trucksSmall', wide: '68% 50%', compact: '60% 45%' },
  equipment: { small: 'equipmentSmall', wide: '63% 48%', compact: '56% 43%' },
} as const

export const homeCompanyMedia = {
  image: 'company',
  desktopPosition: '62% 48%',
  mobilePosition: '55% 45%',
} as const

export const homeHeroMedia = {
  video: 'homeVideo',
  mobileVideo: 'homeVideoMobile',
  poster: 'homePoster',
  mobileQuery: '(max-width: 47.99rem)',
  desktopPosition: '62% 50%',
  mobilePosition: '55% 50%',
  shade: { copy: .79, frame: .16, header: .76, bottom: .7 },
} as const

declare const __AVAILABLE_MEDIA__: readonly MediaPath[]

export function availableMedia(key: keyof typeof mediaPaths): MediaPath | undefined {
  const path = mediaPaths[key]
  return __AVAILABLE_MEDIA__.includes(path) ? path : undefined
}
