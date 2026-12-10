import { Link } from 'react-router'
import { availableMedia } from '../../config/media'
import { localePath, type Language } from '../../routes/paths'
import { MediaFrame } from '../ui/MediaFrame'

export function BrandLink({ language, onClick, loading = 'eager' }: {
  language: Language; onClick?: () => void; loading?: 'eager' | 'lazy'
}) {
  return (
    <Link className="wordmark" to={localePath('home', language)} onClick={onClick}>
      <MediaFrame src={availableMedia('logo')} ratio="520 / 296" kind="logo"
        fit="contain" label="CAM AUTO" fallback="CAM AUTO" loading={loading} />
    </Link>
  )
}
