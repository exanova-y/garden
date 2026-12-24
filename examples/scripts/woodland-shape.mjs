// Changes to a tree's shape as a whole: a longer bole, a mirror image, a copy to change,
// its smallest twigs left off.
import { cards } from './woodland-leaves.mjs'

/**
 * A tree's mesh with its trunk below a share of its height stretched `by`, the rest
 * lifted. The bark's map is not stretched with it: it repeats up the trunk, and each
 * vertex's UV is moved on by as much more of the map as the trunk gained there.
 */
export function lengthened(mesh, { below, by }) {
  const parts = mesh.listPrimitives()
  const heights = parts.flatMap((part) =>
    Array.from(part.getAttribute('POSITION').getArray()).filter((_, i) => i % 3 === 1),
  )
  const foot = heights.reduce((a, b) => Math.min(a, b))
  const cut = below * (heights.reduce((a, b) => Math.max(a, b)) - foot)
  for (const part of parts) {
    const [at, uv] = [part.getAttribute('POSITION'), part.getAttribute('TEXCOORD_0')]
    // How fast the map runs up the trunk: the middle value of UV change per unit of
    // height, along the steepest edge of each triangle below the cut.
    const rates = [[], []]
    const corners = part.getIndices().getArray()
    for (let c = 0; c < corners.length; c += 3) {
      const [a, b, d] = [0, 1, 2].map((k) => corners[c + k])
      const edges = [
        [a, b],
        [b, d],
        [d, a],
      ].map(([i, j]) => [i, j, at.getElement(j, [])[1] - at.getElement(i, [])[1]])
      const [i, j, rise] = edges.reduce((best, edge) =>
        Math.abs(edge[2]) > Math.abs(best[2]) ? edge : best,
      )
      if (at.getElement(i, [])[1] - foot > cut || Math.abs(rise) < cut / 100) continue
      for (const k of [0, 1])
        rates[k].push((uv.getElement(j, [])[k] - uv.getElement(i, [])[k]) / rise)
    }
    const rate = rates.map((list) => list.sort((p, q) => p - q)[list.length >> 1] ?? 0)
    const bark = /bark/.test(part.getMaterial().getName())
    for (let i = 0; i < at.getCount(); i++) {
      const [x, y, z] = at.getElement(i, [])
      const up = y - foot
      const gain = Math.min(up, cut) * (by - 1)
      at.setElement(i, [x, y + gain, z])
      if (bark)
        uv.setElement(
          i,
          uv.getElement(i, []).map((value, k) => value + rate[k] * gain),
        )
    }
  }
}

/**
 * A primitive with accessors of its own, so one of the download's trees can be made
 * into several shapes without each change reaching the others.
 */
export function copied(primitive) {
  const copy = primitive.clone()
  for (const name of copy.listSemantics())
    copy.setAttribute(name, primitive.getAttribute(name).clone())
  if (primitive.getIndices()) copy.setIndices(primitive.getIndices().clone())
  return copy
}

/** The primitive's mirror image in x: a second tree of the same habit, not the same tree. */
export function mirrored(primitive) {
  for (const name of ['POSITION', 'NORMAL']) {
    const at = primitive.getAttribute(name)
    for (let i = 0; i < at.getCount(); i++) {
      const [x, y, z] = at.getElement(i, [])
      at.setElement(i, [-x, y, z])
    }
  }
  // A mirror turns every triangle to face inward; swapping two corners turns it back.
  const corners = primitive.getIndices()
  for (let c = 0; c < corners.getCount(); c += 3) {
    const [second, third] = [corners.getScalar(c + 1), corners.getScalar(c + 2)]
    corners.setScalar(c + 1, third).setScalar(c + 2, second)
  }
}

/**
 * The mesh without the foliage (anything not bark) that hangs below a share of its
 * height: sprouts and sawn stubs low on a trunk that is to be read as a clean bole.
 */
export function cleared(mesh, share) {
  const parts = mesh.listPrimitives()
  const heights = parts.flatMap((part) =>
    Array.from(part.getAttribute('POSITION').getArray()).filter((_, i) => i % 3 === 1),
  )
  const foot = heights.reduce((a, b) => Math.min(a, b))
  const floor = foot + share * (heights.reduce((a, b) => Math.max(a, b)) - foot)
  for (const part of parts) {
    if (/bark/.test(part.getMaterial().getName())) continue
    const at = part.getAttribute('POSITION')
    const corners = part.getIndices()
    const kept = []
    for (let c = 0; c < corners.getCount(); c += 3) {
      const triangle = [0, 1, 2].map((k) => corners.getScalar(c + k))
      if (triangle.every((i) => at.getElement(i, [])[1] >= floor)) kept.push(...triangle)
    }
    corners.setArray(new Uint32Array(kept))
  }
}

/**
 * The primitive without its twigs: every separate piece (a trunk, a bough, a twig are
 * each modelled as one) shorter than a share of the primitive's height is left out.
 * Under a crown in leaf they are not seen, and a tree has thousands.
 */
export function twigless(primitive, share) {
  const at = primitive.getAttribute('POSITION')
  const order = Array.from(primitive.getIndices().getArray())
  const least = share * (at.getMax([])[1] - at.getMin([])[1])
  const kept = []
  for (const piece of cards(at, order)) {
    const low = [Infinity, Infinity, Infinity]
    const high = [-Infinity, -Infinity, -Infinity]
    for (const i of piece)
      at.getElement(i, []).forEach((v, k) => {
        low[k] = Math.min(low[k], v)
        high[k] = Math.max(high[k], v)
      })
    if (Math.hypot(...high.map((v, k) => v - low[k])) >= least) kept.push(...piece)
  }
  primitive.getIndices().setArray(new Uint32Array(kept))
}
