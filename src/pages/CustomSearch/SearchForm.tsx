import { ArrowLeft, ArrowRight, ChevronDown, ListFilter } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { FormError, FormField, Input, Select, Textarea } from '../../components/forms/Controls'
import { FormStepper } from '../../components/forms/FormStepper'
import { PrivacyNotice } from '../../components/forms/PrivacyNotice'
import { UnavailableNotice } from '../../components/forms/UnavailableNotice'
import { Button } from '../../components/ui/Button'
import { categoryIcons } from '../../components/vehicles/categoryIcons'
import { publicConfig } from '../../config/public'
import { budgetFields, criteriaByCategory, numericSearchFields, projectFields, referenceLimit, requiredSearchFields,
  searchCategories, searchContactFields, searchOptions, searchPreferences } from '../../config/vehicleSearch'
import { languageConfig, type Language } from '../../routes/paths'
import { sendVehicleSearchInquiry } from '../../services/vehicleSearchInquiry'
import type { SearchField, VehicleSearchDraft, VehicleSearchInquiry } from '../../types/vehicleSearch'
import { referenceLines, searchNumber, searchYearRange, validateSearch } from './searchValidation'

export const searchIcons = { ...categoryIcons, other: ListFilter }
const titles = ['vehicle', 'criteria', 'budget', 'contact'] as const
const inputHints: Partial<Record<SearchField, string>> = { firstName: 'given-name', lastName: 'family-name', company: 'organization',
  email: 'email', phone: 'tel', city: 'address-level2' }
const textareas: readonly SearchField[] = ['equipment', 'accessories', 'details', 'essential', 'alternatives', 'references']

export function useSearchDraft(category: VehicleSearchDraft['category']) {
  const [draft, setDraft] = useState<VehicleSearchDraft>({ category, values: {} })
  const [step, setStep] = useState(0)
  const [status, setStatus] = useState<'idle' | 'loading' | 'offline' | Awaited<ReturnType<typeof sendVehicleSearchInquiry>>>('idle')
  return { draft, setDraft, step, setStep, status, setStatus }
}

