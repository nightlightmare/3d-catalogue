/** Where parts go when the model is exploded or a layer comes off. Pure geometry, the same for every entry (SPEC §5). */
export type Vec = readonly [number, number, number]

export interface Piece {
  name: string
  kind: string
  /** Place in the disassembly, the first to come off is 0. Copies of a kind share it, unless they leave one by one. */
  order: number
  direction: Vec
  /** Name of the piece that carries this one once it is off. */
  on?: string | undefined
  /** Set by the model on a carrier whose riders come off it backwards, into the space it has left: a door. */
  room?: boolean | undefined
  /** Corners of the bounding box when assembled. */
  min: Vec
  max: Vec
}

export interface Place {
  /** Place in the whole disassembly. */
  order: number
  /** Number of the layer. */
  layer: number
  /** 0..1 of the way in the removal of the layer. */
  turn: number
}

/**
 * Every kind gets its place in the disassembly: by layer, then by step. A node with a step of its own, between two whole ones, leaves apart from
 * the other copies: the discs and plates of a clutch come off in turn.
 */
export function disassembly(parts: { kind: string; layer: string; step: number }[], layers: { id: string }[]): (kind: string, step?: number) => Place | null {
  const rank = new Map(layers.map((l, i) => [l.id, i]))
  const sorted = [...parts].sort((a, b) => rank.get(a.layer)! - rank.get(b.layer)! || a.step - b.step)
  const own = new Map(sorted.map((p, order) => [p.kind, { ...p, order }]))
  const last = new Map<string, number>()
  for (const p of sorted) last.set(p.layer, Math.max(last.get(p.layer) ?? 1, p.step))
  return (kind, step) => {
    const part = own.get(kind)
    if (!part) return null
    const at = step ?? part.step
    let order = part.order
    if (at !== part.step) {
      const before = [...own.values()].filter((p) => p.layer === part.layer && p.step <= at).at(-1)
      order = before ? before.order + Math.min(0.999, at - before.step) : [...own.values()].find((p) => p.layer === part.layer)!.order - 0.5
    }
    return { order, layer: rank.get(part.layer)!, turn: at / last.get(part.layer)! }
  }
}

const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** How far a box reaches along a direction. */
export function reach(min: Vec, max: Vec, d: Vec): [number, number] {
  let lo = 0
  let hi = 0
  for (const i of [0, 1, 2] as const) {
    const a = min[i] * d[i]
    const b = max[i] * d[i]
    lo += Math.min(a, b)
    hi += Math.max(a, b)
  }
  return [lo, hi]
}

/** Does a rider leave its carrier against the way the carrier itself goes, and does the carrier give it room for that? */
export const backwards = (rider: Pick<Piece, 'direction'>, carrier: Pick<Piece, 'direction' | 'room'>): boolean =>
  carrier.room === true && dot(rider.direction, carrier.direction) < -0.9

/** Do two copies leave along axes that have little in common? */
const across = (a: Piece, b: Piece): boolean => a.direction.reduce((sum, c, i) => sum + Math.abs(c * b.direction[i]!), 0) < 0.5

/** Do two boxes hide each other when looked at along the direction? */
function inTheWay(a: Piece, b: Piece, d: Vec): boolean {
  for (const i of [0, 1, 2] as const) {
    if (Math.abs(d[i]) > 0.55) continue // the axes the part travels along
    if (a.max[i] <= b.min[i] || b.max[i] <= a.min[i]) return false
  }
  return true
}

/** Pieces that leave along one line, or off one carrier. */
const row = (p: Piece): string => `${p.on ?? ''} ${p.direction.map((c) => c.toFixed(1)).join()}`

/**
 * Distance of every piece along its own direction in the full explosion. What comes off earlier ends up further out: each kind
 * clears by `gap` the part of the size `share` of everything under it that goes the same way, the riders of a carrier under it too. Copies of a
 * kind move together, unless their places in the disassembly differ or they leave across each other. A row that would get longer than `limit` gets smaller gaps, but the order in it stays.
 * A carrier with `room` (a door: the parts inside come off towards the cabin) goes as much further out, so that its riders fit behind it;
 * they stand apart by the size of their carrier, not of the whole model.
 */
