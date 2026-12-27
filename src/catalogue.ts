/** The catalogue files as the app sees them. Everything about an entry comes from here, nothing is written in the viewer. */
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
const models = byFolder(modelFiles)
const lights = byFolder(lightFiles)
const layers = byType(layerFiles)
const units = byType(unitFiles)

export const entries: Entry[] = Object.entries(identityFiles).map(([path, identity]) => ({ ...identity, type: typeOf(path) }))
export const vehicles: Vehicle[] = Object.values(vehicleFiles)

const home = (entry: Entry): string => `${FOLDERS[entry.type]}/${entry.id}`
export const loadParts = (entry: Entry): Promise<Part[]> => parts.get(home(entry))!()
export const modelUrl = (entry: Entry): string | undefined => models.get(home(entry))
/** The thinned out model for the page of a whole vehicle; the full one when there is none. */
export const lightUrl = (entry: Entry): string | undefined => lights.get(home(entry)) ?? modelUrl(entry)
export const vehicleLayers: VehicleLayer[] = Object.values(vehicleLayerFiles)[0] ?? []
/** The lists stand for every type that has entries: the checker sees to it. */
export const layersOf = (type: EntryType): Named[] => layers.get(type)!
export const unitsOf = (type: EntryType): Named[] => units.get(type)!
