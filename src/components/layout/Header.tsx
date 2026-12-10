import { Mail, Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { localePath, type Language } from '../../routes/paths'
import { ButtonLink, IconButton } from '../ui/Button'
import { BrandLink } from './BrandLink'
import { Container } from '../ui/Container'
import { Navigation } from '../navigation/Navigation'
import { LanguageSwitcher } from '../navigation/LanguageSwitcher'
import { ProtectedEmail } from '../ui/ProtectedEmail'
import { company } from '../../config/company'

export function Header({ language, variant = 'opaque' }: { language: Language; variant?: 'opaque' | 'transparent' }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [heroVisible, setHeroVisible] = useState(true)
  const header = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const overlay = variant === 'transparent'
  const brandInHero = overlay && heroVisible
  const clear = brandInHero && !open

  function closeMenu() {
    setOpen(false)
    trigger.current?.focus()
  }

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 64rem)')
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false)
    }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [])

  useEffect(() => {
    if (!open) return
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [open])

  useEffect(() => {
    if (!overlay) return
    const hero = document.getElementById('home-hero')
    if (!hero || !header.current) return
    const height = header.current.offsetHeight
    const observer = new IntersectionObserver(([entry]) => setHeroVisible(entry.isIntersecting), {
      rootMargin: `-${height}px 0px 0px 0px`,
    })
    observer.observe(hero)
    return () => observer.disconnect()
  }, [overlay])

  const phone = <a href={`tel:${company.phone.international}`}>{company.phone.label}</a>

  return (
    <div className={`header-stack${overlay ? ' header-stack--overlay' : ''}`}>
      <div className="header-contact-strip">
        <Container className="header-contact-strip__inner">
          <span>{t('company.contactStripLocation')}</span>
          <div className="header-contact-strip__details">
            {phone}
            <ProtectedEmail />
          </div>
        </Container>
      </div>
      <header ref={header} className={`site-header${overlay ? ' site-header--overlay' : ''}${clear ? ' site-header--clear' : ''}`} onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          closeMenu()
        }
      }}>
        <Container className="header-inner">
          <div className="header-brand" inert={brandInHero} aria-hidden={brandInHero || undefined}>
            <BrandLink language={language} onClick={() => setOpen(false)} />
          </div>
          <Navigation language={language} />
          <div className="header-actions">
            <LanguageSwitcher />
            <ButtonLink className="header-contact" to={localePath('contact', language)}
              variant="primary">
              <Mail className="header-contact__icon" aria-hidden="true" size={18} />
              <span className="header-contact__text">{t('contactAction')}</span>
            </ButtonLink>
            <IconButton variant="ghost" className="menu-toggle" ref={trigger}
              aria-expanded={open} aria-controls="mobile-navigation"
              label={t(open ? 'close' : 'menu')} onClick={() => setOpen(!open)}>
              {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </IconButton>
          </div>
          <div className="mobile-nav" id="mobile-navigation" data-open={open} inert={!open} aria-hidden={!open || undefined}>
            <Navigation language={language} mobile close={closeMenu} />
            <div className="mobile-nav__phone">{phone}</div>
            <LanguageSwitcher mobile onSelect={closeMenu} />
          </div>
        </Container>
      </header>
    </div>
  )
}
