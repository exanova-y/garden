// Where a tree's trunk is: its foot on the ground, and its centre and radius at any
// height up the first few metres, and points out along its boughs, measured from the
// model. For things fixed to the
// bark (grove/ pins the home page's sheets there and hangs cut-outs from the boughs) and for anything else that must
// agree with the drawn tree, whichever model a species uses.
import { heightAt } from '../grove/relief.js'

const SUNK = 0.08 // metres a trunk is set into the ground, so its foot never shows on a slope
const STEP = 0.01 // of the tree's height: the spacing of measured slices
const TOP = 0.35 // of the tree's height: as far up as the trunk is measured
const SECTORS = 24 // directions round the trunk in which its bark is measured, since no trunk is round
const CLEAR = 0.8 // metres a bough point lies out from the trunk's centre line, at least
const APART = 0.5 // metres between bough points, at least
const MOST = 40 // bough points returned for one tree

/** The shape a tree draws from its species' shapes (models.js loadTrees). */
export function shapeOf(shapes, tree) {
  return shapes[Math.floor(tree.lot * shapes.length)]
}

/** Height of the ground a tree's model stands on: its y in the scene. */
export function footAt(tree) {
  return heightAt(tree.x, tree.z) - SUNK
}

/** The value a `share` of the way up the sorted list. */
const rank = (values, share) => values.sort((a, b) => a - b)[Math.floor((values.length - 1) * share)]

/**
 * Where a shape's bark crosses each level: per slice, the points `[x, z]` at which
 * triangle edges pass through its height. Cutting the surface gives its outline at
 * exactly that height all the way round; the vertices near a level do not, since on
 * a leaning trunk a level catches parts of several rings, bunched to one side.
 */
function outlines(shape) {
  const slices = Array.from({ length: Math.round(TOP / STEP) + 1 }, () => [])
  for (const { geometry, material } of shape.levels[0]) {
    if (material.userData.leaf) continue
    const at = geometry.getAttribute('position')
    const index = geometry.getIndex()
    const corners = index ? index.count : at.count
    for (let i = 0; i < corners; i += 3)
      for (let side = 0; side < 3; side++) {
        const [p, q] = [i + side, i + ((side + 1) % 3)].map((n) => (index ? index.getX(n) : n))
        const [low, high] = at.getY(p) < at.getY(q) ? [p, q] : [q, p]
        const rise = at.getY(high) - at.getY(low)
        const last = Math.min(slices.length - 1, Math.floor(at.getY(high) / STEP))
        for (let n = Math.max(0, Math.ceil(at.getY(low) / STEP)); n <= last && rise > 0; n++) {
          const t = (n * STEP - at.getY(low)) / rise
          slices[n].push([
            at.getX(low) + (at.getX(high) - at.getX(low)) * t,
            at.getZ(low) + (at.getZ(high) - at.getZ(low)) * t,
          ])
        }
      }
  }
  return slices
}

/**
 * A shape's trunk as slices `[x, z, radius, ...reach]` (`reach`: how far out the bark
 * is in each of SECTORS directions) every STEP up to TOP, in the shape's
 * own units (1 tall). The centre is the middle of the outline's extent, indifferent
 * to how its points are spread; the radius is the outer one, all but the furthest
 * twentieth, since a leaning or flared trunk cuts as a wide ellipse and a sheet set
 * at its middling radius would be swallowed by the bark. Above the first fork the
 * outline takes in the boughs, and both grow.
 */
function measure(shape) {
  let last = [0, 0, ...Array(SECTORS + 1).fill(shape.trunk)]
  return outlines(shape).map((points) => {
    if (points.length < 3) return last // the bark does not cross here: as the slice below
    const middle = (values) => (rank(values, 0.05) + rank(values, 0.95)) / 2
    const x = middle(points.map((point) => point[0]))
    const z = middle(points.map((point) => point[1]))
    const radius = rank(points.map((point) => Math.hypot(point[0] - x, point[1] - z)), 0.95)
    const reach = Array(SECTORS).fill(0)
    for (const [px, pz] of points) {
      const sector = Math.floor((Math.atan2(px - x, pz - z) / (2 * Math.PI) + 1) * SECTORS) % SECTORS
      reach[sector] = Math.max(reach[sector], Math.min(radius, Math.hypot(px - x, pz - z)))
    }
    return (last = [x, z, radius, ...reach.map((far) => far || radius)])
  })
}

/**
 * The trunk of `tree` (stand.js treeAt) at `y` metres above its foot: `{ x, y, z,
 * radius, reach }` in the scene, metres; `reach(angle)` is how far out the bark is that
 * way, 0 toward +z and a quarter turn toward +x. `shapes` are its species' (models.js loadTrees).
 */
export function trunkAt(shapes, tree, y) {
  const shape = shapeOf(shapes, tree)
  const stem = (shape.stem ??= measure(shape))
  // Between two slices, so that a sheet's upper and lower edges find the trunk's true lean.
  const at = Math.min(stem.length - 1, Math.max(0, y / tree.height / STEP))
  const above = stem[Math.ceil(at)]
  const [sx, sz, radius, ...reach] = stem[Math.floor(at)].map((low, i) => low + (above[i] - low) * (at % 1))
  // As the census turns the model: a rotation of `turn` about the vertical.
  const [sin, cos] = [Math.sin(tree.turn), Math.cos(tree.turn)]
  return {
    x: tree.x + (sx * cos + sz * sin) * tree.height,
    y: footAt(tree) + y,
    z: tree.z + (-sx * sin + sz * cos) * tree.height,
    radius: radius * tree.height,
    reach(angle) {
      const turns = (angle - tree.turn) / (2 * Math.PI)
      return reach[Math.floor((turns - Math.floor(turns)) * SECTORS) % SECTORS] * tree.height
    },
  }
}

/** Bark vertices of a shape as `[x, y, z, out]`, lowest first; `out` is the distance from the trunk's centre line. */
function bark(shape) {
  const stem = (shape.stem ??= measure(shape))
  const points = []
  for (const { geometry, material } of shape.levels[0]) {
    if (material.userData.leaf) continue
    const at = geometry.getAttribute('position')
    for (let i = 0; i < at.count; i++) {
      const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)]
      const [cx, cz] = stem[Math.min(stem.length - 1, Math.max(0, Math.round(y / STEP)))]
      points.push([x, y, z, Math.hypot(x - cx, z - cz)])
    }
  }
  return points.sort((a, b) => a[1] - b[1])
}

/**
 * Points on the boughs of `tree`, lowest first: `{ x, y, z }` in the scene, each at
 * least CLEAR out from the trunk and APART from the others, so things hung from
 * them swing free. Empty for a tree whose bark never leaves its trunk.
 */
export function boughsOf(shapes, tree) {
  const shape = shapeOf(shapes, tree)
  const [sin, cos] = [Math.sin(tree.turn), Math.cos(tree.turn)]
  const [h, foot] = [tree.height, footAt(tree)]
  const out = []
  for (const [x, y, z, away] of (shape.bark ??= bark(shape))) {
    if (away * h < CLEAR) continue
    const point = { x: tree.x + (x * cos + z * sin) * h, y: foot + y * h, z: tree.z + (-x * sin + z * cos) * h }
    if (out.some((other) => Math.hypot(other.x - point.x, other.y - point.y, other.z - point.z) < APART)) continue
    if (out.push(point) === MOST) break
  }
  return out
}
