// The ways round the lake, drawn once into a grid: how far every point of the ground is from
// one. Ground, plants, walkers and the shader all read this grid, so a longer network costs
// nothing per frame.
import { TRAILS } from './trails.js'

export const VERGE = 1.7 // metres to the edge of the widest way, from its centre
export const RANGE = 6 // metres encoded in one byte of the distance field

/**
 * A byte a cell: metres to the nearest centre line, over RANGE. A way narrower than VERGE counts
 * from that much further out, so the edge of every way lies at VERGE.
 */
export function survey(side, cell) {
  const wrap = (i) => ((i % side) + side) % side
  const reach = new Float32Array(side * side).fill(RANGE)
  for (const [half, line] of TRAILS)
    for (let i = 0; i + 3 < line.length; i += 2) {
      const [x, z, a, b] = line.slice(i, i + 4)
      const [dx, dz] = [a - x, b - z]
      const length2 = dx * dx + dz * dz
      for (let v = Math.floor((Math.min(z, b) - RANGE) / cell); v <= (Math.max(z, b) + RANGE) / cell; v++)
        for (let u = Math.floor((Math.min(x, a) - RANGE) / cell); u <= (Math.max(x, a) + RANGE) / cell; u++) {
          const px = u * cell - x
          const pz = v * cell - z
          const t = Math.min(1, Math.max(0, (px * dx + pz * dz) / length2))
          const away2 = (px - dx * t) ** 2 + (pz - dz * t) ** 2
          if (away2 >= RANGE * RANGE) continue
          const index = wrap(v) * side + wrap(u)
          reach[index] = Math.min(reach[index], Math.sqrt(away2) + VERGE - half)
        }
    }
  return Uint8Array.from(reach, (metres) => Math.round((metres * 255) / RANGE))
}
