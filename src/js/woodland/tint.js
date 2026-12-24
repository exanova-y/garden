// The colour of each grass tuft: broad drifts from healthy green to dying brown, after
// GPU Gems 2, chapter 1 (1.2.2, "Variation"): noise tints a grey blade as it is planted.
// No three.js: tests/woodland.test.mjs runs this in Node.
import { drift } from './stand.js'

// From healthy to dying, sRGB; the last is paler than the dirt, so dead tufts still show.
// A tuft's colour is mixed between neighbours in the list.
export const AGES = ['#536535', '#788348', '#a69258', '#aa8044'].map((hex) =>
  [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2),
)
const JITTER = 0.09 // how far a tuft may stray in age from the ground around it
const SHADE = 0.25 // and how much darker it may be

/** Age of the grass at a point, 0 (green) to 1 (brown): patches some 16 m and 5 m across. */
export function age(x, z) {
  const noise = drift(x, z, 16, 41) * 0.65 + drift(x, z, 5, 42) * 0.35
  // Summed noise crowds around a half; stretched, it reaches both ends. The power lets green lead.
  const even = Math.min(1, Math.max(0, (noise - 0.2) / 0.6))
  return even ** 1.8
}

/**
 * Linear [r, g, b] of a tuft at a point; `lot` and `shade` in [0, 1) are its own, and it is
 * `older` than the grass around it.
 */
export function tint(x, z, lot, shade, older = 0) {
  const at = Math.min(1, Math.max(0, age(x, z) + older + (lot - 0.5) * 2 * JITTER)) * (AGES.length - 1)
  const i = Math.min(AGES.length - 2, Math.floor(at))
  return AGES[i].map((c, k) => (c + (AGES[i + 1][k] - c) * (at - i)) * (1 - SHADE * shade))
}

/** The same for tall grass, which has seeded and is mostly straw by fall. */
export const ripe = (x, z, lot, shade) => tint(x, z, lot, shade, 0.45)
