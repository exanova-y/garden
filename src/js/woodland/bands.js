// The distances at which a tree changes how it is drawn. Kept apart from the
// drawing (detail.js) so tests can read them without a browser.
import { tier } from './graphics.js'

/** A phone or tablet: it gets one view of the forest, standing still (scene.js). */
export const HANDHELD = Boolean(globalThis.matchMedia?.('(pointer: coarse)').matches)

/** Metres from the eye: the outer edge of levels 0, 1 and 2. Fog closes at the last. */
export const BANDS = HANDHELD ? [22, 60, 420] : tier === 'balanced' ? [30, 90, 320] : [45, 130, 420]

/** The level a tree at `distance` is drawn at, or -1 past the last band. */
export function level(distance) {
  return BANDS.findIndex((edge) => distance <= edge)
}
