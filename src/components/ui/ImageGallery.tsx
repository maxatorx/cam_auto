import type { MediaPath } from '../../config/media'
import { ImageWithFallback } from './MediaFrame'

export function ImageGallery({ images, label, ratio = '4 / 3' }: {
  images: readonly { src?: MediaPath; alt: string }[]; label: string; ratio?: string
}) {
  return (
    <ul className="image-gallery" aria-label={label}>
      {images.length ? images.map((image, index) => (
        <li key={`${image.src}-${index}`}><ImageWithFallback src={image.src} label={image.alt} ratio={ratio} /></li>
      )) : <li><ImageWithFallback label="" ratio={ratio} /></li>}
    </ul>
  )
}
