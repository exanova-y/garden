import { startingView } from './vantage.js'

// The same 90° lenses photograph the forest and orient the six prints in CSS.
const quarter = Math.PI / 2
export const faceSize = 3072
export const faces = [
  { name: 'south', yaw: Math.PI, pitch: 0 },
  { name: 'up', yaw: 0, pitch: quarter },
  { name: 'east', yaw: -quarter, pitch: 0 },
  { name: 'west', yaw: quarter, pitch: 0 },
  { name: 'north', yaw: 0, pitch: 0 },
  { name: 'down', yaw: 0, pitch: -quarter },
]

export const field = Math.PI / 3
export const focal = (height) => height / (2 * Math.tan(field / 2))

// Use a narrower lens for the same pixel count. This crop spans both sheets.
export const detail = {
  ...startingView({})(0.5), size: faceSize, fov: field * 180 / Math.PI,
  left: faceSize / 4, top: faceSize * 3 / 8, width: faceSize / 2, height: faceSize * 5 / 8,
}

/** A ray through a CSS pixel relative to the centre of the screen, in the forest's frame. */
export function direction({ yaw, pitch }, x, y, height) {
  const z = -focal(height)
  const depth = z * Math.cos(pitch) - y * Math.sin(pitch)
  return [
    x * Math.cos(yaw) + depth * Math.sin(yaw),
    -y * Math.cos(pitch) - z * Math.sin(pitch),
    depth * Math.cos(yaw) - x * Math.sin(yaw),
  ]
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const axes = faces.map((face) => direction(face, 0, 0, 1))

/** Start decoding just before a face comes into sight. A cube face can be ruled
 * out if one other face is closer along all four corner rays. */
export function visibleFaces(view, aspect) {
  const sides = [-1.08, 1.08]
  const corners = sides.flatMap((x) => sides.map((y) => direction(view, x * aspect, y, 2)))
  return faces.filter((_, i) =>
    axes.every((axis) => corners.some((ray) => dot(ray, axes[i]) >= dot(ray, axis))))
}

const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]

// The baked paper never moves. Reject rays outside its enclosing sphere before
// testing the hundreds of triangles in the curled corners on each pointer move.
const bounds = new WeakMap()
function misses(points, ray, lengthSquared) {
  if (!points.length) return true
  if (!bounds.has(points)) {
    const center = [0, 1, 2].map((i) => points.reduce((sum, p) => sum + p[i], 0) / points.length)
    let radiusSquared = 0
    for (const point of points) {
      const d = minus(point, center)
      radiusSquared = Math.max(radiusSquared, dot(d, d))
    }
    bounds.set(points, { center, tangent: dot(center, center) - radiusSquared })
  }
  const { center, tangent } = bounds.get(points)
  const projection = Math.max(0, dot(center, ray))
  return projection * projection < tangent * lengthSquared
}

/** Front-facing ray/triangle intersection. Interpolate the print coordinates,
 * including through the bends at the corners, just as the live scene does. */
export function sheetAt(sheets, ray) {
  const lengthSquared = dot(ray, ray)
  let nearest = Infinity
  let hit = null
  for (const sheet of sheets) {
    const { points, indices, links } = sheet
    if (misses(points, ray, lengthSquared)) continue
    for (let i = 0; i < indices.length; i += 3) {
      const a = points[indices[i]]
      const b = points[indices[i + 1]]
      const c = points[indices[i + 2]]
      const ab = minus(b, a)
      const ac = minus(c, a)
      const p = cross(ray, ac)
      const det = dot(ab, p)
      if (det <= 0) continue
      const u = -dot(a, p) / det
      if (u < 0 || u > 1) continue
      const q = cross(ab, a)
      const v = dot(ray, q) / det
      if (v < 0 || u + v > 1) continue
      const distance = dot(ac, q) / det
      if (distance <= 0 || distance >= nearest) continue
      nearest = distance
      const at = (j) => (1 - u - v) * a[j] + u * b[j] + v * c[j]
      const x = at(3)
      const y = at(4)
      const link = links.find(({ left, right, top, bottom }) =>
        x >= left && x <= right && y >= top && y <= bottom)
      hit = { sheet, href: link?.href }
    }
  }
  return hit
}
