import { Camera, Paperclip, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FileUpload, FormField } from '../../components/forms/Controls'
import { IconButton } from '../../components/ui/Button'
import { fileRules, megabyte, totalMegabytes } from '../../config/consignment'

function PhotoPreview({ file }: { file: File }) {
  const image = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(file)
    if (image.current) image.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  return <img ref={image} alt="" onError={(event) => { event.currentTarget.hidden = true }} />
}

export function Attachments({ kind, files, otherFiles, onChange }: {
  kind: keyof typeof fileRules; files: File[]; otherFiles: File[]; onChange: (files: File[]) => void
}) {
  const { t } = useTranslation()
  const [errors, setErrors] = useState<{ file: string; key: string }[]>([])
  const [dragging, setDragging] = useState(false)
  const dragDepth = useRef(0)
  const rules = fileRules[kind]
  const formats: Record<string, string> = rules.formats
  const Icon = kind === 'photos' ? Camera : Paperclip
  const hint = t(`consignment.files.${kind}Hint`, { count: rules.count, size: rules.megabytes, total: totalMegabytes })

  function add(incoming: FileList) {
    const next = [...files]
    let bytes = [...next, ...otherFiles].reduce((size, file) => size + file.size, 0)
    const rejected: typeof errors = []
    for (const file of incoming) {
      const expected = formats[file.name.split('.').at(-1)?.toLowerCase() ?? '']
      const key = !expected || (file.type && file.type !== expected && file.type !== 'application/octet-stream') ? 'format'
        : file.size === 0 || file.size > rules.megabytes * megabyte ? 'size'
        : next.some((item) => item.name === file.name && item.size === file.size && item.lastModified === file.lastModified) ? 'duplicate'
        : next.length >= rules.count ? 'count'
        : bytes + file.size > totalMegabytes * megabyte ? 'total' : ''
      if (key) rejected.push({ file: file.name, key })
      else { next.push(file); bytes += file.size }
    }
    onChange(next)
    setErrors(rejected)
  }

  return <div className="consignment-attachments">
    <div className="consignment-drop" data-dragging={dragging}
      onDragEnter={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return
        dragDepth.current++
        setDragging(true)
      }}
      onDragLeave={() => {
        dragDepth.current = Math.max(0, dragDepth.current - 1)
        if (!dragDepth.current) setDragging(false)
      }} onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
      event.preventDefault()
      dragDepth.current = 0
      setDragging(false)
      add(event.dataTransfer.files)
    }}>
      <Icon aria-hidden="true" size={23} strokeWidth={1.5} />
      <FormField label={t(`consignment.files.${kind}`)} hint={hint}>
        {(props) => <FileUpload {...props} multiple accept={Object.keys(formats).map((suffix) => `.${suffix}`).join(',')}
          onChange={(event) => {
            if (event.currentTarget.files) add(event.currentTarget.files)
            event.currentTarget.value = ''
          }} />}
      </FormField>
    </div>
    <p role="status" className="field-hint">{t('consignment.files.selected', { selected: files.length, max: rules.count })}</p>
    {errors.length > 0 && <ul className="field-error" role="alert">
      {errors.map(({ file, key }, index) => <li key={index}>{t(`consignment.files.errors.${key}`, {
        file, size: rules.megabytes, max: rules.count, total: totalMegabytes,
      })}</li>)}
    </ul>}
    {files.length > 0 && <ul className={`consignment-file-list consignment-file-list--${kind}`} role="list">
      {files.map((file, index) => <li key={`${file.name}:${file.size}:${file.lastModified}`}>
        {kind === 'photos' && <PhotoPreview file={file} />}
        <span>{file.name}</span>
        <IconButton variant="ghost" label={t('consignment.files.remove', { file: file.name })} onClick={(event) => {
          const row = event.currentTarget.closest('li')
          const neighbour = row?.nextElementSibling ?? row?.previousElementSibling
          const target = neighbour?.querySelector('button') ?? event.currentTarget.closest('.consignment-attachments')?.querySelector('input')
          onChange(files.filter((_, position) => position !== index))
          setErrors([])
          target?.focus({ preventScroll: true })
        }}><X size={18} aria-hidden="true" /></IconButton>
      </li>)}
    </ul>}
  </div>
}
