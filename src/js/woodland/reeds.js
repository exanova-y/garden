// Common reeds (reed.glb): stands taller than a visitor, at the water's edge and a little
// up the bank, between the cattail beds.
import { WATER } from '../grove/shore.js'
import { bedCover, recordBeds } from './cattails.js'
import { HABITAT } from './habitat.js'
import { drift } from './stand.js'

export { cattail } from './cattails.js'

const OPEN = 4.5 // metres round each goose of the lake kept clear, or the reeds would hide it
const GREEN = [1.05, 1.05, 0.8]
const GOLD = [1.75, 1.42, 0.85] // over a leaf photographed green, this is straw
const flock = HABITAT.filter(({ y }) => y < WATER + 2)

function stands(x, z) {
  const cover = Math.min(1, Math.max(0, (0.75 * drift(x, z, 13, 331) + 0.25 * drift(x, z, 3, 332) - 0.48) * 6))
  if (cover === 0 || flock.some((bird) => Math.hypot(bird.x - x, bird.z - z) < OPEN)) return 0
  return cover * (1 - bedCover(x, z))
}

/** How reeds are sown (sward.js SETTINGS). */
export const reed = {
  density: 1.3, reach: 70, size: (cover) => 0.8 + 0.3 * cover, random: 0.25,
  salt: 330, cover: stands, low: WATER - 0.42, high: WATER + 0.3,
  bend: 0.16, sunk: 0.03, backlit: 0.25, planted: recordBeds,
  // Whole stands turn together, a stem here and there ahead of the rest.
  tinted: (x, z, lot, shade) => {
    const turned = Math.min(1, Math.max(0, 1.7 * drift(x, z, 9, 333) - 0.4 + 0.5 * (lot - 0.5)))
    return GREEN.map((c, k) => (c + (GOLD[k] - c) * turned) * (1 - 0.25 * shade))
  },
}
