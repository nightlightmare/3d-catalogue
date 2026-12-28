/** The catalogue files as the app sees them. Everything about an entry comes from here, nothing is written in the viewer. */
import { onBase, type Base } from './base.ts'
import { FOLDERS, type EntryType } from './types.ts'

export interface Text {
  ru: string
  en: string
}
export type Lang = keyof Text
export type Status = 'confirmed' | 'related' | 'conflict'

export interface PartNumber {
  value: string
  source: string
  status: Status
  /** Both languages, or a term that `term` in i18n.ts knows. */
  for?: string | Text
  dates?: string
  /** Taken over from the base of the entry (ADR 0007): the version it is known for. Never in a file. */
  from?: string
  /** On the list of the exact version of the car; says nothing about the year. */
  listed?: true
}
export interface Torque {
  value: string
  unit: string
  source: string
  status: Status
  for?: string | Text
  from?: string
  /** How it has to be tightened: in which state of the car, with oil on the thread. */
  note?: string | Text
}
export interface Part {
  kind: string
  layer: string
  unit: string
  step: number
  name: Text
  purpose: Text | null
  qty: number | null
  direction: string
  partNumber: PartNumber[] | null
  torque: Torque[]
  shape: { basis: 'drawing' | 'drawing+sizes' | 'photo' | 'none'; source: string; status: string }
}
/** What stands in the identity file (engine.json, body.json, ...): the same fields for every type. */
export interface Identity {
  id: string
  status: 'draft' | 'accepted'
  /** The entry it stands on: then its own files hold only what differs (ADR 0007). */
  base?: Base
  make: string
  code: string
  version: Text & { bodyCode?: string; year?: number }
  name: Text
  specs: Record<string, unknown>
  sources: Record<string, Text>
}
export interface Entry extends Identity {
  type: EntryType
}
export interface Vehicle {
  id: string
  make: string
  model: string
  years: Year[]
}
export interface Year {
  year: number
  bodyCode?: string
  engines: string[]
  gearboxes?: string[]
  bodies?: string[]
  chassis?: string[]
  /** Where each entry stands in the whole vehicle, in the axes of the body: millimetres, and degrees with the nose up. */
  scene?: Placed[]
}
export interface Placed {
  entry: string
  at: [number, number, number]
  pitch?: number
  status: 'confirmed' | 'estimate'
}
export interface Named {
  id: string
  name: Text
}
/** A layer of a whole vehicle: the layers of the types that leave with it. */
export interface VehicleLayer extends Named {
  takes: Partial<Record<EntryType, string[]>>
}

// `@catalogue` is the folder catalogue/; the browser tests put their own in its place (vite.config.ts).
const identityFiles = import.meta.glob<Identity>('@catalogue/*/*/{engine,gearbox,body,chassis}.json', { eager: true, import: 'default' })
const partFiles = import.meta.glob<Part[]>('@catalogue/*/*/parts.json', { import: 'default' })
/** Of an entry on a base (ADR 0007): the numbers for its own car of kinds whose card is that of the base. */
const numberFiles = import.meta.glob<Record<string, PartNumber[]>>('@catalogue/*/*/part-numbers.json', { import: 'default' })
const modelFiles = import.meta.glob<string>('@catalogue/*/*/model.glb', { eager: true, import: 'default', query: '?url' })
const lightFiles = import.meta.glob<string>('@catalogue/*/*/light.glb', { eager: true, import: 'default', query: '?url' })
const vehicleFiles = import.meta.glob<Vehicle>('@catalogue/vehicles/*.json', { eager: true, import: 'default' })
const vehicleLayerFiles = import.meta.glob<VehicleLayer[]>('@catalogue/layers/vehicle.json', { eager: true, import: 'default' })
const layerFiles = import.meta.glob<Named[]>(['@catalogue/layers/*.json', '!**/vehicle.json'], { eager: true, import: 'default' })
const unitFiles = import.meta.glob<Named[]>('@catalogue/units/*.json', { eager: true, import: 'default' })

/** 'engines/mitsubishi-6g75-pajero4' of a path to a file in that folder. */
const folder = (path: string): string => path.split('/').slice(-3, -1).join('/')
const typeOf = (path: string): EntryType => path.split('/').at(-1)!.replace('.json', '') as EntryType
const byFolder = <T,>(files: Record<string, T>): Map<string, T> => new Map(Object.entries(files).map(([path, file]) => [folder(path), file]))
const byType = (files: Record<string, Named[]>): Map<EntryType, Named[]> => new Map(Object.entries(files).map(([path, list]) => [typeOf(path), list]))

const parts = byFolder(partFiles)
const numbers = byFolder(numberFiles)
const models = byFolder(modelFiles)
const lights = byFolder(lightFiles)
const layers = byType(layerFiles)
const units = byType(unitFiles)

export const entries: Entry[] = Object.entries(identityFiles).map(([path, identity]) => ({ ...identity, type: typeOf(path) }))
export const vehicles: Vehicle[] = Object.values(vehicleFiles)

const home = (entry: Entry): string => `${FOLDERS[entry.type]}/${entry.id}`
const baseOf = (entry: Entry): Entry | undefined => entry.base && entries.find((e) => e.id === entry.base!.entry)

/** A card and the entry it was written for, whose sources it names: the entry itself or its base. The numbers of a card of the base may be the entry's own. */
export interface Written {
  part: Part
  by: Entry
  numbersBy: Entry
}
/** That a number belongs to the base says nothing of this entry. Torques and shapes were read from the manual for both, they keep their status. */
const taken = (part: Part, base: Entry): Part => {
  const from = [base.version.bodyCode ?? base.code, base.version.year].filter(Boolean).join(', ')
  return { ...part, partNumber: part.partNumber?.map(({ listed: _, ...n }) => ({ ...n, status: 'related', from })) ?? null }
}
export async function loadParts(entry: Entry): Promise<Written[]> {
  const base = baseOf(entry)
  const [own, under] = await Promise.all([entry, base].map((e) => (e ? parts.get(home(e))!() : [])))
  if (!base) return own!.map((part) => ({ part, by: entry, numbersBy: entry }))
  const known = (await numbers.get(home(entry))?.()) ?? {}
  return onBase(under!, own!, entry.base!.without).map(({ part, own }) => {
    if (own) return { part, by: entry, numbersBy: entry }
    const partNumber = known[part.kind]
    return partNumber ? { part: { ...part, partNumber }, by: base, numbersBy: entry } : { part: taken(part, base), by: base, numbersBy: base }
  })
}

/** A file of an entry, and the kinds in it that are not shown. */
export interface ModelFile {
  url: string
  without: ReadonlySet<string>
}
/** The models an entry is shown with: that of its base, if it has one, and its own. `light`: thinned out, for the page of a whole vehicle; the full one when there is none. */
export function modelsOf(entry: Entry, light = false): ModelFile[] {
  const file = (e: Entry | undefined, without: string[] = []): ModelFile[] => {
    const url = e && ((light ? lights.get(home(e)) : undefined) ?? models.get(home(e)))
    return url ? [{ url, without: new Set(without) }] : []
  }
  return [...file(baseOf(entry), entry.base?.without), ...file(entry)]
}
export const vehicleLayers: VehicleLayer[] = Object.values(vehicleLayerFiles)[0] ?? []
/** The lists stand for every type that has entries: the checker sees to it. */
export const layersOf = (type: EntryType): Named[] => layers.get(type)!
export const unitsOf = (type: EntryType): Named[] => units.get(type)!