export function explode(pieces: Piece[], gap: number, limit = Infinity, share = 0.55): Map<string, number> {
  const tight = new Map<string, number>()
  for (let round = 0; ; round++) {
    const out = spread(pieces, gap, share, tight)
    const longest = new Map<string, number>()
    for (const p of pieces) longest.set(row(p), Math.max(longest.get(row(p)) ?? 0, out.get(p.name)!))
    const long = [...longest].filter(([, length]) => length > limit * 1.01)
    if (!long.length || round === 12) return out
    for (const [key, length] of long) tight.set(key, (tight.get(key) ?? 1) * Math.max(0.3, (limit / length) * 0.95))
  }
}

function spread(pieces: Piece[], gap: number, share: number, tight: Map<string, number>): Map<string, number> {
  const named = new Map(pieces.map((p) => [p.name, p]))
  const size = (group: Piece[]): number => Math.hypot(...([0, 1, 2] as const).map((i) => Math.max(...group.map((p) => p.max[i])) - Math.min(...group.map((p) => p.min[i]))))
  const whole = size(pieces)
  const groups = new Map<string, Piece[]>()
  for (const p of [...pieces].sort((a, b) => b.order - a.order)) {
    // Copies that leave across each other's way, one up and one aside, have nothing to keep them together. The two sides of an engine have.
    let key = `${p.kind} ${p.order}`
    for (let first = groups.get(key)?.[0]; first && across(p, first); first = groups.get(key)?.[0]) key += "'"
    groups.set(key, [...(groups.get(key) ?? []), p])
  }
  const out = new Map<string, number>()
  const placed: Piece[] = []
  const along = (carrier: string, way: Vec): number | null => {
    const c = named.get(carrier)
    return c && out.has(carrier) && dot(c.direction, way) > 0.95 ? out.get(carrier)! : null
  }
  for (const group of groups.values()) {
    let distance = 0
    const carrier = named.get(group[0]!.on ?? '')
    const apart = carrier && backwards(group[0]!, carrier) ? (gap * size([carrier])) / whole : gap
    for (const p of group) {
      const k = tight.get(row(p)) ?? 1
      const [lo, hi] = reach(p.min, p.max, p.direction)
      for (const q of placed) {
        if (dot(p.direction, q.direction) < 0.95 || !inTheWay(p, q, p.direction)) continue
        // What rides on a carrier that goes the same way stands as far out as both together.
        const ride = q.on === p.on ? 0 : p.on || !q.on ? null : along(q.on, p.direction)
        if (ride === null) continue
        const under = reach(q.min, q.max, p.direction)
        const overlap = Math.max(0, under[1] - lo) * share * k
        const behind = (under[0] + under[1] - lo - hi) / 2
        distance = Math.max(distance, ride + out.get(q.name)! + Math.max(overlap, behind) + apart * k)
      }
      if (placed.length || p.on) distance = Math.max(distance, apart * k)
      // A part that sits inside its carrier comes out of it whole, or there would be nothing to see.
      if (carrier && !backwards(p, carrier)) distance = Math.max(distance, (reach(carrier.min, carrier.max, p.direction)[1] - lo) * k + apart * k)
    }
    // What comes off later is already placed, the riders among it.
    distance += Math.max(0, ...group.flatMap((p) => placed.filter((q) => q.on === p.name && backwards(q, p)).map((q) => out.get(q.name)!)))
    for (const p of group) {
      out.set(p.name, distance)
      placed.push(p)
    }
  }
  return out
}

/** Smooth start and stop. */
export const ease = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))

/** A number on its way to a target. A new target starts from wherever the number is now, so a motion can always be interrupted. */
export class Glide {
  private from: number
  private to: number
  private start = 0
  private time = 0

  constructor(value: number) {
    this.from = this.to = value
  }
  at(now: number): number {
    return this.time <= 0 ? this.to : this.from + (this.to - this.from) * ease((now - this.start) / this.time)
  }
  go(to: number, now: number, time: number, delay = 0): void {
    if (to === this.to) return
    this.from = this.at(now)
    this.to = to
    this.start = now + delay
    this.time = time
  }
  get target(): number {
    return this.to
  }
  moving(now: number): boolean {
    return this.time > 0 && now < this.start + this.time
  }
}
