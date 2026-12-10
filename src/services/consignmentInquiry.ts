import { vehicleFields } from '../config/consignment'
import { publicConfig } from '../config/public'
import type { ConsignmentInquiry } from '../types/consignment'

export async function sendConsignmentInquiry(draft: ConsignmentInquiry, language: string) {
  if (!publicConfig.consignmentApiEnabled) throw new Error('Consignment endpoint disabled')
  const vehicle = Object.fromEntries(vehicleFields(draft.vehicle.category).map((field) => [field, draft.vehicle[field].trim()]))
  if (vehicle.price) vehicle.price = vehicle.price.replace(',', '.')
  const owner = { ...draft.owner, company: draft.owner.ownerType === 'professional' ? draft.owner.company : '' }
  const data = new FormData()
  data.set('inquiry', JSON.stringify({ vehicle, owner, notes: draft.notes, language }))
  for (const file of draft.photos) data.append('photos[]', file)
  for (const file of draft.documents) data.append('documents[]', file)
  const response = await fetch(`${publicConfig.apiBaseUrl.replace(/\/+$/, '')}/consignment`, {
    method: 'POST', headers: { Accept: 'application/json' }, body: data, signal: AbortSignal.timeout(60000),
  })
  if (!response.ok) throw new Error('Consignment request rejected')
  const result: unknown = await response.json()
  if (!result || typeof result !== 'object' || !('ok' in result) || result.ok !== true) throw new Error('Consignment request unconfirmed')
}
