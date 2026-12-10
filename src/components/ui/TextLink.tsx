import type { ComponentProps } from 'react'
import { Link } from 'react-router'

export function TextLink({ className = '', ...props }: ComponentProps<typeof Link>) {
  return <Link {...props} className={`text-link ${className}`} />
}
