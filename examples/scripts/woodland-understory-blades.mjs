// Pictures of grass for woodland-understory.mjs, from ambientCG's photographed blades and
// seed heads (Foliage001, 002, 003, 006). After GPU Gems, chapter 7 ("Rendering Countless
// Blades of Waving Grass"): far grass is a picture of many blades on three crossed cards.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { stream } from './woodland-understory-grass.mjs'
import { bled } from './woodland-leaves.mjs'

const FULL = 2048 // pixels a side at which a scan is read
const STRIP = [32, 512] // pixels of one straightened blade
const CLUMP = [1024, 512] // pixels of one picture of a clump; two are stacked in a map
const STEM = [128, 1024] // pixels of one seed head, squeezed; its card has its true shape
const OWN = 0.12 // share of a blade's own hue kept; the rest is given where it is planted (tint.js)
const LIGHT = 205 // mean brightness of a blade, near white so that a tint shows

/** A scan's colour and cut-out as RGBA, read from its archive in the downloads folder. */
async function scan(name, downloads, scratch) {
  const into = join(scratch, name)
  if (!existsSync(into)) {
    const archive = readdirSync(downloads).find((file) => file.startsWith(`${name}_`) && file.endsWith('.zip'))
    if (!archive) throw new Error(`${name}: get its PNG archive from https://ambientcg.com/view?id=${name}`)
    execFileSync('unzip', ['-q', join(downloads, archive), '*_Color.png', '*_Opacity.png', '-d', into])
  }
  const map = (part) => join(into, readdirSync(into).find((file) => file.endsWith(`_${part}.png`)))
  const read = (file) => sharp(file).resize(FULL, FULL).removeAlpha().toColourspace('srgb').raw().toBuffer()
  const [colour, cover] = await Promise.all([read(map('Color')), read(map('Opacity'))])
  const data = Buffer.alloc(FULL * FULL * 4)
  for (let i = 0; i < FULL * FULL; i++) {
    colour.copy(data, 4 * i, 3 * i, 3 * i + 3)
    data[4 * i + 3] = cover[3 * i]
  }
  return data
}

/** The separate things on a scan, left to right, as boxes `{ x0, x1, y0, y1, own(i) }`. */
function things(data) {
  const label = new Int32Array(FULL * FULL)
  const out = []
  for (let start = 0; start < label.length; start++) {
    if (label[start] || data[4 * start + 3] < 128) continue
    const id = out.length + 1
    const box = { x0: FULL, x1: 0, y0: FULL, y1: 0, own: (i) => label[i] === id }
    const stack = [start]
    label[start] = id
    while (stack.length) {
      const i = stack.pop()
      const [x, y] = [i % FULL, Math.floor(i / FULL)]
      Object.assign(box, { x0: Math.min(box.x0, x), x1: Math.max(box.x1, x), y0: Math.min(box.y0, y), y1: Math.max(box.y1, y) })
      for (const next of [x > 0 && i - 1, x < FULL - 1 && i + 1, i - FULL, i + FULL])
        if (next !== false && next >= 0 && next < label.length && !label[next] && data[4 * next + 3] >= 128) {
          label[next] = id
          stack.push(next)
        }
    }
    out.push(box)
  }
  return out.filter(({ y0, y1 }) => y1 - y0 > 0.25 * FULL).sort((a, b) => a.x0 - b.x0)
}

/** A blade pulled straight: each row of the strip is the blade's width at that height. */
function straight(data, { x0, x1, y0, y1, own }) {
  const [wide, tall] = STRIP
  const out = new Float32Array(wide * tall * 3)
  let sum = 0
  for (let v = 0; v < tall; v++) {
    const y = Math.round(y0 + ((y1 - y0) * (0.02 + 0.96 * v)) / (tall - 1))
    let [left, right] = [x1, x0]
    for (let x = x0; x <= x1; x++) if (own(y * FULL + x)) [left, right] = [Math.min(left, x), Math.max(right, x)]
    for (let u = 0; u < wide; u++) {
      const x = Math.round(left + (right - left) * (0.12 + (0.76 * u) / (wide - 1)))
      for (let k = 0; k < 3; k++) sum += out[3 * (v * wide + u) + k] = Math.max(1, data[4 * (y * FULL + x) + k])
    }
  }
  // Near grey and equally bright, dark toward the root where a sward shades itself.
  const mean = sum / out.length
  for (let i = 0; i < out.length; i += 3) {
    const v = Math.floor(i / 3 / wide) / (tall - 1)
    const grey = (out[i] + 2 * out[i + 1] + out[i + 2]) / 4
    const root = 1 - 0.72 * Math.max(0, (v - 0.4) / 0.6) ** 1.3
    for (let k = 0; k < 3; k++) out[i + k] = Math.min(255, (LIGHT / mean) * root * (grey + (out[i + k] - grey) * OWN))
  }
  return out
}

