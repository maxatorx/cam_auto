import { availableMedia } from '../../config/media'
import { sitePath } from '../../config/base'
import './site-intro.css'

let introShown = false

export function showSiteIntro() {
  const logo = availableMedia('logo')
  if (introShown || !logo || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  introShown = true

  const intro = document.createElement('div')
  intro.className = 'site-intro'
  intro.setAttribute('aria-hidden', 'true')

  const image = new Image(520, 296)
  image.alt = ''
  image.src = sitePath(logo)
  image.addEventListener('error', () => intro.remove(), { once: true })
  intro.append(image)
  document.body.append(intro)
  intro.addEventListener('animationend', (event) => {
    if (event.target === intro) intro.remove()
  })
  window.setTimeout(() => intro.remove(), 2000)
}
