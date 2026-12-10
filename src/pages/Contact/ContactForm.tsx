import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Input, Select, Textarea, FormField, FormError } from '../../components/forms/Controls'
import { PrivacyNotice } from '../../components/forms/PrivacyNotice'
import { UnavailableNotice } from '../../components/forms/UnavailableNotice'
import { Button } from '../../components/ui/Button'
import { company } from '../../config/company'
import { sitePath } from '../../config/base'
import { publicConfig } from '../../config/public'
import { useCurrentPage } from '../../routes/current'
import { localePath } from '../../routes/paths'
import { contactMessageLimit, fields, readContactRequest, sendContactRequest, services, type Field, type Service, type VehicleRequestContext } from './contactRequest'
import { rentalDateIssues, todayInFrance } from './rentalDates'
import './contact.css'

const inputs = [
  { name: 'firstName', autoComplete: 'given-name', maxLength: 80, required: true },
  { name: 'lastName', autoComplete: 'family-name', maxLength: 80, required: true },
  { name: 'email', type: 'email', autoComplete: 'email', maxLength: 254, required: true },
  { name: 'phone', type: 'tel', autoComplete: 'tel', maxLength: 32, required: false },
  { name: 'company', autoComplete: 'organization', maxLength: 120, required: false },
] as const

type Issue = 'required' | 'email' | 'phone' | 'length' | 'dateInvalid' | 'datePast' | 'dateOrder' | 'dateMinimum'
type FormFieldName = Field | 'startDate' | 'endDate'
export type RentalRequestContext = { offerId: string; vehicleId: string; reference?: string; slug: string; title: string; minimumDays?: number; demo?: boolean }
type Status = 'idle' | 'sending' | 'sent' | 'failed' | 'offline'