/** Every single blade of the scans as a strip, tip up. */
export async function strips(downloads, scratch) {
  const out = []
  for (const name of ['Foliage001', 'Foliage006']) {
    const data = await scan(name, downloads, scratch)
    for (const box of things(data)) if (box.x1 - box.x0 < 0.15 * (box.y1 - box.y0)) out.push(straight(data, box))
  }
  return out
}

/** The strips side by side, for blades that are solid (woodland-understory-grass.mjs): PNG bytes. */
export function stripMap(list) {
  const [wide, tall] = STRIP
  const data = Buffer.alloc(wide * list.length * tall * 3)
  list.forEach((strip, n) => {
    for (let i = 0; i < wide * tall; i++)
      for (let k = 0; k < 3; k++) data[3 * (Math.floor(i / wide) * wide * list.length + n * wide + (i % wide)) + k] = strip[3 * i + k]
  })
  return sharp(data, { raw: { width: wide * list.length, height: tall, channels: 3 } }).png().toBuffer()
}

/** One picture of a clump, painted blade over blade at twice its size, the furthest first. */
function clump(list, seed) {
  const random = stream(seed)
  const [W, H] = CLUMP.map((n) => 2 * n)
  const data = Buffer.alloc(W * H * 4)
  const count = 170
  for (let n = 0; n < count; n++) {
    const strip = list[Math.floor(random() * list.length)]
    const from = (random() + random() - 1) * 0.42 // of the width, from the middle: thin at the sides
    const long = H * (0.4 + 0.58 * random()) * (1 - 0.7 * Math.abs(from))
    let lean = (random() - 0.5) * 1.3 + from
    if (Math.abs(from + (lean * long) / W) > 0.48) lean *= -0.4
    const half = 9 + 6 * random()
    const shade = (0.62 + 0.38 * (n / count)) * (0.85 + 0.3 * random())
    for (let step = 0; step <= long * 1.5; step++) {
      const t = step / (long * 1.5)
      const [x, y] = [W * (0.5 + from) + lean * long * t * t, H - 1 - long * t * (1 - 0.3 * Math.abs(lean) * t)]
      const reach = half * Math.min(1, 0.55 + 2 * t) * (1 - t ** 2.2)
      for (let s = -reach; s <= reach; s += 0.7) {
        const [px, py] = [Math.round(x + s), Math.round(y)]
        if (px < 0 || px >= W || py < 0 || py >= H) continue
        const [u, v] = [Math.round(((s / half + 1) / 2) * (STRIP[0] - 1)), Math.round((1 - t) * (STRIP[1] - 1))]
        const [to, at] = [4 * (py * W + px), 3 * (v * STRIP[0] + u)]
        for (let k = 0; k < 3; k++) data[to + k] = Math.min(255, strip[at + k] * shade)
        data[to + 3] = 255
      }
    }
  }
  return sharp(data, { raw: { width: W, height: H, channels: 4 } }).resize(...CLUMP).raw().toBuffer()
}

/** Two clumps, one above the other: PNG bytes. */
export async function clumpMap(list) {
  const data = Buffer.concat(await Promise.all([clump(list, 11), clump(list, 12)]))
  const [width, height] = [CLUMP[0], 2 * CLUMP[1]]
  return sharp(await bled(data, width, height), { raw: { width, height, channels: 4 } }).png().toBuffer()
}

