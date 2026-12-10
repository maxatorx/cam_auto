export function PageHeading({ title, description, id, display = false }: {
  title: ReactNode; description?: string; id?: string; display?: boolean
}) {
  return (
    <>
      <h1 id={id} className={display ? 'type-display' : 'type-h1'}>{title}</h1>
      {description && <p className="type-lead page-description">{description}</p>}
    </>
  )
}
import type { ReactNode } from 'react'

