// The distances at which a tree changes how it is drawn. Kept apart from the
// drawing (detail.js) so tests can read them without a browser.

/** Metres from the eye: the outer edge of levels 0, 1 and 2. Fog closes at the last. */
export const BANDS = [45, 130, 420]

/** The level a tree at `distance` is drawn at, or -1 past the last band. */
export function level(distance) {
  return BANDS.findIndex((edge) => distance <= edge)
}
