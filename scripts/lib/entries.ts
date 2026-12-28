import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Base } from '../../src/base.ts'
import { FOLDERS, TYPES, type EntryType } from '../../src/types.ts'

/** Ids of the entries of one type; none when the type has no folder yet. */
export function entryIds(root: string, type: EntryType): string[] {
  const folder = join(root, FOLDERS[type])
  return existsSync(folder) ? readdirSync(folder, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : []
}

/** Folder of an entry, whatever its type: an id is used once in the whole catalogue. */
export function entryFolder(root: string, id: string): string {
  const type = TYPES.find((t) => entryIds(root, t).includes(id))
  if (!type) throw new Error(`no entry ${id} in ${TYPES.map((t) => join(root, FOLDERS[t])).join(', ')}`)
  return join(root, FOLDERS[type], id)
}

/** What an entry stands on (ADR 0007); undefined when it stands on its own. */
export function baseOf(root: string, id: string): Base | undefined {
  const type = TYPES.find((t) => entryIds(root, t).includes(id))
  const file = type && join(root, FOLDERS[type], id, `${type}.json`)
  return file && existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as { base?: Base }).base : undefined
}

/** All that decides how the parts of an entry are built, beside the common scripts: the folders with the scripts of its base and its own, and what of the base is left out. */
export function madeFrom(root: string, id: string): { folders: string[]; left: string } {
  const base = baseOf(root, id)
  const folders = [...(base ? [base.entry] : []), id].map((e) => join(entryFolder(root, e), 'model'))
  return { folders: folders.filter((f) => existsSync(f)), left: base ? [...base.without].sort().join() : '' }
}
