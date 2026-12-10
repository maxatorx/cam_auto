import type { EquipmentSpecifications, LocalizedText, RoadSpecifications, TruckSpecifications, Vehicle } from '../types/vehicle'

const descriptions = {
  1: {
    fr: "Rouleau compacteur Bomag BW 120 AD-5 de 2022. Il affiche 850 heures de fonctionnement et un poids opérationnel de 2 600 kg.",
    'pt-PT': "Cilindro compactador Bomag BW 120 AD-5 de 2022, com 850 horas de funcionamento e um peso operacional de 2 600 kg.",
  },
  2: {
    fr: "Cette Classe C 220 d de 2022 associe une motorisation diesel de 200 ch à une boîte automatique. La berline affiche 44 000 km.",
    'pt-PT': "Este Classe C 220 d de 2022 combina um motor diesel de 200 cv com uma caixa automática. A berlina tem 44 000 km.",
  },
  3: {
    fr: "Le Citroën ë-Berlingo M est un fourgon électrique de 2024. Son moteur développe 100 kW et le compteur affiche 25 km.",
    'pt-PT': "O Citroën ë-Berlingo M é um furgão elétrico de 2024. O motor desenvolve 100 kW e o veículo regista 25 km.",
  },
  4: {
    fr: "Chargeuse Caterpillar 906M de 2018, d’un poids opérationnel de 5 600 kg. Son compteur affiche 2 700 heures.",
    'pt-PT': "Pá carregadora Caterpillar 906M de 2018, com um peso operacional de 5 600 kg e 2 700 horas de funcionamento.",
  },
  5: {
    fr: "Cette Renault Clio Evolution de 2024 est équipée du moteur essence 1.0 TCe de 90 ch et d’une boîte manuelle. Elle affiche 30 km.",
    'pt-PT': "Este Renault Clio Evolution de 2024 está equipado com um motor 1.0 TCe a gasolina de 90 cv e uma caixa manual. Regista 30 km.",
  },
  6: {
    fr: "Renault Trucks Kerax 430 de 2013 en configuration plateau 6x4. Doté d’un moteur DXi 11 répondant à la norme Euro 5, il affiche 420 000 km et un PTAC de 26 t.",
    'pt-PT': "Renault Trucks Kerax 430 de 2013 com plataforma e configuração 6x4. O motor DXi 11 cumpre a norma Euro 5. Tem 420 000 km e um peso bruto de 26 t.",
  },
  7: {
    fr: "Le Toyota Hilux Double Cab de 2023 associe une carrosserie pick-up à double cabine, un diesel 2.8 D-4D de 204 ch et une boîte automatique. Il affiche 26 000 km.",
    'pt-PT': "O Toyota Hilux Double Cab de 2023 combina uma carroçaria pick-up de cabine dupla com um motor diesel 2.8 D-4D de 204 cv e uma caixa automática. Tem 26 000 km.",
  },
  8: {
    fr: "Cette Audi A3 Sportback de 2019 reçoit un moteur diesel 1.6 TDI de 116 ch et une boîte manuelle. Son kilométrage est de 86 000 km.",
    'pt-PT': "Este Audi A3 Sportback de 2019 tem um motor diesel 1.6 TDI de 116 cv, caixa manual e 86 000 km.",
  },
  9: {
    fr: "Chargeur télescopique JCB 535-95 Agri de 2019. Il totalise 3 100 heures de fonctionnement pour un poids opérationnel de 8 200 kg.",
    'pt-PT': "Manipulador telescópico JCB 535-95 Agri de 2019. Regista 3 100 horas de funcionamento e tem um peso operacional de 8 200 kg.",
  },
  10: {
    fr: "Le DAF LF 230 est un camion caisse 4x2 de 2018, doté d’un moteur PX-7 conforme à la norme Euro 6. Il affiche 295 000 km et un PTAC de 12 t.",
    'pt-PT': "O DAF LF 230 é um camião de caixa fechada 4x2 de 2018, com motor PX-7 conforme à norma Euro 6. Tem 295 000 km e um peso bruto de 12 t.",
  },
  11: {
    fr: "Peugeot Expert frigorifique de 2020, équipé d’un diesel 2.0 BlueHDi de 145 ch et d’une boîte manuelle. Le compteur affiche 69 000 km.",
    'pt-PT': "Peugeot Expert frigorífico de 2020, equipado com motor diesel 2.0 BlueHDi de 145 cv e caixa manual. Regista 69 000 km.",
  },
  12: {
    fr: "Cette Peugeot 308 Allure de 2021 est motorisée par un 1.2 PureTech essence de 130 ch avec boîte manuelle. Elle affiche 65 000 km.",
    'pt-PT': "Este Peugeot 308 Allure de 2021 tem um motor 1.2 PureTech a gasolina de 130 cv, caixa manual e 65 000 km.",
  },
  13: {
    fr: "Pelle Kubota KX057-4 de 2021 en version cabine. Elle affiche 1 850 heures de fonctionnement et un poids opérationnel de 5 545 kg.",
    'pt-PT': "Escavadora Kubota KX057-4 de 2021, na versão com cabine. Tem 1 850 horas de funcionamento e um peso operacional de 5 545 kg.",
  },
  14: {
    fr: "Cette Tesla Model 3 Long Range de 2023 est une berline électrique Dual Motor de 351 ch. Elle affiche 31 000 km.",
    'pt-PT': "Este Tesla Model 3 Long Range de 2023 é uma berlina elétrica Dual Motor de 351 cv, com 31 000 km.",
  },
  15: {
    fr: "MAN TGS 35.470 de 2019 en configuration benne 8x4. Il est équipé d’un moteur D26 Euro 6 et affiche 260 000 km pour un PTAC de 32 t.",
    'pt-PT': "MAN TGS 35.470 de 2019 com caixa basculante e configuração 8x4. Está equipado com motor D26 Euro 6, tem 260 000 km e um peso bruto de 32 t.",
  },
  16: {
    fr: "Ford Transit Custom Trend de 2021 en version fourgon, avec moteur diesel 2.0 EcoBlue de 130 ch et boîte manuelle. Il affiche 91 000 km.",
    'pt-PT': "Ford Transit Custom Trend de 2021 em versão furgão, com motor diesel 2.0 EcoBlue de 130 cv e caixa manual. Tem 91 000 km.",
  },
  17: {
    fr: "Cette BMW Série 3 330e de 2022 associe une motorisation hybride rechargeable de 292 ch à une boîte automatique. La berline affiche 42 500 km.",
    'pt-PT': "Este BMW Série 3 330e de 2022 combina uma motorização híbrida plug-in de 292 cv com uma caixa automática. A berlina tem 42 500 km.",
  },
  18: {
    fr: "Tracteur routier Volvo FH 500 de 2020 en configuration 4x2. Son moteur D13K répond à la norme Euro 6. Il affiche 390 000 km et un PTAC de 19 t.",
    'pt-PT': "Trator rodoviário Volvo FH 500 de 2020 em configuração 4x2. O motor D13K cumpre a norma Euro 6. Tem 390 000 km e um peso bruto de 19 t.",
  },
  19: {
    fr: "Cette Audi A4 Avant de 2020 est un break diesel 2.0 TDI de 163 ch à boîte automatique. Elle affiche 72 000 km.",
    'pt-PT': "Este Audi A4 Avant de 2020 é uma carrinha com motor diesel 2.0 TDI de 163 cv e caixa automática. Tem 72 000 km.",
  },
  20: {
    fr: "Ce Renault Trafic L2H1 de 2022 offre trois places, un volume de chargement de 6,7 m³ et une charge utile de 1 100 kg. Son diesel 2.0 dCi de 130 ch est associé à une boîte manuelle. Il affiche 57 000 km.",
    'pt-PT': "Este Renault Trafic L2H1 de 2022 tem três lugares, um volume de carga de 6,7 m³ e uma carga útil de 1 100 kg. O motor diesel 2.0 dCi de 130 cv está associado a uma caixa manual. Tem 57 000 km.",
  },
  21: {
    fr: "Ce Porsche Macan S de 2021 associe un V6 essence 2.9 de 380 ch à une boîte automatique. Le SUV dispose de cinq places et affiche 49 000 km.",
    'pt-PT': "Este Porsche Macan S de 2021 combina um V6 2.9 a gasolina de 380 cv com uma caixa automática. O SUV tem cinco lugares e 49 000 km.",
  },
} satisfies Record<number, Required<LocalizedText>>

