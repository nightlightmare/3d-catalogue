import type { Text } from './catalogue.ts'
import type { EntryType } from './types.ts'

/** What comes after the entries that are there. An entry that is ready leaves the list. */
export interface Next {
  type: EntryType
  make: string
  code: string
  what: Text
  /** Cars it is known from, a few of them. */
  cars: Text
  /** Taken up first, in the order of the list (SPEC §8). The others stand by make: requests and votes say which is next. */
  soon?: true
}

const both = (text: string): Text => ({ ru: text, en: text })
const entry = (type: EntryType, make: string, code: string, what: Text, cars: string | Text): Next =>
  ({ type, make, code, what, cars: typeof cars === 'string' ? both(cars) : cars })

/** The layout is written R4 (inline), V6, H4; English readers know the inline one as I4. */
const engine = (ru: string, en: string) => (make: string, code: string, size: string, cars: string | Text) =>
  entry('engine', make, code, { ru: `${size}, ${ru}`, en: `${size.replace(/\bR(?=\d)/, 'I')}, ${en}` }, cars)
const petrol = engine('бензин', 'petrol')
const diesel = engine('дизель', 'diesel')

const gearbox = (ru: string, en: string) => (make: string, code: string, gears: number, cars: string | Text) =>
  entry('gearbox', make, code, { ru: `${gears}-ступенчат${ru}`, en: `${gears}-speed ${en}` }, cars)
const automatic = gearbox('ый автомат', 'automatic')
const manual = gearbox('ая механика', 'manual')
const twinClutch = gearbox('ый робот с двумя сцеплениями', 'twin-clutch')
const robot = gearbox('ый робот с одним сцеплением', 'automated manual')
const cvt = (make: string, code: string, cars: string | Text) => entry('gearbox', make, code, { ru: 'вариатор', en: 'CVT' }, cars)

