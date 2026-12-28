/** What a page with a model shows: one entry, or a whole vehicle put together from its entries (ADR 0005). The page and the viewer see no difference. */
import { entries, layersOf, loadParts, modelsOf, vehicleLayers, type Entry, type ModelFile, type Named, type Part, type Placed, type Text, type Vehicle, type Written, type Year } from './catalogue.ts'

/** A part as the page holds it. Two entries may both have an `oil-pan`, so in a vehicle the key names the entry too. */
export interface Item extends Part {
  key: string
  entry: Entry
  /** Whose sources the card names: the entry, or the base it stands on (ADR 0007). */
  by: Entry
  /** The same for its part numbers: a card of the base may have those of the entry. */
  numbersBy: Entry
}
export interface Piece {
  entry: Entry
  /** None when it has no model yet, two when it stands on another entry. */
  files: ModelFile[]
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
  pieces: [{ entry, files: modelsOf(entry), prefix: '' }],
})

export function wholeOf(vehicle: Vehicle, year: Year): Subject {
  const pieces = year.scene!.map((place): Piece => {
    const entry = entries.find((e) => e.id === place.entry)!
    return { entry, files: modelsOf(entry, true), prefix: `${entry.type}/`, place }
  })
  const name = `${vehicle.make} ${vehicle.model}`
  const note = [year.bodyCode, year.year].filter(Boolean).join(', ')
  return { id: `${vehicle.id}-${year.year}`, name: { ru: name, en: name }, note: { ru: note, en: note }, draft: pieces.some((p) => p.entry.status === 'draft'), whole: true, layers: vehicleLayers, pieces }
}

/** The parts of a piece in the layers of the page. In a vehicle a layer holds several of the entry, one after the other, and the steps run on. */
export function arrange(cards: Written[], piece: Piece, whole: boolean): { items: Item[]; stepOf: (kind: string, own?: number) => number | undefined } {
  const { entry, prefix } = piece
  if (!whole) return { items: cards.map(({ part, ...by }) => ({ ...part, key: part.kind, entry, ...by })), stepOf: (_, own) => own }
  const parts = cards.map((c) => c.part)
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
    items: cards.map(({ part: p, ...by }) => ({ ...p, key: prefix + p.kind, entry, ...by, layer: from.get(p.layer)!.layer, step: p.step + before.get(p.kind)! })),
    stepOf: (kind, own) => (own === undefined ? undefined : own + (before.get(kind) ?? 0)),
  }
}

export async function loadItems(subject: Subject): Promise<{ items: Item[]; steps: ((kind: string, own?: number) => number | undefined)[] }> {
  const all = await Promise.all(subject.pieces.map(async (piece) => arrange(await loadParts(piece.entry), piece, subject.whole)))
  return { items: all.flatMap((a) => a.items), steps: all.map((a) => a.stepOf) }
}
