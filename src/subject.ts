/** What a page with a model shows: one entry, or a whole vehicle put together from its entries (ADR 0005). The page and the viewer see no difference. */
import { entries, layersOf, lightUrl, loadParts, modelUrl, vehicleLayers, type Entry, type Named, type Part, type Placed, type Text, type Vehicle, type Year } from './catalogue.ts'

/** A part as the page holds it. Two entries may both have an `oil-pan`, so in a vehicle the key names the entry too. */
export interface Item extends Part {
  key: string
  entry: Entry
}
export interface Piece {
  entry: Entry
  url: string | undefined
  /** Stands before the names of the nodes and kinds of this piece. */
  prefix: string
  place?: Placed
}
export interface Subject {
  id: string
  name: Text
  note: Text
  draft: boolean
  whole: boolean
  layers: Named[]
  pieces: Piece[]
}

export const subjectOf = (entry: Entry): Subject => ({
  id: entry.id, name: entry.name, note: entry.version, draft: entry.status === 'draft', whole: false, layers: layersOf(entry.type),
  pieces: [{ entry, url: modelUrl(entry), prefix: '' }],
})

export function wholeOf(vehicle: Vehicle, year: Year): Subject {
  const pieces = year.scene!.map((place): Piece => {
    const entry = entries.find((e) => e.id === place.entry)!
    return { entry, url: lightUrl(entry), prefix: `${entry.type}/`, place }
  })
  const name = `${vehicle.make} ${vehicle.model}`
  const note = [year.bodyCode, year.year].filter(Boolean).join(', ')
  return { id: `${vehicle.id}-${year.year}`, name: { ru: name, en: name }, note: { ru: note, en: note }, draft: pieces.some((p) => p.entry.status === 'draft'), whole: true, layers: vehicleLayers, pieces }
}

/** The parts of a piece in the layers of the page. In a vehicle a layer holds several of the entry, one after the other, and the steps run on. */
export function arrange(parts: Part[], piece: Piece, whole: boolean): { items: Item[]; stepOf: (kind: string, own?: number) => number | undefined } {
  const { entry, prefix } = piece
  if (!whole) return { items: parts.map((p) => ({ ...p, key: p.kind, entry })), stepOf: (_, own) => own }
  const longest = (layer: string): number => Math.max(0, ...parts.filter((p) => p.layer === layer).map((p) => p.step))
  const from = new Map<string, { layer: string; before: number }>()
  for (const layer of vehicleLayers) {
    let before = 0
    for (const id of layer.takes[entry.type] ?? []) {
      from.set(id, { layer: layer.id, before })
      before += longest(id)
    }
  }
  const before = new Map(parts.map((p) => [p.kind, from.get(p.layer)!.before]))
  return {
    items: parts.map((p) => ({ ...p, key: prefix + p.kind, entry, layer: from.get(p.layer)!.layer, step: p.step + before.get(p.kind)! })),
    stepOf: (kind, own) => (own === undefined ? undefined : own + (before.get(kind) ?? 0)),
  }
}

export async function loadItems(subject: Subject): Promise<{ items: Item[]; steps: ((kind: string, own?: number) => number | undefined)[] }> {
  const all = await Promise.all(subject.pieces.map(async (piece) => arrange(await loadParts(piece.entry), piece, subject.whole)))
  return { items: all.flatMap((a) => a.items), steps: all.map((a) => a.stepOf) }
}
