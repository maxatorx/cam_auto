import { ArrowLeft, ArrowRight, Check, ChevronDown } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Input, Select, Textarea, FormField, FormError } from '../../components/forms/Controls'
import { FormStepper } from '../../components/forms/FormStepper'
import { PrivacyNotice } from '../../components/forms/PrivacyNotice'
import { UnavailableNotice } from '../../components/forms/UnavailableNotice'
import { Button } from '../../components/ui/Button'
import { consignmentCategories, vehicleFields } from '../../config/consignment'
import { publicConfig } from '../../config/public'
import { languageConfig, type Language } from '../../routes/paths'
import { sendConsignmentInquiry } from '../../services/consignmentInquiry'
import type { ConsignmentInquiry, ConsignmentOwner, ConsignmentVehicle } from '../../types/consignment'
import { Attachments } from './Attachments'
import { categoryIcons } from '../../components/vehicles/categoryIcons'
import { numericFields, ownerFields, requiredFields, validateConsignment, yearRange } from './validation'

const initialDraft: ConsignmentInquiry = {
  vehicle: { category: '', make: '', model: '', trim: '', year: '', mileage: '', hours: '', fuel: '', engine: '', gearbox: '', condition: '', price: '', equipmentType: '' },
  owner: { ownerType: '', firstName: '', lastName: '', company: '', email: '', phone: '', city: '', country: '' },
  notes: { description: '', defects: '', additional: '' },
  photos: [], documents: [],
}
export const stepKeys = ['vehicle', 'media', 'owner'] as const
const units: Record<string, string> = { mileage: 'km', hours: 'h', price: '€' }
const choices: Record<string, readonly string[]> = {
  category: consignmentCategories, ownerType: ['private', 'professional'], country: ['FR', 'PT', 'other'],
  condition: ['veryGood', 'good', 'fair', 'repair'], fuel: ['petrol', 'diesel', 'hybrid', 'electric', 'other'],
  gearbox: ['manual', 'automatic', 'other'],
}
const autocomplete: Partial<Record<keyof ConsignmentOwner, string>> = {
  firstName: 'given-name', lastName: 'family-name', company: 'organization', email: 'email',
  phone: 'tel', city: 'address-level2',
}

export function useConsignmentDraft() {
  const [draft, setDraft] = useState(initialDraft)
  const [step, setStep] = useState(0)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'sent' | 'offline'>('idle')
  return { draft, setDraft, step, setStep, status, setStatus }
}

