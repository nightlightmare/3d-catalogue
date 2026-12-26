import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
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
