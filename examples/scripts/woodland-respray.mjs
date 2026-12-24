// A conifer spray assembled from photographed twigs, for a needle card whose own map
// is painted: Poly Haven "fir_tree_01" (CC0) ships a sheet of fir twigs with a
// cut-out, and fir is the nearest free match to spruce. Nothing here is drawn.
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { bled, cutOut } from './woodland-leaves.mjs'
import { cover } from './woodland-releaf.mjs'

const MODEL = 'fir_tree_01'
const SHEET = 2048 // pixels: the twig sheet's edge
/** The sheet's twigs lie above this share of its height; below is a bare branch. */
const TWIGS = 0.7
/** And to the right of this share of its width; left of it is a strip of bark. */
const EDGE = 0.08
/** Sheet pixels: anything smaller is a stray needle, not a twig. */
const LEAST = 15000
/**
 * The spray, as the card frames it: the stem enters at the image's bottom left corner
 * and runs to the top right, twigs leaving it to either side. Each twig: how far along
 * the stem it starts and how long it is (shares of the image's edge), the angle it
 * leaves at (degrees, clockwise from the stem), and which of the sheet's twigs it is
 * (0 the largest).
 */
const STEM = { from: [0.03, 0.97], angle: -46 }
const SPRAY = [
  { along: 0.0, length: 0.58, turn: 0, twig: 0 },
  { along: 0.5, length: 0.52, turn: 0, twig: 1 },
  { along: 0.18, length: 0.46, turn: 42, twig: 1 },
  { along: 0.2, length: 0.45, turn: -42, twig: 0 },
  { along: 0.46, length: 0.38, turn: 40, twig: 2 },
  { along: 0.48, length: 0.36, turn: -40, twig: 3 },
]

/** A file fetched once into `dir`. No personal details are sent. */
async function fetched(dir, kind, type) {
  const file = join(dir, `${MODEL}_${kind}.${type}`)
  if (existsSync(file)) return file
  const url = `https://dl.polyhaven.org/file/ph-assets/Models/${type}/2k/${MODEL}/${MODEL}_twig_${kind}_2k.${type}`
  const response = await fetch(url, { headers: { 'user-agent': 'asset-fetch/1.0' } })
  if (!response.ok) throw new Error(`${response.status} ${url}`)
  await writeFile(file, Buffer.from(await response.arrayBuffer()))
  return file
}

/**
 * The sheet's twigs, largest first: each an RGBA PNG cropped to its outline, standing
 * on its cut end, with `foot` the cut end's place along the PNG's bottom edge.
 */
async function twigs(dir) {
  const sheet = await cutOut(
    await fetched(dir, 'diff', 'jpg'),
    await fetched(dir, 'alpha', 'png'),
    SHEET,
  )
  const solid = (x, y) => sheet.data[4 * (y * SHEET + x) + 3] > 127
  const seen = new Uint8Array(SHEET * SHEET)
  const found = []
  for (let y = 0; y < TWIGS * SHEET; y++)
    for (let x = 0; x < SHEET; x++) {
      if (seen[y * SHEET + x] || !solid(x, y)) continue
      // Flood from this pixel: one twig is one connected patch of the cut-out.
      const box = { x0: x, y0: y, x1: x, y1: y, area: 0 }
      const stack = [[x, y]]
      seen[y * SHEET + x] = 1
      while (stack.length) {
        const [px, py] = stack.pop()
        box.area++
        box.x0 = Math.min(box.x0, px)
        box.x1 = Math.max(box.x1, px)
        box.y0 = Math.min(box.y0, py)
        box.y1 = Math.max(box.y1, py)
        for (const [qx, qy] of [
          [px + 1, py],
          [px - 1, py],
          [px, py + 1],
          [px, py - 1],
        ])
          if (
            qx >= 0 &&
            qx < SHEET &&
            qy >= 0 &&
            qy < SHEET &&
            !seen[qy * SHEET + qx] &&
            solid(qx, qy)
          ) {
            seen[qy * SHEET + qx] = 1
            stack.push([qx, qy])
          }
      }
      // A twig is a loose patch wholly inside the twigs' part of the sheet; the strips of
      // bark beside and below them are solid blocks that reach out of it.
      const loose = box.area < 0.5 * (box.x1 - box.x0 + 1) * (box.y1 - box.y0 + 1)
      if (box.area >= LEAST && loose && box.x0 > EDGE * SHEET && box.y1 < TWIGS * SHEET)
        found.push(box)
    }
  found.sort((a, b) => b.area - a.area)
  return Promise.all(
    found.map(async (box) => {
      const area = {
        left: box.x0,
        top: box.y0,
        width: box.x1 - box.x0 + 1,
        height: box.y1 - box.y0 + 1,
      }
      // The cut end: the middle of what is solid in the twig's lowest rows.
      let [sum, n] = [0, 0]
      for (let y = box.y1 - 8; y <= box.y1; y++)
        for (let x = box.x0; x <= box.x1; x++)
          if (solid(x, y)) {
            sum += x - box.x0
            n++
          }
      const png = await sharp(sheet.data, { raw: sheet.info }).extract(area).png().toBuffer()
      return { png, ...area, foot: sum / n }
    }),
  )
}

