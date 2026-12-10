import { publicConfig } from '../config/public'
import type { VehicleSearchInquiry } from '../types/vehicleSearch'

export async function sendVehicleSearchInquiry(inquiry: VehicleSearchInquiry): Promise<'sent' | 'validation' | 'network' | 'server'> {
  if (!publicConfig.vehicleSearchApiEnabled) return 'server'
  let response: Response
  try {
    response = await fetch(`${publicConfig.apiBaseUrl.replace(/\/+$/, '')}/vehicle-search`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(inquiry), signal: AbortSignal.timeout(15000),
    })
  } catch { return 'network' }
  if (response.status === 400 || response.status === 422) return 'validation'
  if (!response.ok) return 'server'
  const result: unknown = await response.json().catch(() => undefined)
  return result && typeof result === 'object' && 'ok' in result && result.ok === true ? 'sent' : 'server'
}
