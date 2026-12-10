import { ButtonLink } from './Button'

export function CallToAction({ heading, description, to, label }: {
  heading: string; description?: string; to: string; label: string
}) {
  return (
    <aside className="cta-panel">
      <div>
        <p className="type-h3">{heading}</p>
        {description && <p>{description}</p>}
      </div>
      <ButtonLink to={to} variant="secondary">{label}</ButtonLink>
    </aside>
  )
}
