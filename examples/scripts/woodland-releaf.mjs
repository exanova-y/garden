// Re-leafs a foliage atlas whose leaves are painted: the atlas's twigs are kept, and
// photographed leaves (ambientCG LeafSet027, CC0: nine maple leaves turning) are laid
// where its painted ones were, so the model's leaf cards frame the same sprays.
// Condensed from shenzhen-simulator's scripts/leafScatter.ts. Nothing here is drawn.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { bled, cutOut } from './woodland-leaves.mjs'

const SET = 'LeafSet027'
const SCAN = 1024 // pixels: the scan's edge
const ROWS = 3 // the scan lays its leaves out 3 × 3
// The scan's cells a leaf is drawn from, the orange and red ones twice as often as the
// maroon and the yellow: a sugar maple in fall. Its three green leaves are left out.
const TURNED = [2, 8, 7]
const CHANCE = [0, 0, 1, 1, 2, 2, 3, 4]
const SCANNED = [...TURNED, 3, 6]
/** Atlas pixels: a painted leaf is about 80 long; the window a leaf's lie is read from. */
const WINDOW = 26
/** Atlas pixels between the middles of two new leaves. */
const SPACING = 37
/** A painted leaf is redder than it is green by more than this; a twig is not. */
const RED = 30
/** Atlas pixels: twig-coloured paint this near a painted leaf is its outline. */
const REACH = 4

/** The scan's turned leaves, each an RGBA PNG cropped to its outline, stalk down. */
async function scans(dir) {
  const zip = join(dir, `${SET}.zip`)
  if (!existsSync(zip)) {
    // No personal details are sent.
    const response = await fetch(`https://ambientcg.com/get?file=${SET}_1K-JPG.zip`, {
      headers: { 'user-agent': 'asset-fetch/1.0' },
    })
    if (!response.ok) throw new Error(`${response.status} ${SET}`)
    await writeFile(zip, Buffer.from(await response.arrayBuffer()))
  }
  // Unpacked into a folder of its own: an archive is not trusted to name its files sanely.
  const into = join(dir, SET)
  await rm(into, { recursive: true, force: true })
  await mkdir(into)
  const map = (name) => `${SET}_1K-JPG_${name}.jpg`
  execFileSync('unzip', ['-q', '-o', zip, map('Color'), map('Opacity'), '-d', into])
  const sheet = await cutOut(join(into, map('Color')), join(into, map('Opacity')), SCAN)
  const cell = SCAN / ROWS
  const out = []
  for (const n of SCANNED) {
    const [row, col] = [Math.floor(n / ROWS), n % ROWS]
    const box = { x0: SCAN, y0: SCAN, x1: 0, y1: 0 }
    for (let y = Math.ceil(row * cell); y < (row + 1) * cell; y++)
      for (let x = Math.ceil(col * cell); x < (col + 1) * cell; x++)
        if (sheet.data[4 * (y * SCAN + x) + 3] > 127) {
          box.x0 = Math.min(box.x0, x)
          box.y0 = Math.min(box.y0, y)
          box.x1 = Math.max(box.x1, x)
          box.y1 = Math.max(box.y1, y)
        }
    const area = {
      left: box.x0,
      top: box.y0,
      width: box.x1 - box.x0 + 1,
      height: box.y1 - box.y0 + 1,
    }
    out.push({
      png: await sharp(sheet.data, { raw: sheet.info }).extract(area).png().toBuffer(),
      ...area,
    })
  }
  return out
}

/** How a painted leaf lies about a point: its long axis (radians), length and flatness. */
function lie(leaf, edge, cx, cy) {
  let [n, sx, sy, sxx, sxy, syy] = [0, 0, 0, 0, 0, 0]
  for (let y = Math.max(0, cy - WINDOW); y <= Math.min(edge - 1, cy + WINDOW); y++)
    for (let x = Math.max(0, cx - WINDOW); x <= Math.min(edge - 1, cx + WINDOW); x++)
      if (leaf[y * edge + x]) {
        n++
        sx += x
        sy += y
        sxx += x * x
        sxy += x * y
        syy += y * y
      }
  const [a, b, d] = [sxx / n - (sx / n) ** 2, sxy / n - (sx * sy) / n ** 2, syy / n - (sy / n) ** 2]
  // The spread of the painted pixels: its greater and lesser axes.
  const mid = (a + d) / 2
  const half = Math.hypot((a - d) / 2, b)
  return {
    angle: Math.atan2(2 * b, a - d) / 2,
    length: 4 * Math.sqrt(mid + half),
    flat: Math.sqrt(Math.max(mid - half, 0) / (mid + half)),
  }
}

