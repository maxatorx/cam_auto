import { CataloguePage } from '../../components/vehicles/CataloguePage'
import { fetchSalesCatalogue } from '../../services/salesCatalogue'
import { SalesVehicleCard } from './SalesVehicleCard'

export function Sales() {
  return <CataloguePage mode="sales" fetchCatalogue={fetchSalesCatalogue}
    itemKey={(vehicle) => vehicle.id} renderCard={(vehicle, language) => <SalesVehicleCard vehicle={vehicle} language={language} />} />
}
