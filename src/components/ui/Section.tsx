import type { ComponentProps } from 'react'
import { Container } from './Container'

export function Section({ children, className = '', ...props }: ComponentProps<'section'>) {
  return <section {...props} className={`content-section ${className}`}><Container>{children}</Container></section>
}
