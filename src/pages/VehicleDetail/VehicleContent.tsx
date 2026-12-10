import { useTranslation } from 'react-i18next'
import { sitePath } from '../../config/base'
import { detailItems, equipmentGroups, localized } from '../../catalogue/vehicleDetails'
import { SpecificationItem } from '../../components/vehicles/Catalogue'
import type { Language } from '../../routes/paths'
import type { DescriptionSection, VehicleProfile } from '../../types/vehicle'

const descriptionSections = ['condition', 'history', 'maintenance', 'highlights', 'additional'] as const satisfies readonly DescriptionSection[]
const equipmentLimit = 5
const publicPdf = /^\/assets\/documents\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.pdf$/i

export function VehicleContent({ vehicle, language }: { vehicle: VehicleProfile; language: Language }) {
  const { t } = useTranslation()
  const items = detailItems(vehicle, language, t)
  const introduction = localized(vehicle.description, language)
  const descriptions = descriptionSections.flatMap((key) => {
    const text = localized(vehicle.descriptionSections?.[key], language)
    return text ? [{ key, text }] : []
  })
  const groups = equipmentGroups[vehicle.category].flatMap((key) => {
    const options = (vehicle.equipment?.[key] ?? []).flatMap((item) => {
      const text = localized(item, language)
      return text ? [text] : []
    })
    return options.length ? [{ key, options }] : []
  })
  const documents = vehicle.publicDocuments?.filter(({ src }) => publicPdf.test(src)) ?? []

  return (
    <>
      {!!items.length && <section className="detail-section" aria-labelledby="detail-specs">
        <h2 className="type-h2" id="detail-specs">{t('vehicleDetail.technical')}</h2>
        <dl className="detail-spec-grid">
          {items.map(({ key, label, value }) => <SpecificationItem key={key} label={label} value={value} />)}
        </dl>
      </section>}
      {(introduction || !!descriptions.length) && <section className="detail-section detail-description" aria-labelledby="detail-description">
        <h2 className="type-h2" id="detail-description">{t('vehicleDetail.description')}</h2>
        {introduction && <p>{introduction}</p>}
        {descriptions.map(({ key, text }) => <div key={key}>
          <h3 className="type-h4">{t(`vehicleDetail.descriptionParts.${key}`)}</h3>
          <p>{text}</p>
        </div>)}
      </section>}
      {!!groups.length && <section className="detail-section" aria-labelledby="detail-equipment">
        <h2 className="type-h2" id="detail-equipment">{t('vehicleDetail.equipment')}</h2>
        <div className="detail-equipment-grid">
          {groups.map(({ key, options }) => <div key={key}>
            <h3 className="type-h4">{t(`vehicleDetail.groups.${key}`)}</h3>
            <ul>{options.slice(0, equipmentLimit).map((text, index) => <li key={index}>{text}</li>)}</ul>
            {options.length > equipmentLimit && <details>
              <summary>{t('vehicleDetail.moreEquipment', { count: options.length - equipmentLimit })}</summary>
              <ul>{options.slice(equipmentLimit).map((text, index) => <li key={index}>{text}</li>)}</ul>
            </details>}
          </div>)}
        </div>
      </section>}
      {!!documents.length && <section className="detail-section" aria-labelledby="detail-documents">
        <h2 className="type-h2" id="detail-documents">{t('vehicleDetail.documents')}</h2>
        <ul className="detail-documents">
          {documents.map(({ title, kind, src }) => <li key={src}>
            <a className="text-link" href={sitePath(src)}>{localized(title, language) ?? t(`vehicleDetail.documentKinds.${kind}`)} (PDF)</a>
          </li>)}
        </ul>
      </section>}
    </>
  )
}
