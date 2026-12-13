import { ChevronLeft, ChevronRight, Film, Image, Maximize2, X } from 'lucide-react'
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { sitePath } from '../../config/base'
import { IconButton } from '../../components/ui/Button'
import { ImageWithFallback, VideoPlaceholder } from '../../components/ui/MediaFrame'
import { ReservedRibbon } from '../../components/vehicles/ReservedRibbon'
import { localized } from '../../catalogue/vehicleDetails'
import type { Language } from '../../routes/paths'
import type { VehicleProfile } from '../../types/vehicle'

export function VehicleGallery({ vehicle, language, title, reserved }: { vehicle: VehicleProfile; language: Language; title: string; reserved?: boolean }) {
  const { t } = useTranslation()
  const [index, setIndex] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const [opened, setOpened] = useState(false)
  const [videoFailed, setVideoFailed] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const dialogTitle = useId()
  const total = vehicle.photos.length + Number(!!vehicle.video)
  const photo = vehicle.photos[index]
  const video = !photo ? vehicle.video : undefined
  const label = photo ? localized(photo.alt, language) ?? `${title} — ${t('vehicleDetail.photoNumber', { count: index + 1 })}` : ''
  const count = total ? t('vehicleDetail.galleryCount', { current: index + 1, total }) : ''
  const captions = video?.captions?.[language]

  useLayoutEffect(() => {
    if (expanded && dialog.current && !dialog.current.open) dialog.current.showModal()
  }, [expanded])

  function step(direction: number) {
    if (total > 1) setIndex((current) => (current + direction + total) % total)
  }
  function keyboard(event: KeyboardEvent) {
    if (total < 2 || event.target instanceof HTMLVideoElement) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      step(event.key === 'ArrowLeft' ? -1 : 1)
    }
  }
  function pointerDown(event: PointerEvent) {
    start.current = event.pointerType === 'touch' && !(event.target instanceof HTMLVideoElement)
      ? { x: event.clientX, y: event.clientY } : null
  }
  function pointerUp(event: PointerEvent) {
    const from = start.current
    start.current = null
    if (!from) return
    const x = event.clientX - from.x
    const y = event.clientY - from.y
    if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y)) step(x < 0 ? 1 : -1)
  }

  function stage(full: boolean) {
    return <div className="detail-gallery__stage" onPointerDown={pointerDown} onPointerUp={pointerUp}
      onPointerCancel={() => { start.current = null }}>
      {video && !videoFailed ? (
        <video controls playsInline preload="none" aria-label={t('media.video')}
          onError={() => setVideoFailed(true)} src={sitePath(video.src)}>
          {captions && <track kind="captions" src={sitePath(captions)} srcLang={language} label={language} />}
        </video>
      ) : video ? <VideoPlaceholder ratio="16 / 10" /> :
        <ImageWithFallback src={photo?.src} label={label} ratio="16 / 10" fit={full ? 'contain' : 'cover'}
          fallback={<span className="media-frame__placeholder">
            <Image size={26} strokeWidth={1.5} aria-hidden="true" />{t('vehicleDetail.noPhotos')}
          </span>} />}
      {reserved && !full && <ReservedRibbon />}
      {total > 1 && <div className="detail-gallery__arrows">
        <IconButton label={t('vehicleDetail.previousImage')} variant="outline" onClick={() => step(-1)}>
          <ChevronLeft size={22} aria-hidden="true" />
        </IconButton>
        <IconButton label={t('vehicleDetail.nextImage')} variant="outline" onClick={() => step(1)}>
          <ChevronRight size={22} aria-hidden="true" />
        </IconButton>
      </div>}
    </div>
  }

  return (
    <section className="detail-gallery" aria-label={t('vehicleDetail.gallery')} onKeyDown={keyboard}>
      {(!expanded || !video) ? stage(false) : <VideoPlaceholder ratio="16 / 10" />}
      {!!total && <div className="detail-gallery__bar">
        <span role="status">{count}</span>
        <IconButton label={t('vehicleDetail.expand')} variant="outline" ref={opener} onClick={() => {
          setOpened(true)
          setExpanded(true)
        }}><Maximize2 size={18} aria-hidden="true" /></IconButton>
      </div>}
      {total > 1 && <ol className="detail-gallery__thumbs" role="list">
        {vehicle.photos.map((item, position) => <li key={`${item.src}-${position}`}>
          <button type="button" className="detail-gallery__thumb" aria-current={index === position ? 'true' : undefined}
            aria-label={t('vehicleDetail.photoNumber', { count: position + 1 })} onClick={() => setIndex(position)}>
            <ImageWithFallback src={item.preview ?? item.src} label="" ratio="4 / 3" loading="lazy" />
          </button>
        </li>)}
        {vehicle.video && <li><button type="button" className="detail-gallery__thumb detail-gallery__thumb--video"
          aria-current={index === vehicle.photos.length ? 'true' : undefined} aria-label={t('media.video')}
          onClick={() => setIndex(vehicle.photos.length)}><Film aria-hidden="true" size={21} /></button></li>}
      </ol>}
      <dialog className="detail-gallery__dialog motion-dialog" ref={dialog} aria-labelledby={dialogTitle} inert={!expanded}
        onClose={() => {
          setExpanded(false)
          opener.current?.focus({ preventScroll: true })
        }}>
        {opened && <>
          <div className="detail-gallery__dialog-top">
            <h2 className="type-h5" id={dialogTitle}>{t('vehicleDetail.gallery')} · {title}</h2>
            <IconButton variant="outline" autoFocus label={t('vehicleDetail.close')} onClick={() => dialog.current?.close()}>
              <X size={21} aria-hidden="true" />
            </IconButton>
          </div>
          {(expanded || !video) ? stage(true) : <VideoPlaceholder ratio="16 / 10" />}
          <p role="status" className="detail-gallery__count">{count}</p>
        </>}
      </dialog>
    </section>
  )
}
