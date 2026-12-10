import { useEffect, useLayoutEffect, useRef } from 'react'
import { Outlet, ScrollRestoration, useLocation, useMatches } from 'react-router'
import { useTranslation } from 'react-i18next'
import { publicConfig } from '../../config/public'
import { useCurrentPage } from '../../routes/current'
import { languageConfig } from '../../routes/paths'
import { pageMetadata } from '../../routes/metadata'
import type { SaleVehicleResult } from '../../services/saleVehicle'
import type { RentalVehicleResult } from '../../services/rentalCatalogue'
import { Footer } from './Footer'
import { Header } from './Header'
import { showSiteIntro } from './site-intro'
import '../../styles/motion.css'

export function Layout() {
  const { t, i18n } = useTranslation()
  const { pathname, search } = useLocation()
  const { page, language, slug } = useCurrentPage()
  const route = useMatches().at(-1)
  const saleVehicle = page === 'saleVehicle' ? route?.loaderData as SaleVehicleResult | undefined : undefined
  const rentalVehicle = page === 'rentalVehicle' ? route?.loaderData as RentalVehicleResult | undefined : undefined
  const previousPath = useRef(pathname)
  const previousScreen = useRef({ page, slug })
  const main = useRef<HTMLElement>(null)
  const catalogue = page === 'sales' || page === 'rental'
  const filteredCatalogue = catalogue && Boolean(search)

  useEffect(showSiteIntro, [])

  useLayoutEffect(() => {
    const { tag } = languageConfig[language]
    document.documentElement.lang = tag
    if (i18n.language !== tag) void i18n.changeLanguage(tag)
    const metadata = pageMetadata(page, language, publicConfig.siteUrl, slug, {
      filtered: filteredCatalogue,
      demo: import.meta.env.MODE === 'demo' || (import.meta.env.DEV && catalogue),
      saleVehicle, rentalVehicle,
    })
    document.title = metadata.title
    document.head.querySelectorAll('[data-page-meta]').forEach((element) => element.remove())
    for (const [tag, entries] of [['meta', metadata.tags], ['link', metadata.links]] as const) {
      for (const attributes of entries) {
        const element = document.createElement(tag)
        element.setAttribute('data-page-meta', '')
        Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value))
        document.head.append(element)
      }
    }
    if (metadata.structuredData) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.setAttribute('data-page-meta', '')
      script.textContent = JSON.stringify(metadata.structuredData)
      document.head.append(script)
    }
  }, [i18n, language, page, slug, filteredCatalogue, catalogue, saleVehicle, rentalVehicle])

  useLayoutEffect(() => {
    if (previousPath.current !== pathname) main.current?.focus({ preventScroll: true })
    previousPath.current = pathname
  }, [pathname])

  useLayoutEffect(() => {
    const previous = previousScreen.current
    previousScreen.current = { page, slug }
    const element = main.current
    if (!element?.animate || page === 'home' || (previous.page === page && previous.slug === slug)
      || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const entrance = element.animate([{ opacity: .76 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' })
    return () => entrance.cancel()
  }, [page, slug])

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const root = main.current
    if (!root) return
    const selector = '[data-reveal]:not([data-revealed])'
    const observer = new IntersectionObserver((entries) => {
      for (const { target, intersectionRatio } of entries) {
        if (intersectionRatio < .12 || !(target instanceof HTMLElement)) continue
        observer.unobserve(target)
        target.dataset.revealed = target.dataset.reveal
      }
    }, { threshold: .12 })
    const observe = (element: Element) => {
      if (element.getAttribute('data-reveal') === 'vehicle') element.setAttribute('data-reveal-pending', '')
      observer.observe(element)
    }
    root.querySelectorAll(selector).forEach(observe)
    const changes = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return
          if (node.matches(selector)) observe(node)
          node.querySelectorAll(selector).forEach(observe)
        })
        record.removedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement) || root.contains(node)) return
          if (node.matches(selector)) observer.unobserve(node)
          node.querySelectorAll(selector).forEach((element) => observer.unobserve(element))
        })
      }
    })
    changes.observe(root, { childList: true, subtree: true })
    return () => {
      changes.disconnect()
      observer.disconnect()
      root.querySelectorAll('[data-reveal-pending]').forEach((element) => element.removeAttribute('data-reveal-pending'))
    }
  }, [pathname])

  return (
    <>
      <a className="skip-link" href="#main-content">{t('skip')}</a>
      <Header key={pathname} language={language} variant={page === 'home' ? 'transparent' : 'opaque'} />
      <main id="main-content" ref={main} tabIndex={-1} className="site-main"><Outlet /></main>
      <Footer language={language} />
      <ScrollRestoration getKey={(location) => `${location.pathname}:${location.key}`} />
    </>
  )
}
