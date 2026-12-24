// Where the sun stands. No three.js, so the panorama can know it too (air.js).
export const SUN = {
  azimuth: 150, // compass degrees, with -z as north: behind the visitor's right shoulder, onto the notes they face
  elevation: 34, // degrees above the horizon: a late fall morning in Waterloo
}
const RAD = Math.PI / 180
/** From the ground toward the sun, `[x, y, z]`. */
export const SUNWARD = [
  Math.sin(SUN.azimuth * RAD) * Math.cos(SUN.elevation * RAD),
  Math.sin(SUN.elevation * RAD),
  -Math.cos(SUN.azimuth * RAD) * Math.cos(SUN.elevation * RAD),
]