const road = (mileage: number, engine: string, fuel: RoadSpecifications['fuel'], transmission: RoadSpecifications['transmission'],
  power: number, body: RoadSpecifications['body']): RoadSpecifications => ({ mileage, engine, fuel, transmission, power, body })
const truck = (mileage: number, engine: string, axles: TruckSpecifications['axles'], grossWeight: number,
  euro: TruckSpecifications['euro'], truckType: TruckSpecifications['truckType']): TruckSpecifications => (
  { mileage, engine, axles, grossWeight, euro, truckType }
)
const equipment = (equipmentType: EquipmentSpecifications['equipmentType'], hours: number, operatingWeight: number): EquipmentSpecifications => (
  { equipmentType, hours, operatingWeight }
)

type DemoDetails = Pick<Vehicle, 'make' | 'model' | 'trim' | 'year' | 'price' | 'status'>
const demoConditionGrades: Partial<Record<number, Vehicle['conditionGrade']>> = { 21: 'veryGood', 17: 'veryGood', 10: 'fair', 4: 'fair' }
function entry(id: keyof typeof descriptions, make: string, model: string, trim: string, year: number, price: number,
  status: DemoDetails['status'] = 'available', condition: Vehicle['condition'] = 'used') {
  const date = `2026-03-${String(id).padStart(2, '0')}T10:00:00Z`
  const slug = `${make}-${model}-${trim}-${year}`.normalize('NFD')
    .replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return {
    id: `demo-${id}`, slug: `demo-${slug}`, reference: `DEMO-${String(id).padStart(3, '0')}`,
    make, model, trim, year, price, status, condition,
    conditionGrade: condition === 'used' ? demoConditionGrades[id] ?? 'good' : undefined,
    description: descriptions[id],
    photos: [], publishedAt: date, updatedAt: date,
  }
}

