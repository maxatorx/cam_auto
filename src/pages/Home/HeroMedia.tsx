import { Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { availableMedia, homeHeroMedia, type MediaPath } from '../../config/media'
import { IconButton } from '../../components/ui/Button'
import { sitePath } from '../../config/base'

const mediaStyle = {
  '--hero-shade-copy': homeHeroMedia.shade.copy,
  '--hero-shade-frame': homeHeroMedia.shade.frame,
  '--hero-shade-header': homeHeroMedia.shade.header,
  '--hero-shade-bottom': homeHeroMedia.shade.bottom,
} as CSSProperties

export function HeroMedia() {
  const [mobile, setMobile] = useState(() => matchMedia(homeHeroMedia.mobileQuery).matches)
  useEffect(() => {
    const query = matchMedia(homeHeroMedia.mobileQuery)
    const update = () => setMobile(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  const src = (mobile ? availableMedia(homeHeroMedia.mobileVideo) : undefined) ?? availableMedia(homeHeroMedia.video)
  return <HeroPlayback key={src} src={src} position={mobile ? homeHeroMedia.mobilePosition : homeHeroMedia.desktopPosition} />
}

function HeroPlayback({ src, position }: { src?: MediaPath; position: string }) {
  const { t } = useTranslation()
  const poster = availableMedia(homeHeroMedia.poster)
  const [posterFailed, setPosterFailed] = useState(false)
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [visible, setVisible] = useState(false)
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [intent, setIntent] = useState<'auto' | 'play' | 'pause'>('auto')
  const [mounted, setMounted] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  const media = useRef<HTMLDivElement>(null)
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  const limited = connection?.saveData || /^(slow-)?2g$/.test(connection?.effectiveType ?? '')
  const shouldPlay = visible && (intent === 'play' || (intent === 'auto' && !reduced && !limited))

  useEffect(() => {
    if (!src || !media.current) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio >= .12), { threshold: .12 })
    observer.observe(media.current)
    return () => observer.disconnect()
  }, [src])

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      setReduced(preference.matches)
      setIntent('auto')
    }
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!shouldPlay || failed || !src || mounted) return
    setMounted(true)
  }, [failed, mounted, shouldPlay, src])

  useEffect(() => {
    const element = video.current
    if (!element) return
    if (shouldPlay) void element.play().catch(() => undefined)
    else element.pause()
  }, [mounted, shouldPlay])

  return <>
    <div ref={media} className="home-hero__media" style={{ ...mediaStyle, objectPosition: position }} aria-hidden="true">
      {poster && !posterFailed && <img src={sitePath(poster)} alt="" fetchPriority="high" onError={() => setPosterFailed(true)} />}
      {src && mounted && !failed && <video ref={video} className={ready && (!reduced || intent === 'play') ? 'is-ready' : ''}
        src={sitePath(src)} autoPlay={shouldPlay} muted loop playsInline preload="none"
        onPlaying={() => { setReady(true); setPlaying(true) }}
        onPause={() => setPlaying(false)}
        onError={() => { setFailed(true); setPlaying(false) }} />}
    </div>
    {src && !failed && <IconButton className="home-hero__video-control" variant="outline"
      label={t(playing ? 'homepage.hero.pause' : 'homepage.hero.play')}
      onClick={() => {
        const element = video.current
        if (playing) {
          setIntent('pause')
          element?.pause()
        } else {
          setIntent('play')
          if (element) void element.play().catch(() => undefined)
        }
      }}>
      {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
    </IconButton>}
  </>
}