export const NEXT: Next[] = [
  { ...petrol('Mitsubishi', '6G72', '3.0 V6', 'Pajero IV'), soon: true },
  { ...manual('Mitsubishi', 'V5M31', 5, 'Pajero IV 3.0'), soon: true },
  { ...automatic('Toyota', 'A750F', 5, 'Land Cruiser Prado 120'), soon: true },

  petrol('Audi', 'CDNC', '2.0 TFSI R4', 'A4 B8, A5, Q5'),
  petrol('Audi', 'BDW', '2.4 V6', 'A6 C6'),
  petrol('BMW', 'N52', '2.5 / 3.0 R6', '3-Series E90, 5-Series E60, X5 E70'),
  diesel('BMW', 'N47', '2.0 R4', '3-Series E90, 5-Series F10, X3 F25'),
  diesel('BMW', 'M57', '2.5 / 3.0 R6', '5-Series E60, X5 E53'),
  petrol('Chery', 'SQR484F', '2.0 R4', 'Tiggo T11, Tiggo 5'),
  petrol('Chery', 'SQRE4T15B', '1.5 R4 turbo', 'Tiggo 4'),
  petrol('Chevrolet', 'F16D3', '1.6 R4', 'Aveo, Lacetti, Cruze'),
  petrol('Chevrolet', 'F18D4', '1.8 R4', 'Cruze'),
  petrol('Daewoo', 'A15SMS', '1.5 R4', 'Nexia, Lanos'),
  petrol('Ford', 'HXDA', '1.6 R4', 'Focus 2, C-Max'),
  petrol('Ford', 'QQDB', '1.8 R4', 'Focus 2, C-Max'),
  petrol('GAZ', 'UMZ-4216', '2.9 R4', { ru: 'Газель, Соболь', en: 'Gazelle, Sobol' }),
  petrol('Geely', 'JLH-3G15TD', '1.5 R3 turbo', 'Coolray, Atlas'),
  petrol('Haval', 'GW4C20NT', '2.0 R4 turbo', 'F7, F7x'),
  petrol('Haval', 'GW4B15A', '1.5 R4 turbo', 'F7, F7x'),
  petrol('Honda', 'R18A', '1.8 R4', 'Civic, FR-V'),
  petrol('Honda', 'K24A', '2.4 R4', 'Accord, CR-V, Odyssey'),
  petrol('Hyundai / Kia', 'G4FC', '1.6 R4', 'Solaris, Rio, Ceed'),
  petrol('Hyundai / Kia', 'G4KD', '2.0 R4', 'ix35, Sportage, Sonata'),
  petrol('Hyundai / Kia', 'G4NA', '2.0 R4', 'Elantra, Tucson, Sportage'),
  diesel('Hyundai / Kia', 'D4CB', '2.5 R4', 'Sorento, Starex'),
  diesel('Isuzu', '4JJ1', '3.0 R4', 'D-Max, MU-X'),
  diesel('Jeep', 'EXL', '3.0 V6', 'Grand Cherokee, Commander'),
  petrol('Lada', '21126', '1.6 R4 16V', { ru: 'Приора, Гранта, Калина', en: 'Priora, Granta, Kalina' }),
  petrol('Lada', '21129', '1.6 R4 16V', { ru: 'Веста, XRAY, Ларгус', en: 'Vesta, XRAY, Largus' }),
  petrol('Lada', '21214', '1.7 R4 8V', { ru: 'Нива', en: 'Niva' }),
  diesel('Land Rover', '276DT', '2.7 V6', 'Discovery 3, Range Rover Sport'),
  diesel('Land Rover', '306DT', '3.0 V6', 'Discovery 4, Range Rover Sport'),
  petrol('Mazda', 'Z6', '1.6 R4', 'Mazda 3'),
  petrol('Mazda', 'LF-DE', '2.0 R4', 'Mazda 3, 5, 6'),
  petrol('Mazda', 'PE-VPS', '2.0 R4 Skyactiv-G', 'Mazda 3, 6, CX-5'),
  petrol('Mercedes-Benz', 'M271', '1.6 / 1.8 R4', 'C-Class W204, E-Class W212'),
  petrol('Mercedes-Benz', 'M272', '2.5 / 3.0 / 3.5 V6', 'E-Class W211, ML W164'),
  diesel('Mercedes-Benz', 'OM642', '3.0 V6', 'E-Class W211, ML W164, G-Class W463'),
  petrol('Mitsubishi', '4B11', '2.0 R4', 'Lancer X, Outlander, ASX'),
  petrol('Mitsubishi', '4G18', '1.6 R4', 'Lancer IX'),
  diesel('Mitsubishi', '4D56', '2.5 R4', 'L200, Pajero Sport'),
  petrol('Nissan', 'MR20DE', '2.0 R4', 'Qashqai, X-Trail'),
  petrol('Nissan', 'HR16DE', '1.6 R4', 'Note, Tiida, Qashqai'),
  petrol('Nissan', 'VQ35DE', '3.5 V6', 'Murano, Teana, Infiniti FX35'),
  petrol('Opel', 'Z16XER', '1.6 R4', 'Astra H, Zafira B'),
  petrol('Opel', 'Z18XER', '1.8 R4', 'Astra H, Vectra C, Zafira B'),
  petrol('Peugeot / Citroën', 'EP6', '1.6 R4', '207, 308, C4'),
  petrol('Peugeot / Citroën', 'TU5JP4', '1.6 R4', '206, 307, C4'),
  petrol('Porsche', 'M48.00', '4.5 V8', 'Cayenne 955'),
  petrol('Porsche', 'M55.01', '3.6 VR6', 'Cayenne 957'),
  petrol('Renault', 'K4M', '1.6 R4 16V', 'Logan, Duster, Megane'),
  petrol('Renault', 'K7M', '1.6 R4 8V', 'Logan, Sandero'),
  diesel('Renault', 'K9K', '1.5 R4', 'Duster, Megane, Kangoo'),
  diesel('SsangYong', 'D20DT', '2.0 R4', 'Kyron, Actyon'),
  petrol('Subaru', 'EJ253', '2.5 H4', 'Forester, Impreza, Legacy'),
  petrol('Suzuki', 'M16A', '1.6 R4', 'SX4, Grand Vitara'),
  petrol('Suzuki', 'J20A', '2.0 R4', 'Grand Vitara'),
  petrol('Toyota', '1NZ-FE', '1.5 R4', 'Corolla, Yaris, Auris'),
  petrol('Toyota', '1ZZ-FE', '1.8 R4', 'Corolla, Avensis'),
  petrol('Toyota', '2AZ-FE', '2.4 R4', 'Camry, RAV4'),
  petrol('Toyota', '2GR-FE', '3.5 V6', 'Camry, Highlander'),
  diesel('Toyota', '1KD-FTV', '3.0 R4', 'Land Cruiser Prado, Hilux'),
  petrol('UAZ', 'ZMZ-409', '2.7 R4', { ru: 'Патриот, Хантер', en: 'Patriot, Hunter' }),
  petrol('Volkswagen', 'CFNA', '1.6 R4', 'Polo Sedan, Rapid'),
  petrol('Volkswagen', 'CAXA', '1.4 TSI R4', 'Golf, Jetta, Tiguan'),
  petrol('Volkswagen', 'CDAB', '1.8 TSI R4', 'Passat, Octavia, Superb'),
  petrol('Volvo', 'B5254T2', '2.5 R5 turbo', 'XC90, S60, S80'),
  diesel('Volvo', 'D5244T', '2.4 R5', 'XC90, XC70, S60'),

  automatic('Aisin', 'TF-60SN', 6, 'Golf, Octavia, Passat'),
  automatic('Aisin', 'TF-80SC', 6, 'Volvo XC90, Opel Insignia'),
  automatic('Aisin', 'AW55-50SN', 5, 'Volvo S60, XC90'),
  twinClutch('Audi', 'DL501', 7, 'A4, A6, Q5'),
  automatic('Chevrolet', '6T30', 6, 'Cruze, Aveo'),
  automatic('Chevrolet', '6T40', 6, 'Cruze, Captiva'),
  twinClutch('Ford', 'DPS6', 6, 'Focus 3, Fiesta'),
  twinClutch('Ford', 'MPS6', 6, 'Mondeo, Kuga'),
  automatic('Honda', 'SPCA', 5, 'Civic'),
  automatic('Honda', 'MCTA', 5, 'Accord'),
  automatic('Hyundai / Kia', 'A4CF1', 4, 'Solaris, Rio, Ceed'),
  automatic('Hyundai / Kia', 'A6GF1', 6, 'Solaris, Rio, Ceed'),
  automatic('Hyundai / Kia', 'A6MF1', 6, 'Tucson, Sportage'),
  cvt('Jatco', 'JF011E', 'Qashqai, X-Trail, Outlander'),
  cvt('Jatco', 'JF015E', 'Juke, Note, Qashqai'),
  manual('Lada', '2180', 5, { ru: 'Гранта, Приора', en: 'Granta, Priora' }),
  manual('Lada', '2181', 5, { ru: 'Гранта, Калина, Приора', en: 'Granta, Kalina, Priora' }),
  automatic('Mazda', 'FW6A-EL', 6, 'Mazda 3, 6, CX-5'),
  automatic('Mercedes-Benz', '722.6', 5, 'C-Class W203, E-Class W211'),
  automatic('Mercedes-Benz', '722.9', 7, 'E-Class W211, ML W164'),
  automatic('Mitsubishi', 'F4A42', 4, 'Galant, Outlander'),
  automatic('Nissan', 'JR710E', 7, 'Infiniti FX37, G37'),
  manual('Opel', 'F17', 5, 'Astra, Vectra, Corsa'),
  robot('Opel', 'Easytronic', 5, 'Astra, Corsa, Zafira'),
  automatic('Peugeot / Citroën', 'AL4', 4, '307, 308, C4'),
  automatic('Renault', 'DP0', 4, 'Megane, Fluence'),
  manual('Renault', 'JR5', 5, 'Duster, Megane'),
  manual('Renault', 'JH3', 5, 'Logan, Megane'),
  automatic('Subaru', '4EAT', 4, 'Forester, Impreza, Legacy'),
  cvt('Subaru', 'TR580', 'Forester, XV, Impreza'),
  automatic('Toyota', 'U341E', 4, 'Corolla, Avensis'),
  automatic('Toyota', 'U660E', 6, 'Camry, Sienna'),
  cvt('Toyota', 'K313', 'Corolla, Auris'),
  twinClutch('Volkswagen', 'DQ200', 7, 'Golf, Octavia, Passat'),
  twinClutch('Volkswagen', 'DQ250', 6, 'Golf, Passat, Tiguan'),
  automatic('ZF', '6HP26', 6, 'BMW 7-Series E65, X5 E70'),
  automatic('ZF', '6HP19', 6, 'BMW 3-Series E90, 5-Series E60'),
  automatic('ZF', '8HP45', 8, 'BMW 3-Series F30, X3 F25'),
  automatic('ZF', '8HP70', 8, 'BMW 5-Series F10, X5 F15'),
]
