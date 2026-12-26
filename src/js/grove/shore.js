// A gravel circuit on the dry shoulder of the Columbia Lake basin.
import { CELL, PERIOD } from './relief.js'

export const WATER = -3.65
export const VERGE = 1.7 // metres either side of the centre
export const RANGE = 6 // metres encoded in one byte of the distance field

// Cut corners three times to round the bends without overshooting into the lake.
let loop = [
  [-16, -10], [-1.45, -18], [-1.28, -29], [4, -36], [7, -54], [-6, -69],
  [-6, -106], [1, -133], [-29, -147], [-70, -143], [-87, -107],
  [-131, -98], [-149, -68], [-155, -14], [-149, 27], [-99, 49],
  [-75, 43], [-50, 19], [-34, 7], [-26, -9],
]
for (let pass = 0; pass < 3; pass++)
  loop = loop.flatMap(([x, z], i) => {
    const [a, b] = loop[(i + 1) % loop.length]
    return [[0.75 * x + 0.25 * a, 0.75 * z + 0.25 * b], [0.25 * x + 0.75 * a, 0.25 * z + 0.75 * b]]
  })

const wrap = (x) => ((x % PERIOD) + PERIOD) % PERIOD
const at = (x, z) => wrap(z) * PERIOD + wrap(x)
export const ROAD = new Uint8Array(PERIOD * PERIOD).fill(255)
for (const [i, [x, z]] of loop.entries()) {
  const [a, b] = loop[(i + 1) % loop.length]
  const [dx, dz] = [a - x, b - z]
  const length2 = dx * dx + dz * dz
  for (let u = Math.floor((Math.min(x, a) - RANGE) / CELL); u <= (Math.max(x, a) + RANGE) / CELL; u++)
    for (let v = Math.floor((Math.min(z, b) - RANGE) / CELL); v <= (Math.max(z, b) + RANGE) / CELL; v++) {
      const [px, pz] = [u * CELL - x, v * CELL - z]
      const t = Math.min(1, Math.max(0, (px * dx + pz * dz) / length2))
      const metres = Math.hypot(px - dx * t, pz - dz * t)
      const index = at(u, v)
      ROAD[index] = Math.min(ROAD[index], Math.round(metres * 255 / RANGE))
    }
}

/** Distance to the road centre in metres, capped at RANGE. Same filtering as the GPU. */
export function roadDistance(x, z) {
  const [u, v] = [Math.floor(x / CELL), Math.floor(z / CELL)]
  const [s, t] = [x / CELL - u, z / CELL - v]
  const [left, right] = [wrap(u), wrap(u + 1)]
  const row = (y) => ROAD[y + left] * (1 - s) + ROAD[y + right] * s
  return ((1 - t) * row(wrap(v) * PERIOD) + t * row(wrap(v + 1) * PERIOD)) * RANGE / 255
}
