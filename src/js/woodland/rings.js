// The flat pieces a geometry clipmap is laid from (GPU Gems 2, chapter 2, 2.3.2), in whole
// cells, y = 0: terrain.js scales and places them, its shader gives them height. Each level
// is a square of N × N points; all but the finest are hollow where the finer one lies.
import { BufferGeometry, Float32BufferAttribute, Sphere, Vector3 } from 'three'
import { TALL } from '../grove/relief.js'

/** Points on a side of a level. One less than a power of two, so a finer level's edge falls on this one's grid. */
export const N = 255
const BLOCK = (N + 1) / 4 - 1 // cells on a side of a block: twelve make most of a ring
const HOLE = 2 * BLOCK + 2 // cells on a side of the hollow: one more than the finer level covers
const SWELL = 1.25 * TALL // metres the ground may rise or fall, for telling whether a piece is in view

/** A geometry of the cells for which `has(x, z)`, among those from (x0, z0) to (x1, z1). */
function cells(x0, z0, x1, z1, has = () => true, edges = []) {
  const [slot, position, index] = [new Map(), [], []]
  const at = (x, z) => {
    const key = z * (N + 1) + x
    if (!slot.has(key)) {
      slot.set(key, slot.size)
      position.push(x, 0, z)
    }
    return slot.get(key)
  }
  for (let z = z0; z < z1; z++)
    for (let x = x0; x < x1; x++) {
      if (!has(x, z)) continue
      // Split from (x + 1, z) to (x, z + 1), as heightAt (grove/relief.js) reads a cell.
      const [a, b, c, d] = [at(x, z), at(x, z + 1), at(x + 1, z + 1), at(x + 1, z)]
      index.push(a, b, d, b, c, d)
    }
  for (const [p, q, r] of edges) index.push(at(...p), at(...q), at(...r))
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setIndex(index)
  const middle = new Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2)
  geometry.boundingSphere = new Sphere(middle, Math.hypot(x1 - x0, z1 - z0) / 2 + SWELL)
  return geometry
}

/** Triangles of no area along a level's edge, where the coarser level has only every other point. */
function hem() {
  const end = N - 1
  const out = []
  for (let i = 0; i < end; i += 2)
    for (const side of [0, end]) {
      out.push([[i, side], [i + 1, side], [i + 2, side]])
      out.push([[side, i], [side, i + 1], [side, i + 2]])
    }
  return out
}

/** `{ blocks, seams, middle, trims }`: a ring is blocks, seams and one of four trims; the finest level has the middle instead of a trim. */
export function pieces() {
  const starts = [0, BLOCK, 2 * BLOCK + 2, 3 * BLOCK + 2]
  const blocks = []
  starts.forEach((x, i) =>
    starts.forEach((z, j) => {
      const inner = (k) => k === 1 || k === 2
      if (!(inner(i) && inner(j))) blocks.push(cells(x, z, x + BLOCK, z + BLOCK))
    }),
  )
  const hollow = (x, z) => x >= BLOCK && x < BLOCK + HOLE && z >= BLOCK && z < BLOCK + HOLE
  // Two cells wide between the middle blocks of each side.
  const between = (k) => k === 2 * BLOCK || k === 2 * BLOCK + 1
  const seams = cells(0, 0, N - 1, N - 1, (x, z) => (between(x) || between(z)) && !hollow(x, z), hem())
  const inside = [BLOCK, BLOCK, BLOCK + HOLE, BLOCK + HOLE]
  // The finer level lies against one corner of the hollow; an L of cells fills what is left.
  const trims = [0, 1].map((right) =>
    [0, 1].map((down) =>
      cells(...inside, (x, z) => x === (right ? BLOCK : BLOCK + HOLE - 1) || z === (down ? BLOCK : BLOCK + HOLE - 1)),
    ),
  )
  return { blocks, seams, middle: cells(...inside), trims }
}

/** Where level `n` lies for an eye at `at` (either axis), its cells `size` metres: the corner's coordinate, and which way it leans in the coarser level's hollow. */
export function placed(at, size) {
  const step = Math.floor(at / (2 * size))
  return { corner: 2 * size * (step - BLOCK), lean: ((step % 2) + 2) % 2 }
}
