// Where fallen leaves lie and what colour they are: thick under the broadleaved trees that
// shed them and in those trees' colours, thin where the wind has carried them, and dried
// brown in drifts. No three.js: tests/woodland.test.mjs runs this in Node.
import { HIDDEN } from './species.js'
import { CELL, drift, treeAt } from './stand.js'

const shade = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2)
// Leaves on the ground by the kind that shed them, yellow through red under sugar maples
// and gold under aspens. A tree's lot picks among them, so one tree's leaves are alike.
const SHED = {
  maple: ['#d3b437', '#e3b02f', '#e8922c', '#cf5c2a', '#a5382a'].map(shade),
  aspen: ['#d8bf3c', '#e2b834', '#cfa63a'].map(shade),
}
/** The kinds that shed, of those standing (species.js HIDDEN). */
export const SHEDDING = Object.keys(SHED).filter((kind) => !HIDDEN.includes(kind))
// Leaves blown far from any tree are of the commonest kind that sheds.
const BLOWN_FROM = SHED[SHEDDING[0] ?? 'aspen']
// While no maple stands, this share of the leaves are red ones all the same, blown in from elsewhere.
const STRAY = { share: 0.1, from: SHED.maple.slice(3) }
const DRY = shade('#94683c')
const FALL = 5 // metres from the trunk within which most of a crown's leaves land
const BLOWN = 0.22 // cover where no such tree is near

// The shedding trees in and around each cell, kept: a sowing asks for the same ones hundreds of times.
const known = new Map()
function shedders(ix, iz) {
  const key = ix * 2 ** 26 + iz
  let near = known.get(key)
  if (!near) {
    if (known.size > 4000) known.clear()
    near = []
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const tree = treeAt(ix + dx, iz + dz)
        if (SHEDDING.includes(tree?.kind)) near.push(tree)
      }
    known.set(key, near)
  }
  return near
}

/** The leaves at a point: `{ cover, from }`, the share of ground in [0, 1] and the tree that shed most. */
export function litter(x, z) {
  let shed = 0
  let most = 0
  let from = null
  for (const tree of shedders(Math.floor(x / CELL), Math.floor(z / CELL))) {
    const part = Math.exp(-((tree.x - x) ** 2 + (tree.z - z) ** 2) / FALL ** 2)
    shed += part
    if (part > most) {
      most = part
      from = tree
    }
  }
  // Gathered into heaps a metre or two across, as wind leaves them.
  const heaped = 0.55 + 0.9 * drift(x, z, 1.8, 51)
  return { cover: Math.min(1, (BLOWN + shed) * heaped), from }
}

/** Linear [r, g, b] of a patch of leaves; `lot` and `dim` in [0, 1) are its own. */
export function leafTint(x, z, lot, dim) {
  const { from } = litter(x, z)
  const pick = (lot * 7919) % 1 // a second lot from the first, unlike it
  const stray = !SHEDDING.includes('maple') && pick < STRAY.share
  const shed = stray ? STRAY.from : from ? SHED[from.kind] : BLOWN_FROM
  const own = (from ? (from.lot * 97) % 1 : drift(x, z, 20, 52)) * shed.length
  const i = Math.min(shed.length - 1, Math.max(0, Math.floor(own + (lot - 0.5) * 1.6)))
  const dry = Math.min(0.85, Math.max(0, drift(x, z, 9, 53) * 1.5 - 0.45))
  return shed[i].map((c, k) => (c + (DRY[k] - c) * dry) * (1 - 0.3 * dim))
}
