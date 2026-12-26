import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Batches, BATCHED, type Drawn } from './batches.ts'
import { backwards, explode, Glide, type Piece, type Place } from './motion.ts'

/** One file and where it stands. Several of them make a vehicle (ADR 0005). */
export interface Source {
  url: string
  /** Stands before the names of the nodes and kinds, so that two files may use the same ones. */
  prefix: string
  /** Millimetres. */
  at?: [number, number, number] | undefined
  /** Degrees, the front end up. */
  pitch?: number | undefined
  /** By the names of the file itself. */
  place: (kind: string, step?: number) => Place | null
}

/** Look of a part by what it is made of (SPEC §4). The name comes from the model. Without `opacity` one cannot see through it. */
const PALETTE: Record<string, [color: number, metalness: number, roughness: number, opacity?: number]> = {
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
const ACCENT = new THREE.Color(0xff5a2a)

export type View = 'iso' | 'front' | 'left' | 'right' | 'rear' | 'top'
const VIEWS: Record<View, [number, number, number]> = {
  iso: [0.62, 0.62, 0.82], front: [0, 0.12, 1], left: [1, 0.12, 0], right: [-1, 0.12, 0], rear: [0, 0.12, -1], top: [0, 1, 0.02],
}

/** What the page wants to see. The stage finds the way there from wherever the parts are. */
export interface Look {
  explode: number
  layersOff: number
  hidden: ReadonlySet<string>
  isolated: string | null
  selected: { kind: string; node?: string | undefined } | null
  /** Chosen from the list: the rest turns see-through. */
  ghost: boolean
}

interface Actor extends Piece, Drawn {
  material: THREE.MeshStandardMaterial
  color: THREE.Color
  metalness: number
  /** How much of the light the material itself stops, 1 for all but glass. */
  dense: number
  home: THREE.Vector3
  source: Source
  /** Cannot be seen while its entry is closed: a vehicle does not draw it then. */
  inside: boolean
  along: THREE.Vector3
  layer: number
  /** 0..1 of the way in the removal of the layer. */
  turn: number
  spread: number
  slide: Glide
  off: Glide
  shown: Glide
  glow: Glide
}

const LAYER_TIME = 600
const FADE = 200
const LONGEST = 2.2 // sizes of the model: a longer row of parts is drawn together
const SLOW = 36 // milliseconds between two frames: longer ones and the picture gets coarser while it moves
const REST = 160 // milliseconds without a motion, then the picture is sharp again
const TRAVEL = 0.26 / 1.2 // of the size of the model: the way a part goes when its layer comes off

const middleOf = (boxes: THREE.Box3[]): THREE.Vector3 => boxes.reduce((all, box) => all.union(box), new THREE.Box3()).getCenter(new THREE.Vector3())

export class Stage {
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(32, 1, 0.01, 30)
  private readonly controls: OrbitControls
  private readonly actors = new Map<string, Actor>()
  private readonly resize: ResizeObserver
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly box = new THREE.Box3()
  private batches: Batches | null = null
  private frame = 0
  /** Something about the parts has changed, not only the camera. */
  private stirred = true
  /** Pixels of the canvas for one of the page: at rest, and while something moves. */
  private readonly sharp = Math.min(devicePixelRatio, 2)
  private coarse = this.sharp
  private rest = 0
  /** The last frames of a motion: how many, how long they took, when the last one was and whether the next one follows at once. */
  private pace = { frames: 0, time: 0, last: 0, on: false }
  private flight: { start: number; time: number; p0: THREE.Vector3; p1: THREE.Vector3; t0: THREE.Vector3; t1: THREE.Vector3 } | null = null
  /** How far the camera has followed the explosion: 0 assembled, 1 fully apart. */
  private follow = new Glide(0)
  private followed = 0
  private travel = 0
  /** The parts the present spread was worked out for. */
  private spreadFor = ''
  /** Several entries together: many more parts share the room, so they stand closer. */
  private crowd = false
  /** What is shown, assembled and fully apart: the camera keeps the same share of the screen for both. */
  private whole: THREE.Box3[] = []
  private apart: THREE.Box3[] = []
  private look: Look | null = null
  /** The entries of a vehicle that something has opened, and when the last motion that closes one is over. */
  private open = new Set<Source>()
  private closing = 0
  private gone = false
  /** Free space of the canvas in pixels: panels lie over the rest. */
  private inset = { left: 0, right: 0, top: 0, bottom: 0 }

  private readonly host: HTMLElement
  private readonly onPick: (hit: { kind: string; node: string } | null) => void

  constructor(host: HTMLElement, onPick: (hit: { kind: string; node: string } | null) => void) {
    this.host = host
    this.onPick = onPick
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(this.sharp)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    host.append(this.renderer.domElement)
    this.renderer.domElement.setAttribute('data-testid', 'canvas')

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture
    pmrem.dispose()
    const key = new THREE.DirectionalLight(0xffffff, 1.6)
    key.position.set(1.2, 2, 1.4)
    const rim = new THREE.DirectionalLight(0xdfe8ff, 0.7)
    rim.position.set(-1.5, 0.6, -1.2)
    this.scene.add(key, rim)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = !this.calm.matches
    this.controls.dampingFactor = 0.12
    this.controls.addEventListener('change', this.wake)
    this.controls.addEventListener('start', () => (this.flight = null))

    this.resize = new ResizeObserver(() => this.fitCanvas())
    this.resize.observe(host)
    this.listenForTaps()
    this.fitCanvas()
  }

  async load(sources: Source[]): Promise<string[]> {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const files = await Promise.all(sources.map((s) => loader.loadAsync(s.url)))
    if (this.gone) return []
    this.crowd = sources.length > 1
    for (const [i, { scene }] of files.entries()) this.take(scene, sources[i]!, sources.length > 1)
    // Glass is seen through one pane after the other, so each stays on its own.
    this.batches = new Batches(this.scene, [...this.actors.values()].filter((a) => a.dense === 1))
    const size = this.box.getSize(new THREE.Vector3()).length()
    this.travel = size * TRAVEL
    this.camera.near = size / 120
    this.controls.minDistance = Math.min(size * 0.12, 0.25)
    this.measureExplosion()
    this.show('iso', true)
    if (this.look) this.apply(this.look)
    return [...new Set([...this.actors.values()].map((a) => a.kind))]
  }

  private take(model: THREE.Object3D, source: Source, vehicle: boolean): void {
    const { prefix, at = [0, 0, 0], pitch = 0 } = source
    const holder = new THREE.Group().add(model)
    holder.position.set(...at).multiplyScalar(0.001)
    holder.rotation.x = -THREE.MathUtils.degToRad(pitch)
    this.scene.add(holder)
    holder.updateMatrixWorld(true)
    const found: THREE.Mesh[] = []
    holder.traverse((o) => {
      if (o instanceof THREE.Mesh) found.push(o)
    })
    for (const mesh of found) {
      const extras = mesh.userData as { kind?: string; direction?: [number, number, number]; on?: string; step?: number; room?: boolean; inside?: boolean }
      const where = extras.kind ? source.place(extras.kind, extras.step) : null
      if (!extras.kind || !where) continue
      // Baked into the scene without the parent, so that a position is in metres of the model.
      this.scene.attach(mesh)
      mesh.name = prefix + mesh.name
      const box = new THREE.Box3().setFromObject(mesh, true)
      this.box.union(box)
      mesh.matrixAutoUpdate = false
      mesh.updateMatrixWorld(true)
      const { name: made } = mesh.material as THREE.Material
      const [color, metalness, roughness, dense = 1] = PALETTE[made] ?? PALETTE['steel']!
      const material = new THREE.MeshStandardMaterial({ color, metalness, roughness, transparent: false, envMapIntensity: 0.95 })
      mesh.material = material
      const along = new THREE.Vector3(...(extras.direction ?? [0, 1, 0])).applyQuaternion(holder.quaternion)
      this.actors.set(mesh.name, {
        name: mesh.name, kind: prefix + extras.kind, on: extras.on && prefix + extras.on, room: extras.room, direction: along.toArray(), min: box.min.toArray(), max: box.max.toArray(), ...where,
        mesh, look: made, opacity: 1, plain: true, material, color: material.color.clone(), metalness, dense, home: mesh.position.clone(), along, spread: 0, source, inside: vehicle && extras.inside === true,
        slide: new Glide(0), off: new Glide(0), shown: new Glide(this.calm.matches ? 1 : 0), glow: new Glide(0),
      })
    }
    this.scene.remove(holder)
  }

  setInset(inset: Partial<Stage['inset']>): void {
    this.inset = { ...this.inset, ...inset }
    this.fitCanvas()
  }

  apply(look: Look): void {
    const before = this.look
    this.look = look
    const now = performance.now()
    const time = (ms: number): number => (this.calm.matches ? 0 : ms)
    for (const a of this.actors.values()) {
      const off = a.layer < look.layersOff
      const wasOff = a.off.target === 1
      const shown = look.isolated ? a.kind === look.isolated : !off && !look.hidden.has(a.kind)
      const chosen = look.selected?.kind === a.kind
      a.slide.go(look.explode, now, time(before && before.explode !== look.explode ? 90 : 300))
      const wait = off === wasOff ? 0 : time(LAYER_TIME * 0.45) * (off ? a.turn : 1 - a.turn)
      a.off.go(off ? 1 : 0, now, time(LAYER_TIME * 0.55), wait)
      const opacity = !shown ? 0 : look.ghost && look.selected && !chosen && !look.isolated ? 0.1 : 1
      a.shown.go(opacity, now, time(off === wasOff ? FADE : LAYER_TIME * 0.45), wait)
      const glow = !chosen ? 0 : look.selected?.node && look.selected.node !== a.name ? 0.35 : 1
      a.glow.go(glow, now, time(150))
    }
    // Whatever lets one look into an entry opens it; it closes when the last part is back in its place.
    const open = new Set<Source>()
    for (const a of this.actors.values()) if (look.explode || look.ghost || look.isolated || a.off.target || a.shown.target < 0.5) open.add(a.source)
    if ([...this.open].some((s) => !open.has(s))) this.closing = now + time(LAYER_TIME * 1.1)
    this.open = open
    if (!this.followed && !this.follow.target && [...this.actors.values()].every((a) => a.slide.at(now) === 0)) this.measureExplosion()
    // Exploding makes the model bigger and moves its middle: the camera follows, whatever the user's own zoom is.
    this.follow.go(look.explode, now, time(200))
    this.stirred = true
    this.wake()
  }

  /** Camera to one of the fixed views, the whole visible model in the frame. */
  show(view: View, jump = false): void {
    const boxes = this.visibleBoxes()
    this.fly(boxes, new THREE.Vector3(...VIEWS[view]).normalize(), jump, 1.02)
  }

  focus(kind: string, node?: string): void {
    const boxes = [...this.actors.values()].filter((a) => (node ? a.name === node : a.kind === kind)).map((a) => this.boxOf(a))
    if (!boxes.length) return
    const direction = this.camera.position.clone().sub(this.controls.target).normalize()
    this.fly(boxes, direction, false, node ? 3.2 : 1.7)
  }

  /** Middle of a part on the screen, for tests. */
  where(name: string): { x: number; y: number } | null {
    const a = this.actors.get(name)
    if (!a) return null
    const p = this.boxOf(a).getCenter(new THREE.Vector3()).project(this.camera)
    const r = this.renderer.domElement.getBoundingClientRect()
    return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height }
  }

  dispose(): void {
    this.gone = true
    cancelAnimationFrame(this.frame)
    clearTimeout(this.rest)
    this.batches?.dispose()
    this.resize.disconnect()
    this.controls.dispose()
    for (const a of this.actors.values()) {
      a.mesh.geometry.dispose()
      a.material.dispose()
    }
    this.scene.environment?.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }

  private measureExplosion(): void {
    const shown = [...this.actors.values()].filter((a) => a.shown.target > 0.5 || !this.look)
    // In a vehicle the inner parts of an entry stay together until something of it is taken off: else a row of pistons is longer than the car.
    const begun = new Set([...this.actors.values()].filter((a) => a.off.target).map((a) => a.source))
    const apart = shown.filter((a) => !a.inside || begun.has(a.source) || this.look?.isolated)
    // The fewer parts are left, the more room each of them gets.
    const names = apart.map((a) => a.name).join()
    if (names !== this.spreadFor) {
      this.spreadFor = names
      const size = this.box.getSize(new THREE.Vector3()).length()
      for (const a of shown) a.spread = 0
      for (const [name, distance] of explode(apart, size * (this.crowd ? 0.012 : 0.035), size * (this.crowd ? 1.1 : LONGEST))) this.actors.get(name)!.spread = distance
    }
    this.whole = shown.length ? shown.map((a) => this.boxOf(a, 0)) : [this.box]
    this.apart = shown.length ? shown.map((a) => this.boxOf(a, 1)) : [this.box]
    this.setReach()
  }

  /** The camera may go far enough back for everything that can be shown, on a narrow screen too, and never less than for the whole model: a part
   * alone may be smaller than the nearest distance of the camera, and the others stand round a chosen one as ghosts. */
  private setReach(): void {
    if (!this.apart.length) return
    const all = [...this.apart, this.box]
    let far = 0
    for (const view of Object.values(VIEWS)) far = Math.max(far, this.distanceFor(all, new THREE.Vector3(...view).normalize()))
    this.controls.maxDistance = far * 2
    this.camera.far = far * 4
    this.camera.updateProjectionMatrix()
  }

  private boxOf(a: Actor, slide = a.slide.target, off = a.off.target): THREE.Box3 {
    return new THREE.Box3(new THREE.Vector3(...a.min), new THREE.Vector3(...a.max)).translate(this.offset(a, slide, off))
  }

  private offset(a: Actor, slide: number, off: number): THREE.Vector3 {
    const carrier = a.on ? this.actors.get(a.on) : undefined
    const v = a.along.clone().multiplyScalar(a.spread * slide)
    // With its layer a part leaves its own way, but what would go back through the car leaves with its carrier.
    v.addScaledVector(carrier && backwards(a, carrier) ? carrier.along : a.along, this.travel * off)
    return carrier ? v.addScaledVector(carrier.along, carrier.spread * slide) : v
  }

  private visibleBoxes(): THREE.Box3[] {
    const boxes = [...this.actors.values()].filter((a) => a.shown.target > 0.5 || !this.look).map((a) => this.boxOf(a))
    return boxes.length ? boxes : [this.box]
  }

  /** How far from their middle the camera has to stand so that the corners of all boxes fit into the free part of the canvas. */
  private distanceFor(boxes: THREE.Box3[], direction: THREE.Vector3): number {
    const middle = middleOf(boxes)
    const c = new THREE.Vector3()
    const x = new THREE.Vector3(0, 1, 0).cross(direction).normalize()
    const y = direction.clone().cross(x)
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))
    const { width, height } = this.host.getBoundingClientRect()
    const free = { x: Math.max(0.3, (width - this.inset.left - this.inset.right) / width), y: Math.max(0.3, (height - this.inset.top - this.inset.bottom) / height) }
    let distance = 0
    for (const { min, max } of boxes)
      for (let i = 0; i < 8; i++) {
        c.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).sub(middle)
        const depth = c.dot(direction)
        distance = Math.max(distance, depth + Math.abs(c.dot(y)) / (tan * free.y), depth + Math.abs(c.dot(x)) / (tan * this.camera.aspect * free.x))
      }
    return distance
  }

  private fly(boxes: THREE.Box3[], direction: THREE.Vector3, jump: boolean, margin: number): void {
    const target = middleOf(boxes)
    const distance = THREE.MathUtils.clamp(this.distanceFor(boxes, direction) * margin, Math.min(this.box.getSize(new THREE.Vector3()).length() * 0.156, 0.5), this.controls.maxDistance)
    const position = target.clone().addScaledVector(direction, distance)
    this.followed = this.follow.target
    this.follow = new Glide(this.followed)
    if (jump || this.calm.matches) {
      this.camera.position.copy(position)
      this.controls.target.copy(target)
      this.flight = null
    } else {
      this.flight = { start: performance.now(), time: 500, p0: this.camera.position.clone(), p1: position, t0: this.controls.target.clone(), t1: target }
    }
    this.wake()
  }

  private fitCanvas(): void {
    const { width, height } = this.host.getBoundingClientRect()
    if (!width || !height) return
    this.renderer.setSize(width, height)
    this.camera.aspect = width / height
    const { left, right, top, bottom } = this.inset
    this.camera.setViewOffset(width, height, (right - left) / 2, (bottom - top) / 2, width, height)
    this.camera.updateProjectionMatrix()
    this.setReach()
    this.wake()
  }

  private readonly wake = (): void => {
    if (!this.frame && !this.gone) this.frame = requestAnimationFrame(this.draw)
  }

  /** Puts every part where it is now and gives it its look. True while one of them is still on its way. */
  private arrange(now: number): boolean {
    let moving = now < this.closing
    const closed = (a: Actor): boolean => a.inside && now >= this.closing && !this.open.has(a.source)
    for (const a of this.actors.values()) {
      moving ||= a.slide.moving(now) || a.off.moving(now) || a.shown.moving(now) || a.glow.moving(now)
      a.mesh.position.copy(a.home).add(this.offset(a, a.slide.at(now), a.off.at(now)))
      a.mesh.updateMatrix()
      a.mesh.matrixWorld.copy(a.mesh.matrix)
      const shown = a.shown.at(now)
      // A chosen pane is painted like any other part, so it has to be seen too.
      const glow = a.glow.at(now)
      a.opacity = shown * (a.dense + (1 - a.dense) * glow * 0.7)
      a.plain = glow === 0
      const solid = a.opacity > 0.99
      a.mesh.visible = shown > 0.01 && !closed(a)
      a.material.opacity = a.opacity
      if (a.material.transparent === solid) {
        a.material.transparent = !solid
        a.material.depthWrite = solid
        a.material.needsUpdate = true
      }
      // Bright metal turns a glow into pale pink, so the part is painted instead.
      a.material.color.lerpColors(a.color, ACCENT, glow * 0.95)
      a.material.metalness = a.metalness * (1 - glow * 0.75)
      a.material.emissive.copy(ACCENT)
      a.material.emissiveIntensity = glow * 0.12
    }
    this.batches?.update()
    return moving
  }

  /** On a slow device the picture gets coarser while something moves, and sharp again as soon as it stands. */
  private keepPace(now: number): void {
    const { pace } = this
    if (pace.on) {
      pace.frames++
      pace.time += Math.min(now - pace.last, SLOW * 4) // one hitch, as for a new shader, is not a slow device
    }
    pace.last = now
    if (pace.frames >= 12) {
      if (pace.time / pace.frames > SLOW) this.coarse = Math.max(Math.min(1, this.sharp), this.coarse * 0.8)
      pace.frames = pace.time = 0
    }
    if (this.coarse === this.sharp) return
    this.sharpen(this.coarse)
    clearTimeout(this.rest)
    this.rest = window.setTimeout(() => {
      if (this.gone) return
      this.sharpen(this.sharp)
      this.renderer.render(this.scene, this.camera)
    }, REST)
  }

  private sharpen(ratio: number): void {
    if (this.renderer.getPixelRatio() !== ratio) this.renderer.setPixelRatio(ratio)
  }

  private readonly draw = (): void => {
    this.frame = 0
    const now = performance.now()
    let moving = false
    if (this.stirred) moving = this.stirred = this.arrange(now)
    if (this.flight) {
      const f = this.flight
      const t = Math.min(1, (now - f.start) / f.time)
      const k = t * t * (3 - 2 * t)
      this.camera.position.lerpVectors(f.p0, f.p1, k)
      this.controls.target.lerpVectors(f.t0, f.t1, k)
      if (t >= 1) this.flight = null
      moving = true
    }
    const follow = this.follow.at(now)
    if (follow !== this.followed) {
      const arm = this.camera.position.clone().sub(this.controls.target)
      const direction = arm.clone().normalize()
      const [near, far] = [this.distanceFor(this.whole, direction), this.distanceFor(this.apart, direction)]
      arm.multiplyScalar(THREE.MathUtils.lerp(near, far, follow) / THREE.MathUtils.lerp(near, far, this.followed))
      const drift = middleOf(this.apart).sub(middleOf(this.whole))
      this.controls.target.addScaledVector(drift, follow - this.followed)
      this.camera.position.copy(this.controls.target).add(arm)
      this.followed = follow
    }
    moving ||= this.follow.moving(now)
    if (this.controls.update()) moving = true
    this.keepPace(now)
    this.renderer.render(this.scene, this.camera)
    this.pace.on = moving
    if (moving) this.wake()
  }

  private listenForTaps(): void {
    const canvas = this.renderer.domElement
    let down: { x: number; y: number; at: number } | null = null
    let fingers = 0
    canvas.addEventListener('pointerdown', (e) => {
      fingers++
      down = fingers === 1 ? { x: e.clientX, y: e.clientY, at: performance.now() } : null
    })
    const up = (e: PointerEvent): void => {
      fingers = Math.max(0, fingers - 1)
      if (e.type === 'pointerup' && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7 && performance.now() - down.at < 500) this.pick(e)
      down = null
    }
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
  }

  private pick(e: PointerEvent): void {
    const r = this.renderer.domElement.getBoundingClientRect()
    const ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera)
    ray.layers.enable(BATCHED)
    const targets = [...this.actors.values()].filter((a) => a.shown.target > 0.5 && a.mesh.visible).map((a) => a.mesh)
    const hit = ray.intersectObjects(targets, false)[0]
    const actor = hit && this.actors.get(hit.object.name)
    this.onPick(actor ? { kind: actor.kind, node: actor.name } : null)
  }
}
