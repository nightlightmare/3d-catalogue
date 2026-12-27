import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Ajv, type ValidateFunction } from 'ajv'
import { MATERIALS } from '../../src/contract.ts'
import { FOLDERS, TYPES, type EntryType } from '../../src/types.ts'
import { entryIds } from './entries.ts'

export interface Report {
  errors: string[]
  notes: string[]
}

interface Valued {
  value: string
  source: string
  status: string
}
interface Part {
  kind: string
  layer: string
  unit: string
  qty: number | null
  partNumber: Valued[] | null
  torque: Valued[]
  shape: { source: string }
  direction: string
}
interface GlbNode {
  name?: string
  mesh?: number
  extras?: { kind?: string; direction?: number[]; on?: string; step?: number }
}

const schema = JSON.parse(readFileSync(new URL('../../schema/catalogue.schema.json', import.meta.url), 'utf8')) as object
const ajv = new Ajv({ allErrors: true, strict: false })
ajv.addSchema(schema)
const validator = (name: string): ValidateFunction => ajv.getSchema(`catalogue#/definitions/${name}`)!

const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'))

function links(value: unknown, path: string, found: string[]): void {
  if (typeof value === 'string') {
    if (/https?:|www\.|\.(com|ru|net|info|org)\b/i.test(value)) found.push(`${path}: a link or a site name in the data: ${value}`)
  } else if (value && typeof value === 'object') {
    for (const [key, inner] of Object.entries(value)) links(inner, `${path}/${key}`, found)
  }
}

export function glbContent(file: Buffer): { nodes: GlbNode[]; materials: string[] } {
  if (file.toString('latin1', 0, 4) !== 'glTF') throw new Error('not a .glb file')
  const { nodes = [], materials = [] } = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12))) as { nodes?: GlbNode[]; materials?: { name?: string }[] }
  return { nodes, materials: materials.map((m) => m.name ?? '') }
}

/** Checks one catalogue folder: shapes of the files, then what a schema cannot see. */
export function checkCatalogue(root: string): Report {
  const report: Report = { errors: [], notes: [] }
  const fail = (text: string): void => void report.errors.push(text)
  const valid: Valid = (name, data, where) => {
    const check = validator(name)
    if (check(data)) return true
    for (const e of check.errors ?? []) fail(`${where}${e.instancePath}: ${e.message}${e.params['allowedValues'] ? ` (${String(e.params['allowedValues'])})` : ''}`)
    return false
  }

  const ids = Object.fromEntries(TYPES.map((type) => [type, entryIds(root, type)])) as Record<EntryType, string[]>
  const all = TYPES.flatMap((type) => ids[type])
  for (const id of new Set(all.filter((id, i) => all.indexOf(id) !== i))) fail(`${id}: the id is used by two entries`)
  for (const type of TYPES) checkType(root, type, ids[type], report, valid)

  const vehicles = join(root, 'vehicles')
  let scenes = false
  for (const file of existsSync(vehicles) ? readdirSync(vehicles).filter((f) => f.endsWith('.json')) : []) {
    const vehicle = read(join(vehicles, file)) as { id: string; years: Year[] }
    links(vehicle, file, report.errors)
    if (!valid('vehicle', vehicle, file)) continue
    if (`${vehicle.id}.json` !== file) fail(`${file}: id is ${vehicle.id}`)
    for (const type of TYPES)
      for (const id of vehicle.years.flatMap((y) => y[FOLDERS[type]] ?? [])) if (!ids[type].includes(id)) fail(`${file}: no ${type} ${id}`)
    for (const { year, scene, ...fitted } of vehicle.years) {
      const own = TYPES.flatMap((type) => fitted[FOLDERS[type]] ?? [])
      const placed = (scene ?? []).map((s) => s.entry)
      for (const id of placed) if (!own.includes(id)) fail(`${file}: ${id} stands in the scene of ${year}, but is not fitted that year`)
      if (new Set(placed).size < placed.length) fail(`${file}: an entry stands twice in the scene of ${year}`)
      if (scene) scenes = true
    }
  }
  checkVehicleLayers(root, scenes, report, valid)
  return report
}

type Valid = (name: string, data: unknown, where: string) => boolean

type Year = Partial<Record<(typeof FOLDERS)[EntryType], string[]>> & { year: number; scene?: { entry: string }[] }

/** The layers of a whole vehicle hold every layer of every type once (ADR 0005). */
function checkVehicleLayers(root: string, needed: boolean, report: Report, valid: Valid): void {
  const file = 'layers/vehicle.json'
  if (!existsSync(join(root, file))) {
    if (needed) report.errors.push(`${file}: is not there, but a vehicle has a scene`)
    return
  }
  const layers = read(join(root, file)) as { id: string; takes: Partial<Record<EntryType, string[]>> }[]
  if (!valid('vehicleLayers', layers, file)) return
  if (new Set(layers.map((l) => l.id)).size < layers.length) report.errors.push(`${file}: a layer is listed twice`)
  for (const type of new Set(layers.flatMap((l) => Object.keys(l.takes)))) if (!TYPES.includes(type as EntryType)) report.errors.push(`${file}: no type ${type}`)
  for (const type of TYPES) {
    const list = join(root, 'layers', `${type}.json`)
    const own = existsSync(list) ? (read(list) as { id: string }[]).map((l) => l.id) : []
    const taken = layers.flatMap((l) => l.takes[type] ?? [])
    for (const id of own) {
      const times = taken.filter((t) => t === id).length
      if (times !== 1) report.errors.push(`${file}: the layer ${id} of ${type} stands in ${times} layers of the vehicle, not in one`)
    }
    for (const id of taken) if (!own.includes(id)) report.errors.push(`${file}: ${type} has no layer ${id}`)
  }
}

