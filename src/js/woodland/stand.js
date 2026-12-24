// Where trees stand. The forest is a function of position, not a stored map: any cell
// of the ground can be asked for its tree, so the forest has no edge and walking back
// finds the same trees. No three.js: tests/woodland.test.mjs runs this in Node.
import { HOME_CELLS, HOME_TREES } from './home.js'
import { aside, cleared } from './homestead.js'
import { BOUNDS, HIDDEN, SPECIES } from './species.js'

/** Metres on a side; a cell holds at most one tree. */
export const CELL = 8
/** Metres around the origin kept bare, where the visitor lands. */
export const LANDING = 6
/** Of the trees the stands would grow, the share of each kind that is left out. */
const FELLED = { maple: 0.675, pine: 1 / 3, spruce: 1 / 3, cedar: 1 / 3 }
const TRUNK = 0.45 // metres: how close a walker comes to a tree's centre

/** A repeatable number in [0, 1) for a cell and a purpose. */
export function draw(ix, iz, salt) {
  let h = Math.imul(ix, 0x27d4eb2d) ^ Math.imul(iz, 0x165667b1) ^ Math.imul(salt, 0x9e3779b1)
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** Smooth noise in [0, 1) that varies over `span` metres. */
export function drift(x, z, span, salt) {
  const [u, v] = [x / span, z / span]
  const [ix, iz] = [Math.floor(u), Math.floor(v)]
  const ease = (t) => t * t * (3 - 2 * t)
  const [fx, fz] = [ease(u - ix), ease(v - iz)]
  const at = (dx, dz) => draw(ix + dx, iz + dz, salt)
  const near = at(0, 0) + (at(1, 0) - at(0, 0)) * fx
  const far = at(0, 1) + (at(1, 1) - at(0, 1)) * fx
  return near + (far - near) * fz
}

/** How closed the canopy is at a point, 0 (glade) to 1; grass grows where it is low. */
export function canopy(x, z) {
  const closed = drift(x, z, 55, 11) * 0.7 + drift(x, z, 19, 12) * 0.3
  return Math.min(1, Math.max(0, (closed - 0.3) / 0.25))
}

// Trees already worked out, by cell. The census asks again for every cell in sight
// each time the eye moves a few metres, and nearly all of them are the same cells.
const known = new Map()
const SPAN = 2 ** 21 // cells each way that a cell's key tells apart: far past any walk
const KEPT = 60000 // cells remembered: a few times those in sight at once

/** The tree rooted in a cell, or null where the cell is bare. The same object each time. */
export function treeAt(ix, iz) {
  if (Math.abs(ix) >= SPAN || Math.abs(iz) >= SPAN) return grow(ix, iz)
  const key = (ix + SPAN) * 2 * SPAN + iz + SPAN
  let tree = known.get(key)
  if (tree === undefined) {
    if (known.size >= KEPT) known.clear()
    known.set(key, (tree = grow(ix, iz)))
  }
  return tree
}

function grow(ix, iz) {
  // Around the landing the trees are fixed (home.js), not computed.
  if (Math.max(Math.abs(ix + 0.5), Math.abs(iz + 0.5)) < HOME_CELLS) return HOME_TREES[`${ix},${iz}`] ?? null
  const x = (ix + 0.15 + 0.7 * draw(ix, iz, 1)) * CELL
  const z = (iz + 0.15 + 0.7 * draw(ix, iz, 2)) * CELL
  if (Math.hypot(x, z) < LANDING || cleared(x, z)) return null
  if (draw(ix, iz, 3) > 0.25 + 0.65 * canopy(x, z)) return null
  // Kinds gather in stands tens of metres across, as they do where one seeds its neighbours.
  const lean = drift(x, z, 70, 21) + (draw(ix, iz, 4) - 0.5) * 0.35
  const kind = Object.keys(BOUNDS).find((name) => lean < BOUNDS[name]) ?? 'maple'
  // Thinned, or the maples close their crowns over the forest and the evergreens stand
  // in dark blocks. Aspens are all kept, for their gold.
  if (HIDDEN.includes(kind)) return null
  if (draw(ix, iz, 8) < (FELLED[kind] ?? 0)) return null
  const [low, high] = SPECIES[kind].height
  return {
    x,
    z,
    kind,
    height: low + (high - low) * draw(ix, iz, 5),
    turn: draw(ix, iz, 6) * Math.PI * 2,
    /** in [0, 1): picks the tree's shape and leaf colour */
    lot: draw(ix, iz, 7),
  }
}

/** Calls `visit(tree, distance)` for every tree within `radius` metres of a point. */
export function treesNear(x, z, radius, visit) {
  const [x0, x1] = [Math.floor((x - radius) / CELL), Math.floor((x + radius) / CELL)]
  const [z0, z1] = [Math.floor((z - radius) / CELL), Math.floor((z + radius) / CELL)]
  for (let ix = x0; ix <= x1; ix++)
    for (let iz = z0; iz <= z1; iz++) {
      const tree = treeAt(ix, iz)
      if (!tree) continue
      const distance = Math.hypot(tree.x - x, tree.z - z)
      if (distance <= radius) visit(tree, distance)
    }
}

/** A point moved out of any trunk it stands in. */
export function clear(x, z) {
  let [cx, cz] = [x, z]
  treesNear(x, z, TRUNK, (tree, distance) => {
    const push = TRUNK / Math.max(distance, 1e-3)
    cx = tree.x + (x - tree.x) * push
    cz = tree.z + (z - tree.z) * push
  })
  return aside(cx, cz)
}
