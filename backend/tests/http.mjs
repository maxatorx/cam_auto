import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setTimeout } from 'node:timers/promises'

const origin = process.env.TEST_API_ORIGIN
const password = process.env.TEST_ADMIN_PASSWORD
const email = process.env.TEST_ADMIN_EMAIL ?? 'qa@example.test'
if (!origin || !password || !['127.0.0.1', 'localhost'].includes(new URL(origin).hostname)) {
  throw new Error('Use an isolated local test database and API.')
}
const marker = randomUUID().slice(0, 8)
let cookie = ''
let csrf = ''
async function request(path, status, { method = 'GET', body, auth = false, token = true, requestOrigin = origin } = {}) {
  const headers = { Origin: requestOrigin }
  if (auth && cookie) headers.Cookie = cookie
  if (auth && token && csrf) headers['X-CSRF-Token'] = csrf
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json'
  const response = await fetch(origin + '/api/v1' + path, {
    method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  })
  const json = response.headers.get('content-type')?.includes('application/json') ? await response.json() : null
  assert.equal(response.status, status, method + ' ' + path + ' → ' + JSON.stringify(json))
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.ok(response.headers.get('x-request-id'))
  if (json) assert.equal(json.ok, status < 400)
  const session = response.headers.get('set-cookie')
  if (session && status === 200) cookie = session.split(';')[0]
  return { data: json?.data, meta: json?.meta, code: json?.error?.code, response }
}
async function login() {
  const result = await request('/admin/auth/login', 200, { method: 'POST', body: { email, password } })
  csrf = result.data.csrfToken
  assert.match(result.response.headers.get('set-cookie'), /HttpOnly/i)
  assert.match(result.response.headers.get('set-cookie'), /SameSite=Strict/i)
}

const requester = { firstName: 'Essai', lastName: 'Local', email: `demande-${marker}@example.test`, phone: '+351 912 345 678', language: 'pt-PT' }
const photo = new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEUlEQVQImWMQstYUstZkgFAADJoB2c5082UAAAAASUVORK5CYII=', 'base64')], { type: 'image/png' })
const create = (body, auth = true) => ({ method: 'POST', body, auth })

assert.equal((await request('/categories', 200)).data.length, 4)
await request('/admin/vehicles', 401)
await request('/admin/auth/login', 403, { ...create({ email, password }, false), requestOrigin: 'https://other.example.test' })
await request('/admin/auth/login', 401, create({ email, password: 'invalid-test-password' }, false))
await login()
await request('/admin/auth/me', 200, { auth: true })
const vehicleData = {
  category: 'vans', make: 'QA ' + marker, model: 'Fourgon', year: 2022,
  condition: 'used', conditionGrade: 'good', description: { fr: 'Fourgon de test', 'pt-PT': 'Furgão de teste' },
  specifications: { mileage: 25000, payload: 1100, cargoVolume: 6.7, transmission: 'manual' },
}
await request('/admin/vehicles', 403, { ...create(vehicleData), token: false })
await request('/admin/vehicles', 422, create({ ...vehicleData, updated_at: 'ignored' }))
const vehicle = (await request('/admin/vehicles', 201, create(vehicleData))).data
assert.equal(vehicle.specifications.cargoVolume, 6.7)
await request('/admin/vehicles/' + vehicle.id, 200, { method: 'PATCH', auth: true, body: { year: 2023 } })

const saleSlug = 'vente-' + marker
const rentalSlug = 'location-' + marker
const sale = (await request('/admin/sale-offers', 201, create({ vehicleId: vehicle.id, slug: saleSlug, price: '24900.50', priceBasis: 'includingTax' }))).data.offer
const rental = (await request('/admin/rental-offers', 201, create({ vehicleId: vehicle.id, slug: rentalSlug, pricing: [{ unit: 'day', amount: '79.90' }], terms: { minimumDays: 2 } }))).data.offer
await request('/sale-offers/' + saleSlug, 404)
await request('/rental-offers/' + rentalSlug, 404)

const mediaForm = new FormData()
mediaForm.set('photo', photo, 'vehicle.png')
const media = (await request('/admin/vehicles/' + vehicle.id + '/media', 201, create(mediaForm))).data
await request('/media/' + media.id, 404)
await request('/admin/media/' + media.id, 200, { auth: true })
await request('/admin/media/' + media.id, 200, create(mediaForm))
await request('/admin/media/' + media.id, 204, { auth: true, method: 'PATCH', body: { position: 0, alt: { fr: 'Fourgon' } } })
const patch = (body) => ({ method: 'PATCH', auth: true, body })
await request('/admin/sale-offers/' + sale.id, 409, patch({ status: 'sold' }))
await request('/admin/sale-offers/' + sale.id, 200, patch({ status: 'available' }))
await request('/admin/rental-offers/' + rental.id, 200, patch({ status: 'published' }))
await request('/media/' + media.id, 200)
const matches = await request('/sale-offers?categorie=vans&priceMin=24000&yearMin=2023&sort=priceAsc&limit=1&q=' + marker, 200)
assert.equal(matches.meta.total, 1)
assert.ok(matches.meta.facets.make.includes(vehicleData.make))
assert.equal(matches.data[0].vehicle.photos[0].alt.fr, 'Fourgon')
await request('/sale-offers?priceMin=3&priceMax=2', 422)
await request('/sale-offers?sort=unsupported', 422)
assert.equal((await request('/rental-offers?categorie=vans&cargoVolumeMin=6&priceMax=80&q=' + marker, 200)).meta.total, 1)