/** Share of each quarter of a square RGBA image that is opaque, row by row. */
export function cover(data, edge) {
  const out = [0, 0, 0, 0]
  for (let y = 0; y < edge; y++)
    for (let x = 0; x < edge; x++)
      if (data[4 * (y * edge + x) + 3] > 127) out[(y < edge / 2 ? 0 : 2) + (x < edge / 2 ? 0 : 1)]++
  return out.map((n) => +(n / (edge * edge) / 0.25).toFixed(3))
}

/**
 * The atlas at `file` as a square RGBA PNG `size` pixels on a side, its painted leaves
 * replaced by scanned ones. `scratch` holds the scan. Logs the cover of each quarter
 * before and after: the cards must hide as much of the sky as they did.
 */
export async function releafed(file, scratch, size) {
  const original = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { data } = original
  const edge = original.info.width
  const opaque = (i) => data[4 * i + 3] > 127
  const red = (i) => opaque(i) && data[4 * i] > data[4 * i + 1] + RED
  const leaf = new Uint8Array(edge * edge)
  for (let i = 0; i < edge * edge; i++) leaf[i] = red(i) ? 1 : 0
  // Twigs stay as they are, but for the dark outline painted round each leaf: that is
  // twig-coloured and touches red, and a twig that touches a leaf is covered by it anyway.
  const twigs = Buffer.from(data)
  for (let y = 0; y < edge; y++)
    for (let x = 0; x < edge; x++) {
      let touches = leaf[y * edge + x]
      for (let dy = -REACH; dy <= REACH && !touches; dy++)
        for (let dx = -REACH; dx <= REACH && !touches; dx++)
          touches =
            leaf[
              Math.min(edge - 1, Math.max(0, y + dy)) * edge +
                Math.min(edge - 1, Math.max(0, x + dx))
            ]
      if (touches) twigs[4 * (y * edge + x) + 3] = 0
    }

  let seed = 27
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32
  // Middles for the new leaves: painted pixels in random order, none within SPACING of another.
  const painted = []
  for (let i = 0; i < edge * edge; i++) if (leaf[i]) painted.push(i)
  for (let i = painted.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[painted[i], painted[j]] = [painted[j], painted[i]]
  }
  const middles = []
  for (const i of painted) {
    const [x, y] = [i % edge, Math.floor(i / edge)]
    if (middles.every(([mx, my]) => Math.hypot(mx - x, my - y) >= SPACING)) middles.push([x, y])
  }

  const cut = await scans(scratch)
  const grow = size / edge
  const layers = []
  for (const [x, y] of middles) {
    const { angle, length, flat } = lie(leaf, edge, x, y)
    const scan = cut[CHANCE[Math.floor(random() * CHANCE.length)]]
    // A little longer than the painted leaf, so sprays stay full; a leaf seen edge-on
    // is narrowed as the painted one was, though never to a sliver.
    const tall = Math.round(Math.min(105, Math.max(52, length)) * 1.15 * grow)
    const wide = Math.round(
      ((tall * scan.width) / scan.height) * Math.min(1, Math.max(0.5, 1.6 * flat)),
    )
    const turn = (angle * 180) / Math.PI + 90 + (random() < 0.5 ? 180 : 0) + (random() - 0.5) * 40
    const turned = await sharp(scan.png)
      .resize(wide, tall, { fit: 'fill' })
      .rotate(turn, { background: '#0000' })
      // Sun and shade leaves differ.
      .modulate({ brightness: 0.9 + 0.2 * random() })
      .png()
      .toBuffer({ resolveWithObject: true })
    // A leaf stays inside its quarter of the atlas: a card shows one quarter, edge to edge.
    const place = (at, span) => {
      const from = Math.floor(at / (edge / 2)) * (size / 2)
      return Math.round(Math.min(from + size / 2 - span, Math.max(from, at * grow - span / 2)))
    }
    layers.push({
      input: turned.data,
      left: place(x, turned.info.width),
      top: place(y, turned.info.height),
    })
  }
  const base = await sharp(twigs, { raw: original.info }).resize(size, size).png().toBuffer()
  const made = await sharp(base).composite(layers).raw().toBuffer()
  console.log(
    `${SET}: ${layers.length} leaves; cover by quarter ${cover(data, edge)} -> ${cover(made, size)}`,
  )
  return sharp(await bled(made, size), { raw: { width: size, height: size, channels: 4 } })
    .png()
    .toBuffer()
}
