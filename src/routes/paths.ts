export const languages = ['fr', 'pt-PT'] as const
export type Language = (typeof languages)[number]

export const languageConfig = {
  fr: { tag: 'fr-FR', prefix: '', short: 'FR', label: 'Français', flag: '/assets/flags/fr.svg' },
  'pt-PT': { tag: 'pt-PT', prefix: '/pt', short: 'PT', label: 'Português', flag: '/assets/flags/pt.svg' },
} as const satisfies Record<Language, { tag: string; prefix: string; short: string; label: string; flag: string }>

export const paths = {
  "home": [
    "",
    ""
  ],
  "sales": [
    "vente",
    "venda"
  ],
  "saleVehicle": [
    "vente/:slug",
    "venda/:slug"
  ],
  "rental": [
    "location",
    "aluguer"
  ],
  "rentalVehicle": [
    "location/:slug",
    "aluguer/:slug"
  ],
  "consignment": [
    "depot-vente",
    "venda-a-consignacao"
  ],
  "customSearch": [
    "recherche-personnalisee",
    "pesquisa-personalizada"
  ],
  "contact": [
    "contact",
    "contacto"
  ],
  "legal": [
    "mentions-legales",
    "aviso-legal"
  ],
  "privacy": [
    "politique-de-confidentialite",
    "politica-de-privacidade"
  ],
  "notFound": [
    "404",
    "404"
  ]
} as const
export type PageId = keyof typeof paths

export const servicePages = ['sales', 'rental', 'consignment', 'customSearch'] as const
export const legalPages = ['legal', 'privacy'] as const
export const parents: Partial<Record<PageId, PageId>> = {
  saleVehicle: 'sales',
  rentalVehicle: 'rental',
}

export function localePath(page: PageId, language: Language, slug?: string) {
  const pattern = paths[page][language === 'fr' ? 0 : 1]
  const segment = slug ? pattern.replace(':slug', encodeURIComponent(slug)) : pattern
  const { prefix } = languageConfig[language]
  return (prefix + (segment ? '/' + segment : '')) || '/'
}
