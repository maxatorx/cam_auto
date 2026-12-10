import { Check } from 'lucide-react'
import './form-stepper.css'

export function FormStepper({ steps, current, label, disabled, onBack }: {
  steps: readonly string[]
  current: number
  label: string
  disabled?: boolean
  onBack: (index: number) => void
}) {
  return <ol className="form-stepper" role="list" aria-label={label}>
    {steps.map((step, index) => {
      const done = index < current
      const content = <><span className="form-stepper__marker" aria-hidden="true">
        {done ? <Check size={18} /> : index + 1}
      </span><span>{step}</span></>
      return <li key={step} data-done={done} aria-current={index === current ? 'step' : undefined}>
        {done ? <button type="button" disabled={disabled} onClick={() => onBack(index)}>{content}</button>
          : <span className="form-stepper__item">{content}</span>}
      </li>
    })}
  </ol>
}
