import { ChevronDown } from 'lucide-react'

export function FaqItems({ items }: { items: readonly (readonly [string, string])[] }) {
  return <div className="faq-items">{items.map(([question, answer]) => <details key={question}>
    <summary>{question}<ChevronDown size={20} aria-hidden="true" /></summary>
    <p>{answer}</p>
  </details>)}</div>
}
