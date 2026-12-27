/**
 * What is equal for all entries (ADR 0002, SPEC §4, §5). Version 1 is frozen in `schema/contract.json`, and `pnpm check:catalogue` compares the two:
 * a material may be added, nothing here may change without the user's word and a new version.
 */

/** Look of a part by what it is made of. The name comes from the model. Without `opacity` one cannot see through it. */
export type Material = readonly [color: number, metalness: number, roughness: number, opacity?: number]
export const MATERIALS: Record<string, Material> = {
  'cast-aluminium': [0x8d9296, 0.55, 0.62],
  'machined-aluminium': [0xc9cdd1, 1, 0.3],
  'cast-iron': [0x4a4c50, 0.6, 0.65],
  steel: [0x9aa1ab, 1, 0.3],
  'dark-steel': [0x4a4e56, 0.95, 0.42],
  rubber: [0x26272a, 0, 0.85],
  'black-plastic': [0x1f2124, 0, 0.55],
  gasket: [0x6d7f8d, 0.5, 0.5],
  copper: [0xc98455, 1, 0.38],
  'sensor-plastic': [0x2c2e33, 0, 0.45],
  'white-plastic': [0xc9c7bd, 0, 0.5],
  friction: [0x4e4034, 0, 0.9],
  paint: [0x9aa1a8, 0.15, 0.34],
  glass: [0x27323a, 0, 0.06, 0.38],
  'clear-glass': [0xd5dde2, 0, 0.05, 0.24],
  chrome: [0xd9dde0, 1, 0.14],
  lamp: [0x8f979e, 0.75, 0.16],
  'red-lens': [0x9c1216, 0, 0.18],
  fabric: [0x5d5a56, 0, 0.95],
  film: [0xaeb4b8, 0, 0.5, 0.5],
}

export type View = 'iso' | 'front' | 'left' | 'right' | 'rear' | 'top'
/** Where the camera stands, seen from the middle of the model. */
export const VIEWS: Record<View, readonly [number, number, number]> = {
  iso: [0.62, 0.62, 0.82], front: [0, 0.12, 1], left: [1, 0.12, 0], right: [-1, 0.12, 0], rear: [0, 0.12, -1], top: [0, 1, 0.02],
}

/** Times are milliseconds, distances are shares of the size of what is shown: an engine moves on the screen like a body. */
export const MOTION = {
  /** Taking off one layer, all its parts together. */
  layer: 600,
  /** Hide, isolate, ghost, the model coming in. */
  fade: 200,
  /** Highlight of the chosen part. */
  glow: 150,
  /** The way of the camera to a part or a view. */
  flight: 500,
  /** How far a part goes when its layer comes off. */
  travel: 0.2167,
  /** Between two parts of the exploded view, and the longest row of them. */
  entry: { gap: 0.035, longest: 2.2 },
  /** The same for a whole vehicle: many more parts share the room. */
  vehicle: { gap: 0.012, longest: 1.1 },
}
