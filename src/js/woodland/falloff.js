// How a detail leaves with distance, after GPU Gems 3, chapter 4, figure 4-8 ("The Silhouette
// Falloff Function"): whole for most of its reach, then in a straight line to nothing, so
// there is nothing left to see when it is switched off. No imports: tests read it in Node.

/** Share of its reach over which a detail is whole, measured off the figure. */
export const WHOLE = 0.55

/** The share of a detail left at `distance`, both in metres. */
export const falloff = (distance, reach) =>
  Math.min(1, Math.max(0, (reach - distance) / (reach * (1 - WHOLE))))

/** The same as GLSL: `distance` is an expression, `reach` a number. */
export const falloffGlsl = (distance, reach) =>
  `clamp((${reach.toFixed(3)} - (${distance})) / ${(reach * (1 - WHOLE)).toFixed(3)}, 0.0, 1.0)`
