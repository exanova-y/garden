// Tells a conifer's sprays apart. The pine's 1,558 cards all show one photograph of one
// spray, the same way round, which a visitor standing under its boughs can see. Here the
// photograph is taken apart into its stem and two side twigs and put together again four
// ways, and each card is given one of them, a side, a length and a twist of its own.
import sharp from 'sharp'
import { bled, cutOut } from './woodland-leaves.mjs'

// In the photograph, as shares of its sides from the top left: where the stem enters, the
// joint the side twigs leave from, and an outline round each twig, drawn by eye.
const FOOT = 0.595
const JOINT = [0.553, 0.55]
const at700 = (points) => points.map((point) => point.map((v) => v / 700))
const TWIGS = {
  left: at700([[90, 340], [90, 262], [150, 222], [280, 255], [334, 292], [372, 362], [387, 392], [300, 412], [255, 420]]),
  right: at700([[446, 150], [440, 250], [408, 276], [396, 380], [412, 392], [500, 366], [612, 262], [612, 150]]),
}
/**
 * The four sprays. `lean` moves the tip sideways and `sway` the middle, as shares of the
 * width; a twig is `[degrees turned outward, size]` or left off; `tone` is its brightness,
 * young growth being lighter.
 */
const SPRAYS = [
  { lean: 0, sway: 0, left: [0, 1], right: [0, 1], tone: 1 },
  { lean: 0.13, sway: -0.03, left: [-14, 0.9], tone: 1.1 },
  { lean: 0.05, sway: 0.05, right: [10, 1], tone: 0.88 },
  { lean: 0.17, sway: 0.02, left: [16, 0.72], right: [-12, 0.8], tone: 0.98 },
]
const ACROSS = 2 // sprays in a row of the shared map

function within(outline, x, y) {
  let inside = false
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [[ax, ay], [bx, by]] = [outline[i], outline[j]]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside
  }
  return inside
}

/** One spray as RGBA, `edge` pixels a side, from the photograph `from` of the same size. */
function composed(from, edge, spray) {
  const out = Buffer.alloc(edge * edge * 4)
  /** Lays the photograph at (x, y) under what the pixel already holds. */
  const lay = (pixel, x, y) => {
    const [px, py] = [x * edge - 0.5, y * edge - 0.5]
    const [ix, iy] = [Math.floor(px), Math.floor(py)]
    if (ix < 0 || iy < 0 || ix >= edge - 1 || iy >= edge - 1) return
    const room = 1 - pixel[3]
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const i = 4 * ((iy + dy) * edge + ix + dx)
      const share = (dx ? px - ix : 1 - px + ix) * (dy ? py - iy : 1 - py + iy)
      const alpha = (room * share * from[i + 3]) / 255
      for (let k = 0; k < 3; k++) pixel[k] += from[i + k] * alpha
      pixel[3] += alpha
    }
  }
  const twigs = Object.keys(TWIGS)
    .filter((name) => spray[name])
    .map((name) => {
      const [degrees, size] = spray[name]
      const angle = ((name === 'left' ? -1 : 1) * degrees * Math.PI) / 180
      return { outline: TWIGS[name], cos: Math.cos(angle) / size, sin: Math.sin(angle) / size }
    })
  for (let row = 0; row < edge; row++)
    for (let column = 0; column < edge; column++) {
      const y = (row + 0.5) / edge
      const up = 1 - y
      const x = (column + 0.5) / edge - spray.lean * up ** 2 - spray.sway * Math.sin(Math.PI * up)
      const pixel = [0, 0, 0, 0]
      if (!Object.values(TWIGS).some((outline) => within(outline, x, y))) lay(pixel, x, y)
      for (const { outline, cos, sin } of twigs) {
        const [dx, dy] = [x - JOINT[0], y - JOINT[1]]
        const [tx, ty] = [JOINT[0] + cos * dx + sin * dy, JOINT[1] - sin * dx + cos * dy]
        if (within(outline, tx, ty)) lay(pixel, tx, ty)
      }
      const i = 4 * (row * edge + column)
      for (let k = 0; k < 3 && pixel[3] > 0; k++)
        out[i + k] = Math.min(255, (pixel[k] / pixel[3]) * spray.tone)
      out[i + 3] = Math.round(pixel[3] * 255)
    }
  return out
}

