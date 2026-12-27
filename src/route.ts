import type { Entry, Vehicle, Year } from './catalogue.ts'
import { FOLDERS, TYPES, type EntryType } from './types.ts'

/** Path after `#/`, for example ['engine', 'mitsubishi', '6g75', 'pajero4']. */
export const parse = (hash: string): string[] =>
  hash.replace(/^#?\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)
export const link = (...steps: string[]): string => `#/${steps.map(encodeURIComponent).join('/')}`

export const slug = (text: string): string =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** The types that the first screen offers. The others are reached from a vehicle. */
export const FIRST: EntryType[] = ['engine', 'gearbox']

export function entrySteps(e: Entry): string[] {
  const start = `${slug(e.make)}-${slug(e.code)}-`
  return [e.type, slug(e.make), slug(e.code), e.id.startsWith(start) ? e.id.slice(start.length) : e.id]
}
/** Last step of the page with the whole vehicle in 3D. */
export const WHOLE = 'whole'
export const vehicleSteps = (v: Vehicle, year: number): string[] => ['vehicle', slug(v.make), slug(v.model), String(year)]

/** Where the arrow of an entry's page leads: one step up, or to the vehicle it is fitted to when the way in does not offer its type. */
export function above(e: Entry, vehicles: Vehicle[]): string[] {
  if (!FIRST.includes(e.type))
    for (const v of vehicles) for (const y of v.years) if (y[FOLDERS[e.type]]?.includes(e.id)) return vehicleSteps(v, y.year)
  return entrySteps(e).slice(0, -1)
}

export interface Option {
  step: string
  title: string
  note?: string
}
export type Branch = EntryType | 'vehicle'
export type Place =
  | { at: 'start' }
  | { at: 'choice'; branch: Branch; level: 0 | 1 | 2; options: Option[] }
  | { at: 'entry'; entry: Entry }
  | { at: 'vehicle' | 'whole'; vehicle: Vehicle; year: Year }
  | { at: 'support' | 'next' }
  | { at: 'lost' }

const unique = (options: Option[]): Option[] => [...new Map(options.map((o) => [o.step, o])).values()].sort((a, b) => a.title.localeCompare(b.title))

/** Where a path leads: a list to choose from or a page (SPEC §2). */
export function resolve(path: string[], entries: Entry[], vehicles: Vehicle[], lang: 'ru' | 'en'): Place {
  const [branch, make, model, last, ...rest] = path
  if (!branch) return { at: 'start' }
  if ((branch === 'support' || branch === 'next') && !make) return { at: branch }
  if (rest.length && !(branch === 'vehicle' && rest.length === 1 && rest[0] === WHOLE)) return { at: 'lost' }
  const level = Math.min(path.length - 1, 3) as 0 | 1 | 2 | 3
  const type = TYPES.find((t) => t === branch)
  if (type) {
    const fits = entries.filter((e) => entrySteps(e).every((s, i) => i >= path.length || s === path[i]))
    if (!fits.length) return { at: 'lost' }
    if (level === 3) return { at: 'entry', entry: fits[0]! }
    const options = fits.map((e): Option => ({
      step: entrySteps(e)[path.length]!,
      ...(level === 0 ? { title: e.make } : level === 1 ? { title: e.code, note: e.name[lang] } : { title: e.version[lang], ...(e.version.bodyCode ? { note: e.version.bodyCode } : {}) }),
    }))
    return { at: 'choice', branch: type, level, options: unique(options) }
  }
  if (branch === 'vehicle') {
    const fits = vehicles.filter((v) => (!make || slug(v.make) === make) && (!model || slug(v.model) === model))
    if (!fits.length) return { at: 'lost' }
    if (level === 3) {
      const vehicle = fits[0]!
      const year = vehicle.years.find((y) => String(y.year) === last)
      if (!year || (rest.length && !year.scene)) return { at: 'lost' }
      return { at: rest.length ? 'whole' : 'vehicle', vehicle, year }
    }
    const options = fits.flatMap((v): Option[] =>
      level === 0 ? [{ step: slug(v.make), title: v.make }]
      : level === 1 ? [{ step: slug(v.model), title: v.model }]
      : v.years.map((y) => ({ step: String(y.year), title: String(y.year), ...(y.bodyCode ? { note: y.bodyCode } : {}) })))
    return { at: 'choice', branch, level, options: unique(options) }
  }
  return { at: 'lost' }
}