export function ConsignmentForm({ language, state }: { language: Language; state: ReturnType<typeof useConsignmentDraft> }) {
  const { t } = useTranslation()
  const { draft, setDraft, step, setStep, status, setStatus } = state
  const [errors, setErrors] = useState<Record<string, string>>({})
  const submitting = useRef(false)
  const form = useRef<HTMLFormElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const submitButton = useRef<HTMLButtonElement>(null)
  const base = 'consignment.form'

  function go(next: number, nextErrors: Record<string, string> = {}) {
    setErrors(nextErrors)
    if (status === 'error' || status === 'offline') setStatus('idle')
    setStep(next)
    requestAnimationFrame(() => {
      const invalid = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')
      const target = invalid ?? heading.current
      target?.focus()
    })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current || status === 'sent') return
    const checks = step < 2 ? [step] : [0, 2]
    for (const index of checks) {
      const findings = validateConsignment(draft, index)
      if (Object.keys(findings).length) { go(index, findings); return }
    }
    if (step < 2) { go(step + 1); return }
    if (!publicConfig.consignmentApiEnabled) { setStatus('offline'); return }
    submitting.current = true
    setStatus('loading')
    try {
      await sendConsignmentInquiry(draft, languageConfig[language].tag)
      setDraft(initialDraft)
      setStatus('sent')
    } catch { setStatus('error') }
    finally { submitting.current = false }
  }

  const label = (field: string) => t(`${base}.fields.${field}`)
  const optionLabel = (field: string, value: string) => t(field === 'category' ? `${base}.categories.${value}` : `${base}.options.${field}.${value}`)

  function field(group: 'vehicle' | 'owner' | 'notes', key: string) {
    const current: Record<string, string> = draft[group]
    const required = requiredFields.includes(key)
    const change = (value: string) => {
      setDraft((previous) => ({ ...previous, [group]: { ...previous[group], [key]: value } }))
      if (errors[key]) setErrors((previous) => ({ ...previous, [key]: '' }))
    }
    const error = errors[key] ? t(`${base}.errors.${errors[key]}`, yearRange) : undefined
    const name = `${group}-${key}`
    if (key === 'category' || key === 'condition' || key === 'ownerType') {
      const currentError = key === 'category' && current[key] ? undefined : error
      return <fieldset key={key} className={`consignment-choice consignment-choice--${key}`}
        aria-describedby={currentError ? `${name}-error` : undefined}>
        <legend className="field-label">{label(key)} *</legend>
        <div>{choices[key].map((value) => {
          const Icon = key === 'category' ? categoryIcons[value as keyof typeof categoryIcons] : undefined
          return <label key={value}>
            <input type="radio" name={name} value={value} required checked={current[key] === value}
              aria-invalid={Boolean(currentError)} onChange={() => change(value)} />
            {Icon && <Icon size={22} strokeWidth={1.6} aria-hidden="true" />}
            <span>{optionLabel(key, value)}</span>
            <Check className="consignment-choice__check" size={16} aria-hidden="true" />
          </label>
        })}</div>
        {currentError && <FormError id={`${name}-error`}>{currentError}</FormError>}
      </fieldset>
    }
    return <FormField key={key} label={`${label(key)} ${required ? '*' : t(`${base}.optional`)}`} error={error}>
      {(props) => choices[key] ? <Select {...props} name={name} required={required} value={current[key]} onChange={(event) => change(event.currentTarget.value)}>
        <option value="">{t(`${base}.select`)}</option>
        {choices[key].map((value) => <option value={value} key={value}>{optionLabel(key, value)}</option>)}
      </Select> : group === 'notes' ? <Textarea {...props} name={name} rows={3} maxLength={2000}
        value={current[key]} onChange={(event) => change(event.currentTarget.value)} />
        : <span className={units[key] ? 'consignment-unit' : undefined}><Input {...props} name={name} required={required} value={current[key]}
          type={key === 'email' || key === 'phone' ? (key === 'phone' ? 'tel' : 'email') : 'text'}
          inputMode={key === 'price' ? 'decimal' : numericFields.includes(key) ? 'numeric' : undefined}
          autoComplete={group === 'owner' ? autocomplete[key as keyof ConsignmentOwner] : undefined}
          placeholder={key === 'equipmentType' ? t(`${base}.equipmentExample`) : undefined}
          maxLength={key === 'year' ? 4 : numericFields.includes(key) ? 12 : 160}
          onChange={(event) => change(event.currentTarget.value)} />
          {units[key] && <span aria-hidden="true">{units[key]}</span>}
        </span>}
    </FormField>
  }

  function review(index: number, values: readonly [string, string][]) {
    return <section className="consignment-review">
      <div><h4>{t(`${base}.steps.${stepKeys[index]}`)}</h4>
        <Button variant="ghost" aria-label={t(`${base}.editStep`, { step: t(`${base}.steps.${stepKeys[index]}`) })}
          onClick={() => {
            if (index !== 2) go(index)
            else form.current?.querySelector<HTMLElement>('[name="owner-ownerType"]:checked, [name="owner-ownerType"]')?.focus()
          }}>{t(`${base}.edit`)}</Button>
      </div>
      {values.length ? <dl>{values.map(([key, value]) => <div key={key}>
        <dt>{label(key)}</dt><dd>{choices[key] ? optionLabel(key, value) : value}</dd>
      </div>)}</dl> : <p>{t(`${base}.nothingAdded`)}</p>}
    </section>
  }

  const vehicleValues = vehicleFields(draft.vehicle.category).map((key): [keyof ConsignmentVehicle, string] => [key, draft.vehicle[key]])
  const notesValues = Object.entries(draft.notes).concat([
    ['photos', String(draft.photos.length)],
    ['documents', String(draft.documents.length)],
  ])
  const ownerValues = ownerFields(draft.owner.ownerType).map((key) => [key, draft.owner[key]])
  const filled = (pairs: string[][]) => pairs.filter((pair): pair is [string, string] => Boolean(pair[1].trim()))

  if (status === 'sent') return <div className="consignment-panel">
    <p role="status">{t(`${base}.sent`)}</p>
    <Button onClick={() => { setStatus('idle'); go(0) }}>{t(`${base}.newInquiry`)}</Button>
  </div>

  return <form className="consignment-panel" noValidate onSubmit={submit} ref={form} aria-labelledby="consignment-form-heading">
    <FormStepper current={step} label={t(`${base}.progress`)} steps={stepKeys.map((key) => t(`${base}.steps.${key}`))}
      disabled={status === 'loading'} onBack={go} />
    <h3 ref={heading} tabIndex={-1}>{t(`${base}.titles.${stepKeys[step]}`)}</h3>
    <p>{t(`${base}.descriptions.${stepKeys[step]}`)}</p>
    {step !== 1 && <p className="field-hint">{t(`${base}.requiredHint`)}</p>}
    <fieldset className="consignment-step" key={step} disabled={status === 'loading'} aria-label={t(`${base}.steps.${stepKeys[step]}`)}>
    {step === 0 && <div className="consignment-fields">
      {field('vehicle', 'category')}
      {draft.vehicle.category && vehicleFields(draft.vehicle.category).filter((key) => key !== 'category').map((key) => field('vehicle', key))}
    </div>}
    {step === 1 && <div className="consignment-media-fields">
      <p className="field-hint">{t(`${base}.photoTips.${draft.vehicle.category === 'equipment' ? 'equipment' : 'road'}`)}</p>
      {(['photos', 'documents'] as const).map((kind) => <Attachments key={kind} kind={kind} files={draft[kind]}
        otherFiles={draft[kind === 'photos' ? 'documents' : 'photos']}
        onChange={(files) => setDraft((previous) => ({ ...previous, [kind]: files }))} />)}
      {Object.keys(draft.notes).map((key) => field('notes', key))}
      <p className="field-hint">{t(`${base}.mediaHint`)}</p>
    </div>}
    {step === 2 && <div className="consignment-fields">{ownerFields(draft.owner.ownerType).map((key) => field('owner', key))}</div>}
    {step === 2 && <details className="consignment-reviews">
      <summary>{t(`${base}.steps.review`)}<ChevronDown size={18} aria-hidden="true" /></summary>
        {review(0, filled(vehicleValues))}
        {review(1, filled(notesValues))}
        {review(2, filled(ownerValues))}
    </details>}
    </fieldset>
    {step === 2 && <>
      {status === 'error' && <p className="field-error" role="alert">{t(`${base}.sendError`)}</p>}
      <PrivacyNotice />
    </>}
    <div className="consignment-form-actions">
      {step > 0 && <Button variant="outline" disabled={status === 'loading'} onClick={() => go(step - 1)}>
        <ArrowLeft size={17} aria-hidden="true" />{t(`${base}.previous`)}
      </Button>}
      <Button type="submit" ref={submitButton} className="consignment-next consignment-gold" loading={status === 'loading'}>
        {t(`${base}.${step < 2 ? 'next' : status === 'loading' ? 'sending' : 'send'}`)}
        {step < 2 && <ArrowRight size={17} aria-hidden="true" />}
      </Button>
    </div>
    {status === 'offline' && <UnavailableNotice onDismiss={() => { setStatus('idle'); submitButton.current?.focus() }} />}
  </form>
}
