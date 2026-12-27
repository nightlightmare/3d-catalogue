import type { Text } from './catalogue.ts'
import type { EntryType } from './types.ts'

/** What comes after the entries that are there, in the order it is taken up (SPEC §8). An entry that is ready leaves the list. */
export interface Next {
  type: EntryType
  make: string
  code: string
  what: Text
  /** Cars it is known from. */
  cars: Text
}
export const NEXT: Next[] = [
  { type: 'engine', make: 'Mitsubishi', code: '4M41', what: { ru: '3.2 DI-D, дизель', en: '3.2 DI-D, diesel' }, cars: { ru: 'Pajero IV', en: 'Pajero IV' } },
  { type: 'engine', make: 'Mitsubishi', code: '6G72', what: { ru: '3.0 V6, бензин', en: '3.0 V6, petrol' }, cars: { ru: 'Pajero IV', en: 'Pajero IV' } },
  { type: 'engine', make: 'Toyota', code: '1GR-FE', what: { ru: '4.0 V6, бензин', en: '4.0 V6, petrol' }, cars: { ru: 'Land Cruiser Prado 120 и 150', en: 'Land Cruiser Prado 120 and 150' } },
  { type: 'gearbox', make: 'Mitsubishi', code: 'V5AWF', what: { ru: '5-ступенчатый автомат', en: '5-speed automatic' }, cars: { ru: 'Pajero IV 3.2 DI-D', en: 'Pajero IV 3.2 DI-D' } },
  { type: 'gearbox', make: 'Mitsubishi', code: 'V5M31', what: { ru: '5-ступенчатая механика', en: '5-speed manual' }, cars: { ru: 'Pajero IV 3.0', en: 'Pajero IV 3.0' } },
  { type: 'gearbox', make: 'Toyota', code: 'A750F', what: { ru: '5-ступенчатый автомат', en: '5-speed automatic' }, cars: { ru: 'Land Cruiser Prado 120', en: 'Land Cruiser Prado 120' } },
]
