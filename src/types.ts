/** The types of entries and the folder of each (ADR 0004). A type also names the identity file and the lists of layers and units. */
export const FOLDERS = { engine: 'engines', gearbox: 'gearboxes', body: 'bodies', chassis: 'chassis' } as const
export type EntryType = keyof typeof FOLDERS
export const TYPES = Object.keys(FOLDERS) as EntryType[]
