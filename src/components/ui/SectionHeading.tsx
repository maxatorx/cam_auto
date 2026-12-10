export function SectionHeading({ id, children }: { id: string; children: string }) {
  return <h2 className="section-title type-h2" id={id}>{children}</h2>
}
