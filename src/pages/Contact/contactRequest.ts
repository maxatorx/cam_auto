import { publicConfig } from '../../config/public'
import type { RentalInquiry } from '../../types/rental'

export const services = ['purchase', 'sale', 'rental', 'consignment', 'search', 'export', 'other'] as const
export const contactMessageLimit = 2500
export type Service = (typeof services)[number]

export const fields = ['firstName', 'lastName', 'email', 'phone', 'company', 'service', 'subject', 'message'] as const
export type Field = (typeof fields)[number]
export type VehicleRequestContext = {
  id: string
  reference?: string
  slug: string
  title: string
  intent: 'interest' | 'information' | 'export'
  demo?: boolean
}
export type ContactRequest = Record<Field, string> & {
  vehicle?: Omit<VehicleRequestContext, 'demo'>
  rental?: RentalInquiry
}

export function readContactRequest(form: HTMLFormElement): ContactRequest {
  const values = new FormData(form)
  return Object.fromEntries(fields.map((field) => [field, String(values.get(field) ?? '').trim()])) as Record<Field, string>
}

export async function sendContactRequest(request: ContactRequest, language: string) {
  const response = await fetch(`${publicConfig.apiBaseUrl.replace(/\/+$/, '')}/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ ...request, language }),
    signal: AbortSignal.timeout(15000),
  })

  if (!response.ok) throw new Error('Contact request rejected')
  const result: unknown = await response.json()
  if (!result || typeof result !== 'object' || !('ok' in result) || result.ok !== true) {
    throw new Error('Contact request unconfirmed')
  }
}