/** Seed heads side by side: `{ image, shapes }`, PNG bytes and each one's width as a share of its height. */
export async function stemMap(downloads, scratch) {
  const [wide, tall] = STEM
  const found = []
  for (const name of ['Foliage002', 'Foliage003']) {
    const scanned = await scan(name, downloads, scratch)
    for (const box of things(scanned)) found.push({ scanned, ...box })
  }
  const width = wide * found.length
  const data = Buffer.alloc(width * tall * 4)
  for (const [n, { scanned, x0, x1, y0, y1 }] of found.entries()) {
    const box = { left: x0, top: y0, width: x1 - x0 + 1, height: Math.round((y1 - y0) * 0.93) }
    const one = await sharp(scanned, { raw: { width: FULL, height: FULL, channels: 4 } })
      .extract(box).resize(wide - 4, tall, { fit: 'fill' }).raw().toBuffer()
    for (let i = 0; i < (wide - 4) * tall; i++) {
      const to = 4 * (Math.floor(i / (wide - 4)) * width + n * wide + 2 + (i % (wide - 4)))
      one.copy(data, to, 4 * i, 4 * i + 4)
      data[to + 3] = Math.min(255, one[4 * i + 3] * 1.15) // stems are a millimetre or two wide
    }
  }
  const image = await sharp(await bled(data, width, tall), { raw: { width, height: tall, channels: 4 } }).png().toBuffer()
  return { image, shapes: found.map(({ x0, x1, y0, y1 }) => (x1 - x0) / (0.93 * (y1 - y0))) }
}

/** Adds an upright card in three rows, so it can bend, lit as the ground is: its normals point up. */
function card(out, { x, z, turn, wide, tall, lean = 0, fall = 0, u, v }) {
  const [dx, dz] = [(Math.cos(turn) * wide) / 2, (Math.sin(turn) * wide) / 2]
  const base = out.position.length / 3
  for (const t of [0, 0.5, 1])
    for (const side of [-1, 1]) {
      const off = lean * tall * t * t // leaning toward `fall`
      out.position.push(x + dx * side + off * Math.cos(fall), tall * t, z + dz * side + off * Math.sin(fall))
      out.normal.push(0, 1, 0)
      out.uv.push(side < 0 ? u[0] : u[1], v[1] + (v[0] - v[1]) * t)
    }
  for (const row of [0, 2]) out.index.push(base + row, base + row + 1, base + row + 2, base + row + 1, base + row + 3, base + row + 2)
}

const soup = ({ position, normal, uv, index }) => ({
  ...{ position: Float32Array.from(position), normal: Float32Array.from(normal) },
  ...{ uv: Float32Array.from(uv), index: Uint32Array.from(index) },
})
const empty = () => ({ position: [], normal: [], uv: [], index: [] })

/** The chapter's grass object: three cards crossed like a star, so that none shows edge on. */
export function star(seed, wide) {
  const random = stream(seed)
  const out = empty()
  for (const n of [0, 1, 2]) {
    const turn = ((n + 0.3 * (random() - 0.5)) * Math.PI) / 3
    const top = random() < 0.5 ? 0 : 0.5
    const u = random() < 0.5 ? [0.005, 0.995] : [0.995, 0.005]
    card(out, { x: 0.06 * (random() - 0.5), z: 0.06 * (random() - 0.5), turn, wide, tall: wide / 2, u, v: [top + 0.004, top + 0.498] })
  }
  return soup(out)
}

/** A few seed heads on their stems, `tall` metres at most, each two crossed cards. */
export function stems(seed, shapes, tall) {
  const random = stream(seed)
  const out = empty()
  for (let n = 0; n < 4; n++) {
    const kind = Math.floor(random() * shapes.length)
    const size = tall * (0.6 + 0.4 * random())
    const [turn, away, root] = [random() * Math.PI, random() * Math.PI * 2, 0.05 + 0.3 * random()]
    const lean = 0.5 * (random() - 0.5)
    const at = { x: root * Math.cos(away), z: root * Math.sin(away), lean, wide: shapes[kind] * size, tall: size }
    const u = [kind / shapes.length, (kind + 1) / shapes.length]
    for (const quarter of [0, Math.PI / 2]) card(out, { ...at, turn: turn + quarter, fall: turn, u, v: [0.002, 0.998] })
  }
  return soup(out)
}
