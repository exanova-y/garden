// What the visitor stands on and walks into: the forest floor, and once it has loaded the
// tree house, whose own triangles are its floors and walls. Kept in the house's frame, in
// cells a metre wide, so a step asks a few dozen triangles and not all of them.
import { Ray, Triangle, Vector3 } from 'three'
import { heightAt } from '../grove/relief.js'
import { WATER } from '../grove/shore.js'
import { LADDER, LIFT, inside, placed } from './homestead.js'
import { clear } from './stand.js'

const STEP = 0.55 // metres: the highest stair the feet take
const DROP = 0.9 // metres: from a deck, the feet refuse a deeper fall than this
const FOOT = 0.22 // metres round the feet that hold them up, so gaps between planks do not
const SHOULDER = 0.3 // metres kept from a wall
// Radians to either side that a blocked step may turn, to glide along a wall or round a trunk.
const GLIDE = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]
const STRIDE = 0.12 // metres: longer steps, on slow machines, are taken in parts, or they miss stairs
const COMPASS = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4)
const BODY = [0.5, 0.8, 1.1, 1.5] // metres above the feet at which walls are felt
const HEAD = 6 // metres in the house's frame: nothing above is ever reached
const GRAB = 0.9 // metres from the ladder at which it is taken hold of
const AIM = 0.8 // cosine: how straight one must walk at it, so that passing by does not count
// Only level planks are floor. On sloping braces one walked down off the house, and furniture
// was a stair to where there is no way back.
const PLANKS = 'Painted_wood-NOT'
const LEVEL = 0.85 // of a floor's normal, upward
const DOWN = new Vector3(0, -1, 0)
const key = (x, z) => `${Math.floor(x)},${Math.floor(z)}`

export class Footing {
  cells = new Map()
  rocks = []
  base = 0 // the height of the house's origin