export const demoVehicles = [
  { ...entry(21, 'Porsche', 'Macan', 'S', 2021, 57900), priceBasis: 'includingTax', category: 'cars', specifications: { ...road(49000, '2.9 V6', 'petrol', 'automatic', 380, 'suv'), seats: 5 } },
  { ...entry(19, 'Audi', 'A4', 'Avant', 2020, 26500), category: 'cars', specifications: road(72000, '2.0 TDI', 'diesel', 'automatic', 163, 'estate') },
  { ...entry(17, 'BMW', 'Série 3', '330e', 2022, 34900), category: 'cars', specifications: road(42500, '2.0 PHEV', 'hybrid', 'automatic', 292, 'saloon') },
  { ...entry(14, 'Tesla', 'Model 3', 'Long Range', 2023, 32900), category: 'cars', specifications: road(31000, 'Dual Motor', 'electric', 'automatic', 351, 'saloon') },
  { ...entry(12, 'Peugeot', '308', 'Allure', 2021, 16700), category: 'cars', specifications: road(65000, '1.2 PureTech', 'petrol', 'manual', 130, 'hatchback') },
  { ...entry(8, 'Audi', 'A3', 'Sportback', 2019, 18900, 'reserved'), category: 'cars', specifications: road(86000, '1.6 TDI', 'diesel', 'manual', 116, 'hatchback') },
  { ...entry(5, 'Renault', 'Clio', 'Evolution', 2024, 17900, 'available', 'new'), category: 'cars', specifications: road(30, '1.0 TCe', 'petrol', 'manual', 90, 'hatchback') },
  { ...entry(2, 'Mercedes-Benz', 'Classe C', 'C 220 d', 2022, 36600, 'sold'), category: 'cars', specifications: road(44000, '2.0 d', 'diesel', 'automatic', 200, 'saloon') },
  { ...entry(20, 'Renault', 'Trafic', 'L2H1', 2022, 22900), priceBasis: 'excludingTax', category: 'vans', specifications: { ...road(57000, '2.0 dCi', 'diesel', 'manual', 130, 'panelVan'), seats: 3, cargoVolume: 6.7, payload: 1100 } },
  { ...entry(16, 'Ford', 'Transit Custom', 'Trend', 2021, 18900), category: 'vans', specifications: road(91000, '2.0 EcoBlue', 'diesel', 'manual', 130, 'panelVan') },
  { ...entry(11, 'Peugeot', 'Expert', 'Frigorifique', 2020, 23900), category: 'vans', specifications: road(69000, '2.0 BlueHDi', 'diesel', 'manual', 145, 'refrigerated') },
  { ...entry(7, 'Toyota', 'Hilux', 'Double Cab', 2023, 37900), category: 'vans', specifications: road(26000, '2.8 D-4D', 'diesel', 'automatic', 204, 'pickup') },
  { ...entry(3, 'Citroën', 'ë-Berlingo', 'M', 2024, 24800, 'available', 'new'), category: 'vans', specifications: road(25, '100 kW', 'electric', 'automatic', 136, 'panelVan') },
  { ...entry(18, 'Volvo', 'FH', '500', 2020, 48900), category: 'trucks', specifications: truck(390000, 'D13K', '4x2', 19000, 'Euro 6', 'tractor') },
  { ...entry(15, 'MAN', 'TGS', '35.470', 2019, 63700), category: 'trucks', specifications: truck(260000, 'D26', '8x4', 32000, 'Euro 6', 'tipper') },
  { ...entry(10, 'DAF', 'LF', '230', 2018, 29700), category: 'trucks', specifications: truck(295000, 'PX-7', '4x2', 12000, 'Euro 6', 'boxTruck') },
  { ...entry(6, 'Renault Trucks', 'Kerax', '430', 2013, 29800, 'reserved'), category: 'trucks', specifications: truck(420000, 'DXi 11', '6x4', 26000, 'Euro 5', 'flatbed') },
  { ...entry(13, 'Kubota', 'KX057-4', 'Cabine', 2021, 37900), category: 'equipment', specifications: equipment('excavator', 1850, 5545) },
  { ...entry(9, 'JCB', '535-95', 'Agri', 2019, 45900), category: 'equipment', specifications: equipment('telehandler', 3100, 8200) },
  { ...entry(4, 'Caterpillar', '906M', '', 2018, 32900, 'unavailable'), category: 'equipment', specifications: equipment('loader', 2700, 5600) },
  { ...entry(1, 'Bomag', 'BW 120', 'AD-5', 2022, 19500), price: undefined, priceBasis: 'onRequest', category: 'equipment', specifications: equipment('compactor', 850, 2600) },
] satisfies readonly Vehicle[]