export function ContactForm({ vehicle, rental, initialService, standalone = false }: {
  vehicle?: VehicleRequestContext; rental?: RentalRequestContext; initialService?: Service; standalone?: boolean
}) {
  const { t } = useTranslation()
  const { language } = useCurrentPage()
  const form = useRef<HTMLFormElement>(null)
  const draftField = useRef<HTMLTextAreaElement>(null)
  const submitButton = useRef<HTMLButtonElement>(null)
  const pending = useRef(false)
  const [service, setService] = useState<Service | ''>(initialService ?? '')
  const [issues, setIssues] = useState<Partial<Record<FormFieldName, Issue>>>({})
  const [focusField, setFocusField] = useState<FormFieldName>()
  const [startDate, setStartDate] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [draft, setDraft] = useState<string>()
  const [message, setMessage] = useState('')
  const demo = vehicle?.demo || rental?.demo
  const apiEnabled = publicConfig.contactApiEnabled && !demo
  const requestService = rental ? 'rental' : vehicle ? (vehicle.intent === 'export' ? 'export' : 'purchase') : service
  const rentalRequest = requestService === 'rental'
  const heading = t(rentalRequest ? 'rental.inquiryTitle' : vehicle ? 'vehicleDetail.inquiryHeading' : 'contactForm.title')
  const today = todayInFrance()
  const label = (name: Field, required: boolean) => `${t(`contactForm.fields.${name}`)} ${required ? '*' : t('contactForm.optional')}`
  const error = (name: FormFieldName) => {
    const issue = issues[name]
    return issue?.startsWith('date')
      ? t(`rental.errors.${issue}`, { count: rental?.minimumDays ?? 0 })
      : issue && t(`contactForm.errors.${issue}`)
  }

  useLayoutEffect(() => {
    if (!focusField) return
    const input = form.current?.elements.namedItem(focusField)
    if (input instanceof HTMLElement) input.focus()
    else if (input instanceof RadioNodeList && input[0] instanceof HTMLElement) input[0].focus()
    setFocusField(undefined)
  }, [focusField])

  useLayoutEffect(() => {
    if (draft && demo) draftField.current?.focus()
  }, [draft, demo])

  function update(event: FormEvent<HTMLFormElement>) {
    const target = event.target as HTMLInputElement
    const name = target.name as FormFieldName
    if (issues[name] || name === 'startDate') setIssues((current) => ({
      ...current, [name]: undefined, ...(name === 'startDate' ? { endDate: undefined } : {}),
    }))
    if (draft) setDraft(undefined)
    if (status === 'failed' || status === 'sent' || status === 'offline') setStatus('idle')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return
    const element = event.currentTarget
    const values = readContactRequest(element)
    if (vehicle) {
      const { id, reference, slug, title, intent } = vehicle
      values.vehicle = { id, reference, slug, title, intent }
      values.service = requestService
      values.subject = t(`vehicleDetail.intents.${intent}`, { title })
    }
    if (rentalRequest) {
      const raw = new FormData(element)
      const audience = raw.get('customerType')
      values.service = 'rental'
      values.subject ||= rental ? t('rental.contextSubject', { title: rental.title }) : t('rental.inquiryTitle')
      values.rental = {
        startDate: String(raw.get('startDate') ?? ''),
        endDate: String(raw.get('endDate') ?? ''),
        customerType: audience === 'private' || audience === 'business' ? audience : undefined,
        additionalInformation: String(raw.get('additionalInformation') ?? '').trim() || undefined,
        offerId: rental?.offerId, vehicleId: rental?.vehicleId, reference: rental?.reference, slug: rental?.slug,
      }
    }
    const nextIssues: Partial<Record<FormFieldName, Issue>> = {}

    for (const name of fields) {
      const control = element.elements.namedItem(name)
      if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement)) continue
      if (control.required && !values[name]) nextIssues[name] = 'required'
      else if (control.validity.typeMismatch) nextIssues[name] = 'email'
      else if (control.validity.tooLong) nextIssues[name] = 'length'
    }
    if (!services.some((option) => option === values.service)) nextIssues.service = 'required'
    if (values.message.length > contactMessageLimit) nextIssues.message = 'length'
    if (values.rental) Object.assign(nextIssues, rentalDateIssues(values.rental.startDate, values.rental.endDate, todayInFrance(), rental?.minimumDays))
    if (values.phone && (!/^\+?[\d\s().-]+$/.test(values.phone) || values.phone.replace(/\D/g, '').length < 6)) {
      nextIssues.phone = 'phone'
    }

    setIssues(nextIssues)
    const firstInvalid = ([...fields.filter((name) => name !== 'message'), 'startDate', 'endDate', 'message'] as const)
      .find((name) => nextIssues[name])
    if (firstInvalid) {
      setFocusField(firstInvalid)
      return
    }

    if (!apiEnabled) {
      const lines = [
        `${t('contactForm.fields.firstName')} / ${t('contactForm.fields.lastName')}: ${values.firstName} ${values.lastName}`,
        `${t('contactForm.fields.email')}: ${values.email}`,
        ...(['phone', 'company'] as const).flatMap((name) => values[name] ? [`${t(`contactForm.fields.${name}`)}: ${values[name]}`] : []),
        `${t('contactForm.fields.service')}: ${t(`contactForm.services.${values.service}`)}`,
        ...(vehicle ? [
          `${t('vehicleDetail.reference')}: ${vehicle.reference ?? vehicle.id}`,
          `${t('vehicleDetail.vehicleId')}: ${vehicle.id}`,
          `${t('vehicleDetail.shareLink')}: ${new URL(sitePath(localePath('saleVehicle', language, vehicle.slug)), window.location.origin).href}`,
        ] : []),
        ...(values.rental ? [
          `${t('rental.startDate')}: ${values.rental.startDate}`,
          `${t('rental.endDate')}: ${values.rental.endDate}`,
          ...(values.rental.customerType ? [t(`rental.${values.rental.customerType}`)] : []),
          ...(rental ? [
            `${t('vehicleDetail.reference')}: ${rental.reference ?? rental.offerId}`,
            `${t('rental.offerId')}: ${rental.offerId}`,
            `${t('vehicleDetail.vehicleId')}: ${rental.vehicleId}`,
          ] : []),
          ...(values.rental.additionalInformation ? [`${t('rental.additional')}: ${values.rental.additionalInformation}`] : []),
        ] : []),
        '',
        values.message,
      ]
      setDraft([values.subject.replace(/[\r\n]/g, ' '), '', ...lines].join('\n'))
      if (!demo) setStatus('offline')
      return
    }

    pending.current = true
    setStatus('sending')
    try {
      await sendContactRequest(values, language)
      element.reset()
      setService(initialService ?? '')
      setStartDate('')
      setMessage('')
      setStatus('sent')
    } catch {
      setStatus('failed')
    } finally {
      pending.current = false
    }
  }

  return (
    <form className="contact-form" ref={form} onSubmit={submit} onChange={update} noValidate aria-labelledby="contact-form-heading">
      <h2 className="type-h2" id="contact-form-heading" tabIndex={-1}>{heading}</h2>
      {vehicle && <p className="detail-form-context">{vehicle.title} · {t('vehicleDetail.reference')} {vehicle.reference ?? vehicle.id}</p>}
      {rental && <p className="detail-form-context">{rental.title} · {t('vehicleDetail.reference')} {rental.reference ?? rental.offerId}</p>}
      <p className="contact-form__intro">{t('contactForm.required')}</p>
      <fieldset disabled={status === 'sending'} className="contact-form__fields" aria-label={heading}>
        {inputs.filter(({ name }) => !vehicle || name !== 'company').map(({ name, required, ...input }) => (
          <FormField key={name} label={label(name, required)} error={error(name)}>
            {(props) => <Input {...props} {...input} name={name} required={required} />}
          </FormField>
        ))}
        {!vehicle && !rental && <>{standalone ? <fieldset className="contact-service contact-form__wide"
          aria-describedby={issues.service ? 'contact-service-error' : undefined}>
          <legend className="field-label">{label('service', true)}</legend>
          <div className="contact-service__choices">
            {services.map((option) => <label key={option}>
              <input type="radio" name="service" value={option} checked={service === option} required
                aria-invalid={Boolean(issues.service)} onChange={() => { setService(option); if (option !== 'rental') setStartDate('') }} />
              <span>{t(`contactForm.services.${option}`)}</span>
            </label>)}
          </div>
          {issues.service && <FormError id="contact-service-error">{error('service')}</FormError>}
        </fieldset> : <FormField label={label('service', true)} error={error('service')}>
          {(props) => <Select {...props} name="service" required value={service}
            onChange={(event) => {
              const next = event.currentTarget.value as Service | ''
              setService(next)
              if (next !== 'rental') setStartDate('')
            }}>
            <option value="" disabled>{t('contactForm.select')}</option>
            {services.map((option) => <option key={option} value={option}>{t(`contactForm.services.${option}`)}</option>)}
          </Select>}
        </FormField>}
        {!rentalRequest && <div className="contact-form__wide">
          <FormField label={label('subject', true)} error={error('subject')}>
            {(props) => <Input {...props} name="subject" required maxLength={140} />}
          </FormField>
        </div>}</>}
        {rentalRequest && <>
          <FormField label={`${t('rental.startDate')} *`} error={error('startDate')}>
            {(props) => <Input {...props} type="date" name="startDate" min={today} required
              onChange={(event) => setStartDate(event.currentTarget.value)} />}
          </FormField>
          <FormField label={`${t('rental.endDate')} *`} error={error('endDate')}
            hint={rental?.minimumDays ? t('rental.minimumHint', { count: rental.minimumDays }) : undefined}>
            {(props) => <Input {...props} type="date" name="endDate" min={startDate && startDate > today ? startDate : today} required />}
          </FormField>
          <FormField label={`${t('rental.customerType')} ${t('contactForm.optional')}`}>
            {(props) => <Select {...props} name="customerType" defaultValue="">
              <option value="">{t('rental.chooseCustomer')}</option>
              <option value="private">{t('rental.private')}</option>
              <option value="business">{t('rental.business')}</option>
            </Select>}
          </FormField>
          <FormField label={`${t('rental.additional')} ${t('contactForm.optional')}`}>
            {(props) => <Input {...props} name="additionalInformation" maxLength={300} />}
          </FormField>
        </>}
        <div className="contact-form__wide">
          <FormField label={label('message', true)} error={error('message')}
            hint={standalone ? undefined : vehicle ? t('vehicleDetail.inquiryHint') : requestService ? t(`contactForm.hints.${requestService}`) : undefined}>
            {(props) => <Textarea {...props} name="message" rows={5} required maxLength={contactMessageLimit} value={message}
              onChange={(event) => setMessage(event.currentTarget.value)}
              placeholder={standalone ? t(requestService ? `contactForm.hints.${requestService}` : 'contactPage.messagePlaceholder') : undefined}
              aria-describedby={standalone ? [props['aria-describedby'], 'contact-message-count'].filter(Boolean).join(' ') : props['aria-describedby']} />}
          </FormField>
          {standalone && <p className="contact-message-count" id="contact-message-count">
            {t('contactPage.messageCount', { current: message.length, max: contactMessageLimit })}
          </p>}
        </div>
      </fieldset>
      {rentalRequest && <p className="contact-form__intro">{t('rental.requestOnly')}</p>}
      <PrivacyNotice />
      <Button type="submit" ref={submitButton} className={standalone ? 'contact-submit' : undefined} loading={status === 'sending'}>
        {standalone ? t('contactPage.send')
          : t(rentalRequest ? (apiEnabled ? 'rental.send' : 'rental.prepare') : apiEnabled ? 'contactForm.send' : 'contactForm.prepare')}
      </Button>
      <div className="contact-form__status" role="status">
        {status === 'sending' && t('contactForm.sending')}
        {status === 'sent' && t(rentalRequest ? 'rental.sent' : 'contactForm.sent')}
        {demo && draft && t('vehicleDetail.demoDraft')}
      </div>
      {status === 'offline' && <UnavailableNotice
        onDismiss={() => { setStatus('idle'); setDraft(undefined); submitButton.current?.focus() }}>
        {draft && <details>
          <summary>{t('contactForm.showDraft')}</summary>
          <Textarea readOnly rows={5} aria-label={t('contactForm.showDraft')} value={draft} />
        </details>}
      </UnavailableNotice>}
      {status === 'failed' && <p className="field-error" role="alert">{t('contactForm.failed')}{' '}
        <a className="text-link" href={`tel:${company.phone.international}`}>{company.phone.label}</a>
      </p>}
      {demo && draft && (
        <div className="contact-form__draft">
          <details open>
            <summary>{t('contactForm.showDraft')}</summary>
            <Textarea ref={draftField} readOnly rows={7} aria-label={t('contactForm.showDraft')} value={draft} />
          </details>
        </div>
      )}
    </form>
  )
}
