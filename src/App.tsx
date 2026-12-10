import { createBrowserRouter, RouterProvider, type RouteObject } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Layout } from './components/layout/Layout'
import { basePath } from './config/base'
import Home from './pages/Home/Home'
import { restorePreferredLanding } from './locales/preference'
import { languages, localePath, paths, type PageId } from './routes/paths'
import type { PageRoute } from './routes/current'

const pages = {
  home: { Component: Home },
  sales: { lazy: async () => ({ Component: (await import('./pages/Sales/Sales')).Sales }) },
  saleVehicle: { lazy: async () => {
    const { VehicleDetail, vehicleLoader } = await import('./pages/VehicleDetail/VehicleDetail')
    return { Component: VehicleDetail, loader: vehicleLoader }
  } },
  rental: { lazy: async () => ({ Component: (await import('./pages/Rental/Rental')).Rental }) },
  rentalVehicle: { lazy: async () => {
    const { VehicleDetail, rentalVehicleLoader } = await import('./pages/VehicleDetail/VehicleDetail')
    return { Component: VehicleDetail, loader: rentalVehicleLoader }
  } },
  consignment: { lazy: async () => ({ Component: (await import('./pages/Consignment/Consignment')).default }) },
  customSearch: { lazy: async () => ({ Component: (await import('./pages/CustomSearch/CustomSearch')).default }) },
  contact: { lazy: async () => ({ Component: (await import('./pages/Contact/Contact')).default }) },
  legal: { lazy: async () => ({ Component: (await import('./pages/Legal/Legal')).Legal }) },
  privacy: { lazy: async () => ({ Component: (await import('./pages/Legal/Legal')).Privacy }) },
  notFound: { lazy: async () => ({ Component: (await import('./pages/NotFound')).default }) },
} satisfies Record<PageId, Partial<RouteObject>>

function Loading() {
  const { t } = useTranslation()
  return <p className="shell py-10" role="status">{t('loading')}</p>
}

restorePreferredLanding()

const router = createBrowserRouter([
  ...(import.meta.env.DEV ? [{
    path: '/design-system',
    HydrateFallback: Loading,
    lazy: async () => ({ Component: (await import('./pages/DesignSystem/DesignSystem')).default }),
  }] : []),
  {
    Component: Layout,
    HydrateFallback: Loading,
    children: [
      ...languages.flatMap((language) =>
        (Object.keys(paths) as PageId[]).map((page) => ({
          path: localePath(page, language),
          caseSensitive: true,
          handle: { page, language } satisfies PageRoute,
          ...pages[page],
        })),
      ),
      { path: '/pt/*', handle: { page: 'notFound', language: 'pt-PT' } satisfies PageRoute, ...pages.notFound },
      { path: '*', handle: { page: 'notFound' } satisfies PageRoute, ...pages.notFound },
    ],
  },
], { basename: basePath || '/' })

export default function App() {
  return <RouterProvider router={router} />
}