export function SearchForm({ state, language }: { state: ReturnType<typeof useSearchDraft>; language: Language }) {
  const { t } = useTranslation()
  const { draft, setDraft, step, setStep, status, setStatus } = state
  const { category, values } = draft
  const [issues, setIssues] = useState<ReturnType<typeof validateSearch>>({})
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [projectOpen, setProjectOpen] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const sending = useRef(false)
  const submitButton = useRef<HTMLButtonElement>(null)
  const categoryErrorId = useId()
  const categoryError = !category && issues.category
  const copy = (key: string) => t(`vehicleSearch.form.${key}`)
  const label = (field: SearchField) => t(`vehicleSearch.fields.${field}`)
  const option = (key: string) => t(`vehicleSearch.options.${key}`)
  const [basic, advanced] = criteriaByCategory[category || 'other']
  const activeProject = projectFields.filter((field) => field !== 'destinationOther' || values.destination === 'other')
  const contacts = searchContactFields(values.profile, values.country)
  const stepFields: readonly (readonly SearchField[])[] = [
    searchPreferences, [...basic, ...advanced], [...budgetFields, ...activeProject, 'references'], contacts,
  ]

  function navigate(index: number, errors: typeof issues = {}) {
    setIssues(errors)
    if (index === 1 && advanced.some((field) => errors[field])) setAdvancedOpen(true)
    if (index === 2 && errors.references) setProjectOpen(true)
    setStep(index)
    if (!sending.current) setStatus('idle')
    requestAnimationFrame(() => (form.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? heading.current)?.focus())
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending.current) return
    for (const index of step < 3 ? [step] : [0, 1, 2, 3]) {
      const errors = validateSearch(draft, stepFields[index], index)
      if (Object.keys(errors).length) { navigate(index, errors); return }
    }
    if (step < 3) { navigate(step + 1); return }
    if (!category) return
    if (!publicConfig.vehicleSearchApiEnabled) { setStatus('offline'); return }
    function picked<K extends SearchField>(fields: readonly K[]): Partial<Record<K, string>> {
      const result: Partial<Record<K, string>> = {}
      for (const field of fields) {
        const value = values[field]?.trim()
        if (value) result[field] = value
      }
      return result
    }
    const inquiry: VehicleSearchInquiry = {
      category,
      preferences: picked(searchPreferences),
      criteria: picked([...basic, ...advanced]),
      budget: { currency: 'EUR', minimum: values.budgetMin?.trim() ? searchNumber(values.budgetMin.trim()) : undefined,
        maximum: values.budgetMax?.trim() ? searchNumber(values.budgetMax.trim()) : undefined,
        flexible: values.flexible ? values.flexible === 'yes' : undefined,
        tax: values.tax === 'ht' || values.tax === 'ttc' ? values.tax : undefined },
      project: picked(activeProject),
      references: referenceLines(values.references),
      contact: picked(contacts),
      language: languageConfig[language].tag,
    }
    sending.current = true
    setStatus('loading')
    try {
      const result = await sendVehicleSearchInquiry(inquiry)
      if (result === 'sent') setDraft({ category: '', values: {} })
      setStatus(result)
    } finally { sending.current = false }
  }

  function renderField(field: SearchField) {
    const required = requiredSearchFields.includes(field)
    const value = values[field] ?? ''
    const options = searchOptions[field]
    const hint = field === 'references' ? t('vehicleSearch.form.linksHint', { count: referenceLimit }) : undefined
    const error = issues[field] ? t(`vehicleSearch.errors.${issues[field]}`, { ...searchYearRange, count: referenceLimit }) : undefined
    const update = (value: string) => {
      setDraft((current) => ({ ...current, values: { ...current.values, [field]: value } }))
      setIssues((current) => ({ ...current, [field]: undefined }))
    }
    return <FormField key={field} label={label(field) + (required ? ' *' : '')} hint={hint} error={error}>
      {(props) => options ? <Select {...props} required={required} name={field} value={value}
        onChange={(event) => update(event.currentTarget.value)}>
        <option value="">{copy(required ? 'select' : 'any')}</option>
        {options.map((key) => <option value={key} key={key}>{option(key)}</option>)}
      </Select> : textareas.includes(field) ? <Textarea {...props} name={field} value={value}
        maxLength={field === 'references' ? 4096 : 2000} rows={3} onChange={(event) => update(event.currentTarget.value)} />
        : <Input {...props} name={field} required={required} value={value} autoComplete={inputHints[field]}
          type={field === 'email' ? 'email' : field === 'phone' ? 'tel' : field === 'deadline' ? 'date' : 'text'}
          inputMode={numericSearchFields.includes(field) ? 'decimal' : undefined}
          maxLength={field === 'email' ? 254 : numericSearchFields.includes(field) ? 12 : 160}
          onChange={(event) => update(event.currentTarget.value)} />}
    </FormField>
  }

  if (status === 'sent') return <div className="search-panel">
    <p role="status">{copy('sent')}</p>
    <Button onClick={() => navigate(0)}>{copy('restart')}</Button>
  </div>

  return <form className="search-panel" noValidate ref={form} onSubmit={submit} aria-labelledby="search-form-title">
    <FormStepper current={step} label={copy('progress')} steps={titles.map((key) => copy(`steps.${key}`))}
      disabled={status === 'loading'} onBack={navigate} />
    <h3 ref={heading} tabIndex={-1}>{t('vehicleSearch.form.stepTitle', { number: step + 1, title: copy(`steps.${titles[step]}`) })}</h3>
    <p className="field-hint">{copy(step === 1 ? 'criteriaHint' : step === 2 ? 'budgetHint' : 'requiredHint')}</p>
    <fieldset key={step} className="search-inputs" disabled={status === 'loading'} aria-label={copy(`steps.${titles[step]}`)}>
      {step === 0 && <>
        <fieldset className="search-category-options" aria-describedby={categoryError ? categoryErrorId : undefined}>
          <legend className="field-label">{copy('choose')} *</legend>
          <div>{searchCategories.map((key) => {
            const Icon = searchIcons[key]
            return <label key={key}>
              <input type="radio" name="category" value={key} checked={category === key} required aria-invalid={Boolean(categoryError)}
                onChange={() => { setDraft((current) => ({ ...current, category: key })); setIssues({}) }} />
              <Icon size={20} aria-hidden="true" /><span>{t(`vehicleSearch.categories.${key}.title`)}</span>
            </label>
          })}</div>
          {categoryError && <FormError id={categoryErrorId}>{t('vehicleSearch.errors.required')}</FormError>}
          {category && <p className="field-hint">{t(`vehicleSearch.categories.${category}.description`)}</p>}
        </fieldset>
        <div className="search-fields">{searchPreferences.map(renderField)}</div>
      </>}
      {step === 1 && <>
        <div className="search-fields">{basic.map(renderField)}</div>
        {advanced.length > 0 && <details className="search-expand" open={advancedOpen} onToggle={(event) => setAdvancedOpen(event.currentTarget.open)}>
          <summary>{copy('advanced')}</summary><div className="search-fields">{advanced.map(renderField)}</div>
        </details>}
      </>}
      {step === 2 && <>
        <div className="search-fields">{budgetFields.map(renderField)}
          {renderField('deadline')}{renderField('destination')}{values.destination === 'other' && renderField('destinationOther')}
        </div>
        <details className="search-expand" open={projectOpen} onToggle={(event) => setProjectOpen(event.currentTarget.open)}>
          <summary>{copy('extras')}</summary>
          <div className="search-notes">{(['details', 'essential', 'alternatives', 'references'] as const).map(renderField)}</div>
        </details>
      </>}
      {step === 3 && <>
        <div className="search-fields">{contacts.map(renderField)}</div>
        <details className="search-review">
          <summary>{copy('review')}<ChevronDown size={18} aria-hidden="true" /></summary>
          {stepFields.slice(0, 3).map((fields, index) => {
            const filled = fields.filter((field) => values[field]?.trim())
            const title = copy(`steps.${titles[index]}`)
            return <section key={index}>
              <div><h4>{title}</h4><Button variant="ghost" onClick={() => navigate(index)}
                aria-label={t('vehicleSearch.form.editStep', { title })}>{copy('edit')}</Button></div>
              <dl>
                {index === 0 && category && <div><dt>{copy('choose')}</dt><dd>{t(`vehicleSearch.categories.${category}.title`)}</dd></div>}
                {filled.map((key) => <div key={key}><dt>{label(key)}</dt><dd>
                  {searchOptions[key] ? option(values[key] ?? '') : values[key]}</dd></div>)}
              </dl>
              {index > 0 && !filled.length && <p className="field-hint">{copy('empty')}</p>}
            </section>
          })}
        </details>
      </>}
    </fieldset>
    {step === 3 && <>
      {(status === 'network' || status === 'server' || status === 'validation') &&
        <p role="alert" className="field-error">{t(`vehicleSearch.errors.${status}`)}</p>}
      <PrivacyNotice />
    </>}
    <div className="search-actions">
      {step > 0 && <Button variant="outline" disabled={status === 'loading'} onClick={() => navigate(step - 1)}>
        <ArrowLeft size={17} aria-hidden="true" />{copy('previous')}
      </Button>}
      <Button type="submit" ref={submitButton} className="search-next" loading={status === 'loading'}>
        {copy(step < 3 ? 'next' : status === 'loading' ? 'sending' : 'send')}
        {step < 3 && <ArrowRight size={17} aria-hidden="true" />}
      </Button>
    </div>
    {status === 'offline' && <UnavailableNotice onDismiss={() => { setStatus('idle'); submitButton.current?.focus() }} />}
  </form>
}
