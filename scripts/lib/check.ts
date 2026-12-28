import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Ajv, type ValidateFunction } from 'ajv'
import { onBase, type Base } from '../../src/base.ts'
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
  step: number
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
  extras?: { kind?: string; direction?: number[]; on?: string; step?: number; uncovers?: string }
}
interface Glb {
  nodes: GlbNode[]
  /** Names of the materials. */
  materials: string[]
  /** The materials of the pieces of each mesh, by their place in the list; none where a piece has none. */
  meshes: (number | undefined)[][]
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

export function glbContent(file: Buffer): Glb {
  if (file.toString('latin1', 0, 4) !== 'glTF') throw new Error('not a .glb file')
  const { nodes = [], materials = [], meshes = [] } = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12))) as {
    nodes?: GlbNode[]
    materials?: { name?: string }[]
    meshes?: { primitives: { material?: number }[] }[]
  }
  return { nodes, materials: materials.map((m) => m.name ?? ''), meshes: meshes.map((m) => m.primitives.map((p) => p.material)) }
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
  for (const type of TYPES) checkType(root, type, ids[type], all, report, valid)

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

/** What an entry on a base (ADR 0007) shows of it. */
interface Under {
  parts: Part[]
  nodes: GlbNode[]
  /** Nodes that are left out, with their kinds. */
  left: Map<string, string>
  modelled: boolean
}

/** Reads the base of an entry. Null when there is nothing one could stand on; what is wrong inside the base is said at the base. */
function readBase(root: string, type: EntryType, all: string[], base: Base, status: string, where: string, report: Report): Under | null {
  const fail = (text: string): null => {
    report.errors.push(`${where}: ${text}`)
    return null
  }
  const folder = join(root, FOLDERS[type], base.entry)
  if (!existsSync(folder)) return fail(all.includes(base.entry) ? `the base ${base.entry} is not of the type ${type}` : `the base ${base.entry} is not there`)
  if (!existsSync(join(folder, `${type}.json`)) || !existsSync(join(folder, 'parts.json'))) return null
  const under = read(join(folder, `${type}.json`)) as { status: string; base?: Base }
  if (under.base) return fail(`the base ${base.entry} stands on another entry itself`)
  if (status === 'accepted' && under.status !== 'accepted') fail(`is accepted, but its base ${base.entry} is not`)
  const parts = read(join(folder, 'parts.json')) as Part[]
  if (!validator('parts')(parts)) return null
  for (const kind of base.without) if (!parts.some((p) => p.kind === kind)) fail(`the base has no ${kind} to be left out`)
  const model = join(folder, 'model.glb')
  const nodes = existsSync(model) ? glbContent(readFileSync(model)).nodes.filter((n) => n.mesh !== undefined) : []
  const gone = (n: GlbNode): boolean => base.without.includes(n.extras?.kind ?? '')
  return { parts, nodes: nodes.filter((n) => !gone(n)), left: new Map(nodes.filter(gone).map((n) => [n.name ?? '', n.extras!.kind!])), modelled: nodes.length > 0 }
}

