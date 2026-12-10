const datePattern = /^\d{4}-\d{2}-\d{2}$/
const day = 86_400_000

export function todayInFrance() {
  const parts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date())
  return ['year', 'month', 'day'].map((part) => parts.find(({ type }) => type === part)?.value).join('-')
}

function dateValue(value: string) {
  if (!datePattern.test(value)) return undefined
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? parsed.getTime() : undefined
}

export function rentalDateIssues(start: string, end: string, today: string, minimumDays?: number) {
  const first = dateValue(start)
  const last = dateValue(end)
  const startDate = first === undefined ? (start ? 'dateInvalid' : 'required') : start < today ? 'datePast' : undefined
  let endDate: 'dateInvalid' | 'required' | 'dateOrder' | 'dateMinimum' | undefined =
    last === undefined ? (end ? 'dateInvalid' : 'required') : undefined
  if (first !== undefined && last !== undefined) {
    if (last < first) endDate = 'dateOrder'
    else if (minimumDays && (last - first) / day + 1 < minimumDays) endDate = 'dateMinimum'
  }
  return { startDate, endDate } as const
}
