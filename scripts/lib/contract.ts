import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { MATERIALS, MOTION, VIEWS } from '../../src/contract.ts'
import { TYPES } from '../../src/types.ts'

/** What of the contract is there now: the constants of the viewer, the lists of the catalogue, the fields of a part. */
export interface Contract {
  /** Fixed to the last value. */
  layers: Record<string, string[]>
  views: object
  motion: object
  card: string[]
  /** May grow, but what is there stays as it is. */
  materials: Record<string, readonly (number | undefined)[]>
  units: Record<string, string[]>
  directions: string[]
}

const read = <T,>(path: string | URL): T => JSON.parse(readFileSync(path, 'utf8')) as T
const file = (name: string): URL => new URL(`../../schema/${name}`, import.meta.url)

export function contractNow(root: string): Contract {
  const ids = (list: string, types: readonly string[]): Record<string, string[]> =>
    Object.fromEntries(types.filter((type) => existsSync(join(root, list, `${type}.json`))).map((type) => [type, read<{ id: string }[]>(join(root, list, `${type}.json`)).map((x) => x.id)]))
  const { items } = read<{ definitions: { parts: { items: { required: string[]; properties: { direction: { enum: string[] } } } } } }>(file('catalogue.schema.json')).definitions.parts
  return { layers: ids('layers', [...TYPES, 'vehicle']), views: VIEWS, motion: MOTION, card: items.required, materials: MATERIALS, units: ids('units', TYPES), directions: items.properties.direction.enum }
}
export const frozen = (): Contract & { version: number } => read(file('contract.json'))

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

/** Every difference from the frozen version that is more than an addition (ADR 0002). A list that is not in this copy of the catalogue is left out. */
export function checkContract(now: Contract, was: Contract & { version: number } = frozen()): string[] {
  const errors: string[] = []
  const fail = (what: string): void => void errors.push(`contract ${was.version} is frozen (ADR 0002): ${what}`)
  for (const [type, list] of Object.entries(now.layers)) if (!same(list, was.layers[type])) fail(`the layers of ${type} are ${list.join(', ')}, not ${was.layers[type]?.join(', ')}`)
  for (const name of ['views', 'motion'] as const)
    for (const key of new Set([...Object.keys(now[name]), ...Object.keys(was[name])])) {
      const [a, b] = [now, was].map((c) => (c[name] as Record<string, unknown>)[key])
      if (!same(a, b)) fail(`${name} ${key} is ${JSON.stringify(a)}, not ${JSON.stringify(b)}`)
    }
  if (!same(now.card, was.card)) fail(`the fields of a part are ${now.card.join(', ')}, not ${was.card.join(', ')}`)
  for (const [name, look] of Object.entries(was.materials)) if (!same(now.materials[name], look)) fail(`the material ${name} has another look or is gone`)
  for (const [type, list] of Object.entries(now.units)) for (const id of was.units[type] ?? []) if (!list.includes(id)) fail(`${type} has lost the unit ${id}`)
  for (const id of was.directions) if (!now.directions.includes(id)) fail(`the direction ${id} is gone`)
  return errors
}
