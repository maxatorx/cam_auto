import { useId, type ComponentProps, type ReactNode } from 'react'

type ControlState = 'success' | 'error'
type State = { state?: ControlState }

export function Input({ state, type = 'text', ...props }: ComponentProps<'input'> & State) {
  return <input {...props} type={type} className={`control ${props.className ?? ''}`} data-state={state} aria-invalid={state === 'error' || props['aria-invalid']} />
}

export function Textarea({ state, ...props }: ComponentProps<'textarea'> & State) {
  return <textarea {...props} className={`control ${props.className ?? ''}`} data-state={state} aria-invalid={state === 'error' || props['aria-invalid']} />
}

export function Select({ state, ...props }: ComponentProps<'select'> & State) {
  return <select {...props} className={`control ${props.className ?? ''}`} data-state={state} aria-invalid={state === 'error' || props['aria-invalid']} />
}

export function Checkbox({ label, state, ...props }: Omit<ComponentProps<'input'>, 'type'> & State & { label: string }) {
  return <label className="choice" data-state={state}>
    <input {...props} type="checkbox" aria-invalid={state === 'error' || props['aria-invalid']} />
    <span>{label}</span>
  </label>
}

export function RadioGroup({ legend, name, options, value, defaultValue, onChange, required, disabled, error, success }: {
  legend: string
  name: string
  options: readonly { value: string; label: string; disabled?: boolean }[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  required?: boolean
  disabled?: boolean
  error?: string
  success?: string
}) {
  const id = useId()
  return (
    <fieldset className="field" disabled={disabled} aria-describedby={error || success ? id : undefined}>
      <legend className="field-label">{legend}</legend>
      {options.map((option) => (
        <label className="choice" key={option.value}>
          <input type="radio" name={name} value={option.value} disabled={option.disabled}
            checked={value === undefined ? undefined : value === option.value}
            defaultChecked={value === undefined ? defaultValue === option.value : undefined}
            required={required} aria-invalid={!!error} onChange={(event) => onChange?.(event.currentTarget.value)} />
          <span>{option.label}</span>
        </label>
      ))}
      {error ? <FormError id={id}>{error}</FormError> :
        success && <p className="field-success" id={id} aria-live="polite">{success}</p>}
    </fieldset>
  )
}

export function FileUpload(props: Omit<ComponentProps<typeof Input>, 'type' | 'value' | 'defaultValue'>) {
  return <Input {...props} type="file" />
}

export function FormError({ id, children }: { id: string; children: ReactNode }) {
  return <p id={id} className="field-error" aria-live="polite">{children}</p>
}

type FieldControl = {
  id: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
  state?: ControlState
}

export function FormField({ label, hint, error, success, children }: {
  label: string; hint?: string; error?: string; success?: string
  children: (props: FieldControl) => ReactNode
}) {
  const id = useId()
  const message = error || success
  const description = [hint && `${id}-hint`, message && `${id}-message`].filter(Boolean).join(' ')
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label}</label>
      {children({ id, 'aria-describedby': description || undefined, 'aria-invalid': error ? true : undefined,
        state: error ? 'error' : success ? 'success' : undefined })}
      {hint && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
      {error ? <FormError id={`${id}-message`}>{error}</FormError> :
        success && <p className="field-success" id={`${id}-message`} aria-live="polite">{success}</p>}
    </div>
  )
}
