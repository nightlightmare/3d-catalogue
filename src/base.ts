/** An entry on the base of another one (ADR 0007): how its list and that of the base become one. The page, the checker and the publishing all go by this file. */

/** `without`: the kinds whose nodes of the base are not shown, because the part is gone or the entry draws it anew. */
export interface Base {
  entry: string
  without: string[]
}
interface Listed {
  kind: string
  layer: string
  step: number
}

/**
 * The kinds of both. One the entry lists takes the place of the same one of the base; one that is only in `without` is gone.
 * A new kind, or one with another step, goes behind the last of its layer that comes off no later.
 */
export function onBase<P extends Listed>(base: P[], own: P[], without: readonly string[]): { part: P; own: boolean }[] {
  const mine = new Map(own.map((p) => [p.kind, p]))
  const same = (a: P, b: P | undefined): b is P => a.layer === b?.layer && a.step === b.step
  const all = base.flatMap((p) => {
    const instead = mine.get(p.kind)
    if (!instead) return without.includes(p.kind) ? [] : [{ part: p, own: false }]
    if (!same(p, instead)) return []
    mine.delete(p.kind)
    return [{ part: instead, own: true }]
  })
  for (const part of mine.values()) {
    const before = all.findLastIndex((x) => x.part.layer === part.layer && x.part.step <= part.step)
    const after = all.findIndex((x) => x.part.layer === part.layer)
    all.splice(before >= 0 ? before + 1 : after >= 0 ? after : all.length, 0, { part, own: true })
  }
  return all
}
