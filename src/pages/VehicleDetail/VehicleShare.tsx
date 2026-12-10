import { Share2 } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/Button'
import { sitePath } from '../../config/base'

export function VehicleShare({ path, title }: { path: string; title: string }) {
  const { t } = useTranslation()
  const [status, setStatus] = useState<'copied' | 'manual'>()
  const id = useId()
  const url = new URL(sitePath(path), window.location.origin).href

  async function share() {
    try {
      if (navigator.share) {
        try {
          await navigator.share({ title, url })
          return
        } catch (error) {
          if (error instanceof DOMException && error.name === 'AbortError') return
        }
      }
      await navigator.clipboard.writeText(url)
      setStatus('copied')
    } catch {
      setStatus('manual')
    }
  }

  return <div className="detail-share">
    <Button variant="outline" onClick={() => void share()}><Share2 size={17} aria-hidden="true" />{t('vehicleDetail.share')}</Button>
    <p role="status">{status === 'copied' && t('vehicleDetail.copied')}</p>
    {status === 'manual' && <label htmlFor={id} className="field">{t('vehicleDetail.shareLink')}
      <input className="control" id={id} readOnly value={url} onFocus={(event) => event.currentTarget.select()} />
    </label>}
  </div>
}