/**
 * A square RGBA PNG `size` pixels a side holding the spray, in place of the painted
 * map at `file`. Logs both maps' cover: the cards must hide as much sky as they did.
 */
export async function resprayed(file, scratch, size) {
  const sheet = await twigs(scratch)
  const radians = (degrees) => (degrees * Math.PI) / 180
  const layers = []
  for (const { along, length, turn, twig } of SPRAY) {
    const from = sheet[twig % sheet.length]
    const scale = (length * size) / from.height
    const [wide, tall] = [Math.round(from.width * scale), Math.round(from.height * scale)]
    // A twig stands upright in the sheet, so it is turned a quarter more than its heading.
    const heading = STEM.angle + turn
    const turned = await sharp(from.png)
      .resize(wide, tall, { fit: 'fill' })
      .rotate(heading + 90, { background: '#0000' })
      .png()
      .toBuffer({ resolveWithObject: true })
    // Where the cut end lands after the turn, measured from the turned image's middle.
    const [dx, dy] = [from.foot * scale - wide / 2, tall / 2]
    const [cos, sin] = [Math.cos(radians(heading + 90)), Math.sin(radians(heading + 90))]
    const foot = [dx * cos - dy * sin, dx * sin + dy * cos]
    const start = [
      (STEM.from[0] + along * Math.cos(radians(STEM.angle))) * size,
      (STEM.from[1] + along * Math.sin(radians(STEM.angle))) * size,
    ]
    const [left, top] = [0, 1].map((k) =>
      Math.round(size + start[k] - [turned.info.width, turned.info.height][k] / 2 - foot[k]),
    )
    // Later twigs go underneath: the stem's own twigs stay on top where they cross.
    layers.unshift({ input: turned.data, left, top })
  }
  // Laid out on a canvas with a margin all round, since a twig may overhang the card,
  // then the card is cut from its middle.
  const blank = { width: 3 * size, height: 3 * size, channels: 4, background: '#0000' }
  const canvas = await sharp({ create: blank }).composite(layers).png().toBuffer()
  const card = { left: size, top: size, width: size, height: size }
  const made = await sharp(canvas).extract(card).raw().toBuffer()
  const old = await sharp(file).resize(size, size).ensureAlpha().raw().toBuffer()
  const whole = (data) => +(cover(data, size).reduce((a, b) => a + b) / 4).toFixed(3)
  console.log(`${MODEL} twigs: cover ${whole(old)} -> ${whole(made)}`)
  return sharp(await bled(made, size), { raw: { width: size, height: size, channels: 4 } })
    .png()
    .toBuffer()
}