/** The lists and the entries of one type. A type that has neither yet is fine. */
function checkType(root: string, type: EntryType, ids: string[], report: Report, valid: Valid): void {
  const fail = (text: string): void => void report.errors.push(text)
  const list = (name: 'layers' | 'units'): Set<string> => {
    const file = `${name}/${type}.json`
    if (!existsSync(join(root, file))) {
      if (ids.length) fail(`${file}: is not there, but the catalogue has ${FOLDERS[type]}`)
      return new Set()
    }
    const items = read(join(root, file)) as { id: string }[]
    return new Set(valid('layers', items, file) ? items.map((x) => x.id) : [])
  }
  const layerIds = list('layers')
  const unitIds = list('units')

  const identity = `${type}.json`
  for (const id of ids) {
    const at = (file: string): string => `${id}/${file}`
    const folder = join(root, FOLDERS[type], id)
    const absent = [identity, 'parts.json'].filter((file) => !existsSync(join(folder, file)))
    for (const file of absent) fail(`${at(file)}: is not there`)
    if (absent.length) continue
    const entry = read(join(folder, identity)) as { id: string; status: string; specs: { source: string }; sources: Record<string, unknown> }
    const parts = read(join(folder, 'parts.json')) as Part[]
    links(entry, at(identity), report.errors)
    links(parts, at('parts.json'), report.errors)
    const shaped = valid('entry', entry, at(identity))
    if (!valid('parts', parts, at('parts.json')) || !shaped) continue
    if (entry.id !== id) fail(`${at(identity)}: id is ${entry.id}, the folder is ${id}`)

    const known = (source: string, where: string): void => {
      if (!Object.hasOwn(entry.sources, source)) fail(`${where}: unknown source ${source}`)
    }
    known(entry.specs.source, at(identity))
    const kinds = new Map<string, Part>()
    for (const part of parts) {
      const where = `${at('parts.json')} ${part.kind}`
      if (kinds.has(part.kind)) fail(`${where}: the kind is listed twice`)
      kinds.set(part.kind, part)
      if (!layerIds.has(part.layer)) fail(`${where}: unknown layer ${part.layer}`)
      if (!unitIds.has(part.unit)) fail(`${where}: unknown unit ${part.unit}`)
      known(part.shape.source, where)
      for (const values of [part.partNumber ?? [], part.torque]) {
        for (const v of values) known(v.source, where)
        if (new Set(values.filter((v) => v.status === 'conflict').map((v) => v.value)).size === 1) fail(`${where}: a conflict needs at least two different values`)
      }
    }

    const model = join(folder, 'model.glb')
    if (!existsSync(model)) {
      report.notes.push(`${id}: no model yet`)
      continue
    }
    const { nodes, materials } = glbContent(readFileSync(model))
    // The viewer would draw it as steel and say nothing.
    for (const name of materials) if (!Object.hasOwn(MATERIALS, name)) fail(`${at('model.glb')}: the material ${name || 'without a name'} is not in the palette`)
    checkModel(at('model.glb'), nodes, kinds, entry.status === 'draft', report)
  }
}

function checkModel(where: string, nodes: GlbNode[], kinds: Map<string, Part>, draft: boolean, report: Report): void {
  const count = new Map<string, number>()
  const names = new Set<string>()
  for (const { name = '', mesh, extras } of nodes) {
    if (mesh === undefined) continue
    const kind = extras?.kind ?? ''
    if (names.has(name)) report.errors.push(`${where}: two nodes named ${name}`)
    names.add(name)
    if (!kinds.has(kind)) report.errors.push(`${where}: node ${name} has no part (${kind || 'no kind'})`)
    else if (name !== kind && !name.startsWith(`${kind}-`)) report.errors.push(`${where}: node ${name} is not named after its kind ${kind}`)
    if (extras?.direction?.length !== 3) report.errors.push(`${where}: node ${name} has no direction`)
    if (extras?.step !== undefined && !(extras.step > 0)) report.errors.push(`${where}: node ${name} has a step that is not a number above 0`)
    // `side` and `in` turn round with the side of the car: +X is the left one (SPEC §4).
    const way = { side: 1, in: -1 }[kinds.get(kind)?.direction ?? '']
    const copy = /^-([lr])\d*$/.exec(name.slice(kind.length))?.[1]
    if (way && copy && extras?.direction && Math.sign(Math.round(extras.direction[0]!)) !== (copy === 'l' ? way : -way)) {
      report.errors.push(`${where}: node ${name} does not leave the way the list says, ${kinds.get(kind)!.direction}`)
    }
    count.set(kind, (count.get(kind) ?? 0) + 1)
  }
  for (const { name, extras } of nodes) if (extras?.on && !names.has(extras.on)) report.errors.push(`${where}: node ${name} rides on ${extras.on}, which is not there`)
  const missing: string[] = []
  for (const part of kinds.values()) {
    const have = count.get(part.kind) ?? 0
    if (part.qty !== null && have > part.qty) report.errors.push(`${where}: ${have} nodes of ${part.kind}, the list says ${part.qty}`)
    // A kind may be drawn as one node with a count (SPEC §4, bolts of a group).
    if (have === 0) missing.push(part.kind)
  }
  if (missing.length && draft) report.notes.push(`${where}: a draft, ${missing.length} of ${kinds.size} kinds are not modelled yet`)
  else for (const kind of missing) report.errors.push(`${where}: part ${kind} has no node`)
}
