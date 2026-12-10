import type { ComponentProps } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Link } from 'react-router'

export const buttonVariants = ['primary', 'secondary', 'outline', 'ghost'] as const
type Variant = (typeof buttonVariants)[number]
type Style = { variant?: Variant; loading?: boolean; className?: string }
type ButtonProps = ComponentProps<'button'> & Style

function buttonClass(variant: Variant, className: string) {
  return `button button--${variant} ${className}`
}

export function Button({ variant = 'primary', loading, disabled, className = '', children, type = 'button', ...props }: ButtonProps) {
  return (
    <button {...props} type={type} className={buttonClass(variant, className)} disabled={disabled || loading} aria-busy={loading || undefined}>
      {loading && <LoaderCircle className="button-spinner" size={18} aria-hidden="true" />}
      {children}
    </button>
  )
}

export function ButtonLink({ variant = 'primary', loading, disabled, className = '', children, ...props }:
  ComponentProps<typeof Link> & Style & { disabled?: boolean }) {
  const styling = buttonClass(variant, className)
  if (disabled || loading) {
    return <span className={styling} role="link" aria-disabled="true" aria-busy={loading || undefined}>
      {loading && <LoaderCircle className="button-spinner" size={18} aria-hidden="true" />}
      {children}
    </span>
  }
  return <Link {...props} className={styling}>{children}</Link>
}

export function IconButton({ label, className = '', ...props }: Omit<ButtonProps, 'aria-label'> & { label: string }) {
  return <Button {...props} aria-label={label} className={`icon-button ${className}`} />
}
