import { Film, Image, Stamp } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { MediaPath } from '../../config/media'
import { sitePath } from '../../config/base'

const icons = { image: Image, video: Film, logo: Stamp }

type PlaceholderKind = keyof typeof icons

type Props = {
  src?: MediaPath
  srcSet?: string
  sizes?: string
  ratio: string
  label: string
  fit?: 'cover' | 'contain'
  loading?: 'eager' | 'lazy'
  fallback?: ReactNode
  kind: PlaceholderKind
}

export function MediaPlaceholder({ kind }: { kind: PlaceholderKind }) {
  const { t } = useTranslation()
  const Icon = icons[kind]
  return <span className="media-frame__placeholder">
    <Icon aria-hidden="true" size={24} strokeWidth={1.5} />
    {t(`media.${kind}`)}
  </span>
}

export function VideoPlaceholder({ ratio = '16 / 9' }: { ratio?: string }) {
  return <span className="media-frame" style={{ aspectRatio: ratio }}><MediaPlaceholder kind="video" /></span>
}

export function ImageWithFallback(props: Omit<Props, 'kind'>) {
  return <MediaFrame {...props} kind="image" />
}

export function MediaFrame(props: Props) {
  return <MediaContent key={props.src} {...props} />
}

function MediaContent({ src, srcSet, sizes, ratio, label, fit = 'cover', fallback, kind, loading = 'eager' }: Props) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const ready = status === 'ready'
  const elementProps = {
    className: 'media-frame__resource',
    style: { objectFit: fit, visibility: ready ? 'visible' as const : 'hidden' as const },
    'aria-hidden': ready ? undefined : true,
    onError: () => setStatus('failed'),
  }

  return (
    <span className="media-frame" style={{ aspectRatio: ratio }}>
      {!ready && (fallback ?? <MediaPlaceholder kind={kind} />)}
      {src && status !== 'failed' && (kind === 'video' ? (
        <video {...elementProps} src={sitePath(src)} aria-label={label} controls playsInline
          preload="metadata" onLoadedMetadata={() => setStatus('ready')} />
      ) : (
        <img {...elementProps} src={sitePath(src)} srcSet={srcSet} sizes={sizes} alt={label} loading={loading} decoding="async" onLoad={() => setStatus('ready')} />
      ))}
    </span>
  )
}