/** The shared map of all the sprays as a PNG, each `edge` pixels a side. */
export async function sprays(colour, opacity, edge) {
  const { data } = await cutOut(colour, opacity, edge)
  const raw = { width: edge, height: edge, channels: 4 }
  const layers = SPRAYS.map((spray, n) => ({
    input: composed(data, edge, spray),
    raw,
    left: (n % ACROSS) * edge,
    top: Math.floor(n / ACROSS) * edge,
  }))
  const size = edge * ACROSS
  const blank = { width: size, height: size, channels: 4, background: '#0000' }
  const made = await sharp({ create: blank }).composite(layers).raw().toBuffer()
  return sharp(await bled(made, size), { raw: { width: size, height: size, channels: 4 } })
    .png()
    .toBuffer()
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a) => a.map((v) => v / (Math.hypot(...a) || 1))
const between = (a, b, share) => a.map((v, k) => v + (b[k] - v) * share)

/**
 * Gives every card of a welded primitive its own spray, side, length and twist, about the
 * point where its stem leaves the bough, so none comes loose.
 */
export function tousled(primitive, seed = 11) {
  const [at, normal, uv] = ['POSITION', 'NORMAL', 'TEXCOORD_0'].map((name) => primitive.getAttribute(name))
  const index = primitive.getIndices().getArray()
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32
  // Cards share no vertices, so the vertices joined by triangles are a card.
  const group = Int32Array.from({ length: at.getCount() }, (_, i) => i)
  const find = (i) => {
    while (group[i] !== i) i = group[i] = group[group[i]]
    return i
  }
  for (let c = 0; c < index.length; c += 3)
    for (const k of [1, 2]) group[find(index[c + k])] = find(index[c])
  const cards = Map.groupBy(group.keys(), find)
  const flipped = new Set()
  for (const [card, corners] of cards) {
    const held = corners.map((i) => ({ i, p: at.getElement(i, []), n: normal.getElement(i, []), t: uv.getElement(i, []) }))
    /** The point on the card's edge at height `v` of the picture where the stem crosses it. */
    const stem = (v) => {
      const edge = held.filter(({ t }) => Math.abs(t[1] - v) < 0.02).sort((a, b) => a.t[0] - b.t[0])
      const [a, b] = [edge[0], edge.at(-1)]
      return between(a.p, b.p, (FOOT - a.t[0]) / (b.t[0] - a.t[0] || 1))
    }
    const [foot, tip] = [stem(1), stem(0)]
    const along = unit(tip.map((v, k) => v - foot[k]))
    const facing = [0, 1, 2].map((k) => held.reduce((sum, { n }) => sum + n[k], 0))
    const wide = unit(cross(along, facing))
    const out = cross(wide, along)
    const side = random() < 0.5 ? -1 : 1
    if (side < 0) flipped.add(card)
    const [long, broad] = [0.82 + 0.36 * random(), 0.85 + 0.3 * random()]
    const [twist, tilt] = [(random() - 0.5) * 1.3, (random() - 0.5) * 0.4]
    /** From the card's own axes (across, along, out) back to the tree's, turned. */
    const placed = ([a, b, c]) => {
      const [a1, c1] = [a * Math.cos(twist) + c * Math.sin(twist), c * Math.cos(twist) - a * Math.sin(twist)]
      const [b2, c2] = [b * Math.cos(tilt) - c1 * Math.sin(tilt), b * Math.sin(tilt) + c1 * Math.cos(tilt)]
      return [0, 1, 2].map((k) => wide[k] * a1 + along[k] * b2 + out[k] * c2)
    }
    const tile = Math.floor(random() * SPRAYS.length)
    for (const { i, p, n, t } of held) {
      const arm = p.map((v, k) => v - foot[k])
      const moved = placed([dot(arm, wide) * broad * side, dot(arm, along) * long, dot(arm, out)])
      at.setElement(i, moved.map((v, k) => v + foot[k]))
      normal.setElement(i, unit(placed([dot(n, wide) * side, dot(n, along), dot(n, out)])))
      const [u, v] = t.map((value) => Math.min(1, Math.max(0, value)))
      uv.setElement(i, [((tile % ACROSS) + u) / ACROSS, (Math.floor(tile / ACROSS) + v) / ACROSS])
    }
  }
  // A mirrored card's triangles wind the other way; wound back, its front is its front.
  for (let c = 0; c < index.length; c += 3)
    if (flipped.has(find(index[c]))) [index[c + 1], index[c + 2]] = [index[c + 2], index[c + 1]]
  primitive.getIndices().setArray(index)
}