/** The lists and the entries of one type. A type that has neither yet is fine. */
function checkType(root: string, type: EntryType, ids: string[], all: string[], report: Report, valid: Valid): void {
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
    const entry = read(join(folder, identity)) as { id: string; status: string; base?: Base; specs: { source: string }; sources: Record<string, unknown> }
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
    if (!parts.length && !entry.base) fail(`${at('parts.json')}: lists no part`)
    const checkValues = (values: Valued[], where: string): void => {
      for (const v of values) known(v.source, where)
      if (new Set(values.filter((v) => v.status === 'conflict').map((v) => v.value)).size === 1) fail(`${where}: a conflict needs at least two different values`)
    }
    const own = new Set<string>()
    for (const part of parts) {
      const where = `${at('parts.json')} ${part.kind}`
      if (own.has(part.kind)) fail(`${where}: the kind is listed twice`)
      own.add(part.kind)
      if (!layerIds.has(part.layer)) fail(`${where}: unknown layer ${part.layer}`)
      if (!unitIds.has(part.unit)) fail(`${where}: unknown unit ${part.unit}`)
      known(part.shape.source, where)
      for (const values of [part.partNumber ?? [], part.torque]) checkValues(values, where)
    }

    const under = entry.base ? readBase(root, type, all, entry.base, entry.status, at(identity), report) : undefined
    if (under === null) continue
    const file = at('part-numbers.json')
    if (existsSync(join(folder, 'part-numbers.json'))) {
      const numbers = read(join(folder, 'part-numbers.json')) as Record<string, Valued[]>
      links(numbers, file, report.errors)
      if (!under) fail(`${file}: there is no base whose numbers it could replace`)
      else if (valid('partNumbers', numbers, file))
        for (const [kind, values] of Object.entries(numbers)) {
          const where = `${file} ${kind}`
          if (own.has(kind)) fail(`${where}: has a card in parts.json, the number belongs there`)
          else if (entry.base!.without.includes(kind)) fail(`${where}: is left out of the base`)
          else if (!under.parts.some((p) => p.kind === kind)) fail(`${where}: the base has no such kind`)
          checkValues(values, where)
        }
    }
    const kinds = new Map((under ? onBase(under.parts, parts, entry.base!.without).map((x) => x.part) : parts).map((p) => [p.kind, p]))
    const model = join(folder, 'model.glb')
    if (!existsSync(model) && !under?.modelled) {
      report.notes.push(`${id}: no model yet`)
      continue
    }
    if (!existsSync(model)) report.notes.push(`${id}: no model of its own, it shows what it has of its base`)
    const { nodes, materials, meshes } = existsSync(model) ? glbContent(readFileSync(model)) : { nodes: [], materials: [], meshes: [] }
    // The viewer would draw it as steel and say nothing.
    for (const name of materials) if (!Object.hasOwn(MATERIALS, name)) fail(`${at('model.glb')}: the material ${name || 'without a name'} is not in the palette`)
    checkPieces(at('model.glb'), { nodes, materials, meshes }, report)
    checkModel(at('model.glb'), nodes, kinds, entry.status === 'draft', report, under)
  }
}

/** A node has one piece for each material it is made of (ADR 0006): two of the same would only cost a second call to draw. */
function checkPieces(where: string, { nodes, materials, meshes }: Glb, report: Report): void {
  for (const { name, mesh } of nodes) {
    const made = meshes[mesh ?? -1] ?? []
    if (made.includes(undefined)) report.errors.push(`${where}: node ${name} has a piece without a material`)
    for (const twice of new Set(made.filter((m, i) => m !== undefined && made.indexOf(m) !== i))) report.errors.push(`${where}: node ${name} has two pieces of ${materials[twice!]}`)
  }
}

/** `under`: what stands there of the base. Then the model is whole only with it, and each kind comes from one of the two. */
function checkModel(where: string, drawn: GlbNode[], kinds: Map<string, Part>, draft: boolean, report: Report, under?: Under): void {
  const nodes = [...(under?.nodes ?? []), ...drawn]
  const own = new Set(drawn.filter((n) => n.mesh !== undefined).map((n) => n.extras?.kind ?? ''))
  for (const kind of new Set(under?.nodes.map((n) => n.extras?.kind ?? ''))) if (own.has(kind)) report.errors.push(`${where}: ${kind} is drawn here and in the base; to draw it anew, name it in "without"`)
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
  for (const { name, extras } of nodes) {
    if (!extras?.on || names.has(extras.on)) continue
    const left = under?.left.get(extras.on)
    // The carrier is to be drawn anew and is not yet: that is a kind a draft may miss.
    if (draft && left && kinds.has(left) && !own.has(left)) report.notes.push(`${where}: node ${name} waits for ${extras.on} to be drawn anew`)
    else report.errors.push(`${where}: node ${name} rides on ${extras.on}, which is ${left ? 'left out of the base' : 'not there'}`)
  }
  for (const name of drawn.flatMap((n) => n.extras?.uncovers?.split(' ') ?? [])) if (!under?.nodes.some((n) => n.name === name)) report.errors.push(`${where}: uncovers ${name}, which is not there of the base`)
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