  /** Takes in the house's triangles, `{ corners, material }` in its own frame, whose origin is at height `base`. */
  build(triangles, base) {
    this.base = base
    for (const { corners, material } of triangles) {
      if (Math.min(...corners.map((p) => p.y)) > HEAD) continue
      const [xs, zs] = [corners.map((p) => p.x), corners.map((p) => p.z)]
      const triangle = new Triangle(...corners)
      const floor = material === PLANKS && Math.abs(triangle.getNormal(new Vector3()).y) > LEVEL
      for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++)
        for (let z = Math.floor(Math.min(...zs)); z <= Math.max(...zs); z++) {
          if (!this.cells.has(key(x, z))) this.cells.set(key(x, z), [])
          this.cells.get(key(x, z)).push({ triangle, floor })
        }
    }
  }

  /** Metres along a ray in the house's frame to the first triangle (or first floor) within `reach`, or Infinity. */
  cast(from, toward, reach, floors = false) {
    const [ray, hit, end] = [new Ray(from, toward), new Vector3(), from.clone().addScaledVector(toward, reach)]
    let nearest = Infinity
    for (const cell of new Set([key(from.x, from.z), key(end.x, end.z), key(from.x, end.z), key(end.x, from.z)]))
      for (const { triangle, floor } of this.cells.get(cell) ?? [])
        if ((floor || !floors) && ray.intersectTriangle(triangle.a, triangle.b, triangle.c, false, hit)) nearest = Math.min(nearest, hit.distanceTo(from))
    return nearest <= reach ? nearest : Infinity
  }

  /** Height of the highest thing under (x, z) that feet at height `feet` can stand on. */
  floorAt(x, z, feet) {
    let floor = heightAt(x, z)
    const { x: u, z: v } = inside({ x, z })
    const top = feet - this.base + STEP
    for (const [du, dv] of [[0, 0], [FOOT, 0], [-FOOT, 0], [0, FOOT], [0, -FOOT]]) {
      const down = this.cast(new Vector3(u + du, top, v + dv), DOWN, top + LIFT + 2, true)
      if (down < Infinity) floor = Math.max(floor, this.base + top - down)
    }
    return floor
  }

  /** Whether feet here are up in the house and not on the ground. */
  aloft({ x, y, z }) {
    return y - heightAt(x, z) > 2
  }

  /** First ground the tap sees, including an uphill slope above the horizon. */
  ground(ray, reach) {
    const point = new Vector3()
    const below = (distance) => {
      ray.at(distance, point)
      return point.y <= heightAt(point.x, point.z)
    }
    for (let end = 0.25; end <= reach; end += 0.25) {
      if (!below(end)) continue
      let start = end - 0.25
      for (let i = 0; i < 8; i++) {
        const mid = (start + end) / 2
        if (below(mid)) end = mid
        else start = mid
      }
      return ray.at(end, point)
    }
    return null
  }

  /** Slide along the same boulders the rock layer drew, even at a sprint. */
  around(body, dx, dz) {
    const [stride, heading] = [Math.hypot(dx, dz), Math.atan2(dz, dx)]
    for (const turn of GLIDE) {
      const d = stride * Math.cos(turn)
      const [x, z] = clear(body.x + d * Math.cos(heading + turn), body.z + d * Math.sin(heading + turn))
      // A visitor already inside a footprint when the scans arrive can walk out.
      const ground = heightAt(x, z)
      if (ground < WATER - 0.08 && ground <= heightAt(body.x, body.z)) continue
      if (this.rocks.some((rock) => {
        const away = Math.hypot(x - rock.x, z - rock.z)
        return away < rock.radius + SHOULDER && away <= Math.hypot(body.x - rock.x, body.z - rock.z)
      })) continue
      body.x = x
      body.z = z
      return true
    }
    return false
  }

  /** Moves `body` (its feet: x, y, z) by a step, round trunks and along walls. True if it moved. */
  walk(body, dx, dz) {
    if (!this.aloft(body)) {
      const parts = Math.max(1, Math.ceil(Math.hypot(dx, dz) / STRIDE))
      for (let i = 0; i < parts; i++)
        if (!this.around(body, dx / parts, dz / parts)) return i > 0
      return true
    }
    const parts = Math.ceil(Math.hypot(dx, dz) / STRIDE)
    let moved = false
    for (let i = 0; i < parts && this.glide(body, dx / parts, dz / parts); i++) {
      moved = true
      body.y = Math.max(body.y, this.floorAt(body.x, body.z, body.y))
    }
    return moved
  }

  /** One short step up in the house, turned aside where something is in the way. */
  glide(body, dx, dz) {
    const [stride, heading] = [Math.hypot(dx, dz), Math.atan2(dz, dx)]
    // Someone wedged among the furniture may step through it, so there is always a way out.
    const wedged = !this.open(body, dx, dz) &&
      !COMPASS.some((way) => this.open(body, stride * Math.cos(way), stride * Math.sin(way)))
    for (const turn of GLIDE) {
      const along = stride * Math.cos(turn)
      const [x, z] = [along * Math.cos(heading + turn), along * Math.sin(heading + turn)]
      if (!this.open(body, x, z, wedged)) continue
      body.x += x
      body.z += z
      return true
    }
    return false
  }

  /** Whether a step has floor under it and, unless `through`, no wall before it. */
  open({ x, y, z }, dx, dz, through = false) {
    if (this.floorAt(x + dx, z + dz, y) < this.floorAt(x, z, y) - DROP) return false
    if (through) return true
    const [from, to] = [inside({ x, z }), inside({ x: x + dx, z: z + dz })]
    const toward = new Vector3(to.x - from.x, 0, to.z - from.z)
    const reach = toward.length() + SHOULDER
    toward.normalize()
    return BODY.every((up) => this.cast(new Vector3(from.x, y - this.base + up, from.z), toward, reach) === Infinity)
  }

  /** 1 or -1, up or down, when a step from here takes hold of the ladder; else 0. */
  grab(body, dx, dz) {
    if (!this.cells.size) return 0
    const foot = placed(LADDER)
    const [x, z] = [foot.x - body.x, foot.z - body.z]
    const away = Math.hypot(x, z)
    if (away > GRAB || x * dx + z * dz < AIM * away * Math.hypot(dx, dz)) return 0
    return this.aloft(body) ? -1 : 1
  }

  /** Climbs by `rise` metres. False once the feet have stepped off at either end. */
  climb(body, rise) {
    const foot = placed(LADDER.climber)
    Object.assign(body, { x: foot.x, z: foot.z, y: body.y + rise })
    const [low, high] = [heightAt(foot.x, foot.z), this.base + LADDER.top]
    if (body.y > low && body.y < high) return true
    const off = placed(rise > 0 ? LADDER.off : LADDER.foot)
    Object.assign(body, off)
    body.y = this.floorAt(off.x, off.z, rise > 0 ? high : low)
    return false
  }
}

/** A loaded model's triangles, `{ corners, material }`, in the frame of its root. */
export function* trianglesOf(root) {
  root.updateWorldMatrix(true, true)
  const back = root.matrixWorld.clone().invert()
  const meshes = []
  root.traverse((mesh) => mesh.isMesh && meshes.push(mesh))
  for (const { geometry, matrixWorld, material } of meshes) {
    const [at, index] = [geometry.getAttribute('position'), geometry.getIndex()]
    const frame = back.clone().multiply(matrixWorld)
    const corner = (i) => new Vector3().fromBufferAttribute(at, index.getX(i)).applyMatrix4(frame)
    for (let i = 0; i < index.count; i += 3)
      yield { corners: [corner(i), corner(i + 1), corner(i + 2)], material: material.name }
  }
}
