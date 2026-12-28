import * as THREE from 'three'

/** Parts in a batch are drawn by it: the camera does not see this layer, a ray for a tap has to. */
export const BATCHED = 1

/** What a part, or what of it is of one material, looks like in this frame. */
export interface Drawn {
  mesh: THREE.Mesh
  /** Name of the material; parts of one name look the same as long as they do not glow. */
  look: string
  opacity: number
  /** Nothing about it differs from its material but the opacity. */
  plain: boolean
}

/** The other side of the car. */
const MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1)

interface Batch {
  mesh: THREE.BatchedMesh
  material: THREE.MeshStandardMaterial
  /** Holds the mirrored parts: the batch as a whole is mirrored, for the faces of all its parts have to turn the same way. */
  mirrored: boolean
  members: { part: Drawn; slot: number }[]
}

/** Which attributes a geometry has and how they are stored: only equal ones can share a buffer. */
function layout({ index, attributes }: THREE.BufferGeometry): string {
  const words = Object.keys(attributes).sort().map((name) => {
    const { itemSize, normalized, array } = attributes[name]!
    return `${name} ${itemSize} ${normalized} ${array.constructor.name}`
  })
  return [index ? 'indexed' : 'plain', ...words].join()
}

/**
 * Draws all parts of one material together. A vehicle has about two thousand parts, and a call for each of them is too much for a phone.
 * A part of several materials has a place in the batch of each, so it costs no call of its own.
 * A part that looks different from the others for a while (chosen, or fading on its own) leaves its batch and is drawn alone.
 */
export class Batches {
  private readonly batches: Batch[] = []
  private readonly scene: THREE.Scene

  constructor(scene: THREE.Scene, parts: Iterable<Drawn & { material: THREE.MeshStandardMaterial }>) {
    this.scene = scene
    const groups = new Map<string, (Drawn & { material: THREE.MeshStandardMaterial })[]>()
    for (const part of parts) {
      const key = `${part.look} ${part.mesh.matrixWorld.determinant() < 0} ${layout(part.mesh.geometry)}`
      groups.set(key, [...(groups.get(key) ?? []), part])
    }
    for (const group of groups.values()) {
      if (group.length < 2) continue
      const size = (count: (g: THREE.BufferGeometry) => number): number => group.reduce((n, p) => n + count(p.mesh.geometry), 0)
      const material = group[0]!.material.clone()
      const mesh = new THREE.BatchedMesh(group.length, size((g) => g.getAttribute('position').count), size((g) => g.index?.count ?? 0), material)
      mesh.sortObjects = false
      mesh.frustumCulled = false // it looks at each part instead
      const mirrored = group[0]!.mesh.matrixWorld.determinant() < 0
      if (mirrored) mesh.applyMatrix4(MIRROR)
      const members = group.map((part) => ({ part, slot: mesh.addInstance(mesh.addGeometry(part.mesh.geometry)) }))
      this.batches.push({ mesh, material, mirrored, members })
      scene.add(mesh)
    }
  }

  /** To be called when a part has moved or changed its look. */
  update(): void {
    const own = new THREE.Matrix4()
    for (const { mesh, material, mirrored, members } of this.batches) {
      // A batch has one opacity: that of most of its parts, so that ghosts stay together as well.
      const count = new Map<number, number>()
      for (const { part } of members) if (part.mesh.visible && part.plain) count.set(part.opacity, (count.get(part.opacity) ?? 0) + 1)
      let opacity = 1
      for (const [value, n] of count) if (n > (count.get(opacity) ?? 0)) opacity = value
      let any = false
      for (const { part, slot } of members) {
        const inside = part.mesh.visible && part.plain && part.opacity === opacity
        part.mesh.layers.set(inside ? BATCHED : 0)
        if (inside !== mesh.getVisibleAt(slot)) mesh.setVisibleAt(slot, inside)
        if (inside) mesh.setMatrixAt(slot, mirrored ? own.multiplyMatrices(MIRROR, part.mesh.matrixWorld) : part.mesh.matrixWorld)
        any ||= inside
      }
      mesh.visible = any
      material.opacity = opacity
      const solid = opacity > 0.99
      if (material.transparent === solid) {
        material.transparent = !solid
        material.depthWrite = solid
        material.needsUpdate = true
      }
    }
  }

  dispose(): void {
    for (const { mesh, material } of this.batches) {
      this.scene.remove(mesh)
      mesh.dispose()
      material.dispose()
    }
  }
}
