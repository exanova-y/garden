// How far a point is from the gravel ways round Columbia Lake, and the lake's level.
import { CELL, PERIOD, ROAD } from './relief.js'
import { RANGE } from './roads.js'

export { ROAD, WATER } from './relief.js'
export { RANGE, VERGE } from './roads.js'

const wrap = (x) => ((x % PERIOD) + PERIOD) % PERIOD

/** Metres to the nearest way, capped at RANGE; its edge is at VERGE (roads.js). Same filtering as the GPU. */
export function roadDistance(x, z) {
  const [u, v] = [Math.floor(x / CELL), Math.floor(z / CELL)]
  const [s, t] = [x / CELL - u, z / CELL - v]
  const [left, right] = [wrap(u), wrap(u + 1)]
  const row = (y) => ROAD[y + left] * (1 - s) + ROAD[y + right] * s
  return ((1 - t) * row(wrap(v) * PERIOD) + t * row(wrap(v + 1) * PERIOD)) * RANGE / 255
}