const contact = { ...requester, service: 'purchase', subject: 'Test ' + marker, message: 'Demande de test locale.' }
await request('/contact-requests', 422, create({ ...contact, email: '' }, false))
await request('/contact-requests', 422, create({ ...contact, website: 'filled' }, false))
const inquiry = (await request('/contact-requests', 201, create(contact, false))).data
await request('/contact-requests', 409, create(contact, false))
await request('/admin/contact-requests/' + inquiry.id, 401)
await request('/admin/contact-requests/' + inquiry.id, 200, patch({ status: 'inProgress' }))
await request('/custom-search-requests', 422, create({ language: 'fr', category: 'equipment', contact: { ...requester, language: undefined, profile: 'personal', country: 'PT' },
  criteria: { fuel: 'diesel' }, budget: { currency: 'EUR' } }, false))
await request('/custom-search-requests', 201, create({ language: 'fr', category: 'equipment', contact: { ...requester, language: undefined, profile: 'personal', country: 'PT' },
  criteria: { hours: '2000' }, budget: { currency: 'EUR', maximum: 25000 }, references: ['https://example.test/annonce'] }, false))

const consignment = { language: 'fr', owner: { ...requester, language: undefined, ownerType: 'private', city: 'Grenade', country: 'FR' },
  vehicle: { category: 'cars', make: 'QA', model: marker, year: '2021', condition: 'good' } }
const badUpload = new FormData()
badUpload.set('inquiry', JSON.stringify(consignment))
badUpload.append('photos[]', new Blob(['not a photo'], { type: 'text/plain' }), 'photo.png')
await request('/consignment-requests', 422, create(badUpload, false))
const largeUpload = new FormData()
largeUpload.set('inquiry', JSON.stringify(consignment))
largeUpload.append('photos[]', new Blob([new Uint8Array(8 * 1024 * 1024 + 1)]), 'photo.png')
await request('/consignment-requests', 413, create(largeUpload, false))
const upload = new FormData()
upload.set('inquiry', JSON.stringify(consignment))
upload.append('photos[]', photo, 'photo.png')
const submission = (await request('/consignment-requests', 201, create(upload, false))).data
const privateFile = (await request('/admin/consignment-requests/' + submission.id, 200, { auth: true })).data.files[0]
await request('/admin/request-files/' + privateFile.id, 401)
const download = await request('/admin/request-files/' + privateFile.id, 200, { auth: true })
assert.match(download.response.headers.get('content-disposition'), /^attachment/)
await request('/admin/consignment-requests/' + submission.id, 204, { auth: true, method: 'DELETE' })
await request('/admin/request-files/' + privateFile.id, 404, { auth: true })

const tomorrow = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10)
const following = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10)
const rentalRequest = { ...requester, offerId: rental.id, vehicleId: vehicle.id, startDate: tomorrow, endDate: following, message: 'Location QA ' + marker }
await request('/rental-requests', 422, create({ ...rentalRequest, endDate: tomorrow }, false))
await request('/rental-requests', 201, create(rentalRequest, false))
await request('/admin/sale-offers/' + sale.id, 200, patch({ status: 'sold' }))
await request('/rental-offers/' + rentalSlug, 404)
await request('/sale-offers/' + saleSlug, 200)
await request('/admin/vehicles/' + vehicle.id, 200, patch({ archived: true }))
await request('/media/' + media.id, 404)

await request('/admin/auth/logout', 204, { method: 'POST', auth: true })
await request('/admin/auth/me', 401, { auth: true })
if (process.env.TEST_SESSION_EXPIRY_SECONDS) {
  await login()
  await setTimeout(1000 * (Number(process.env.TEST_SESSION_EXPIRY_SECONDS) + 1))
  await request('/admin/auth/me', 401, { auth: true })
}
if (process.env.TEST_LOGIN_RATE_LIMIT) {
  let limited = false
  for (let i = 0; i <= Number(process.env.TEST_LOGIN_RATE_LIMIT); i++) {
    const response = await fetch(origin + '/api/v1/admin/auth/login', { method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: 'invalid-test-password' }) })
    if (response.status === 429) { limited = true; break }
    assert.equal(response.status, 401)
  }
  assert.equal(limited, true)
}
console.log('Catalogue, dossiers privés, quatre formulaires, sessions et contrôle d’accès vérifiés.')
