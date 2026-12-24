// Writes src/assets/woodland/sky.webp for haze.js, after GPU Gems 2, chapter 1 (1.6.1, "Sky
// Dome Blooming"): a photographed sky and, below it in the same picture, where it glows (red)
// and where it is sky at all and not the trees it was taken among (green). (The chapter keeps
// the glow in alpha, but WebP throws away the colour of what is fully transparent.)
// The sky is Poly Haven's "Limpopo Golf Course" (CC0), fetched here; it is turned and
// stretched so that its sun stands where the woodland's does (sunlight.js).
//   node examples/scripts/woodland-sky.mjs [scratch]
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { TOWARD } from '../../src/js/woodland/sunlight.js'

const [scratch = join(tmpdir(), 'woodland-sky')] = process.argv.slice(2)
const ASSET = 'limpopo_golf_course'
const SIZE = [4096, 1024] // of each: the upper half of the sphere, sun in the middle column, zenith in the top row
// Stops above the sky's median brightness at which glow begins and is full: bright cloud and the sun's glare.
const GLOW = [1.2, 4.5]
const DEGREE = Math.round(SIZE[1] / 90) // rows, near enough
// The photograph shows from this far above whatever stands on its horizon within the window to
// either side, and comes in over this many degrees.
const CLEAR = { above: 1.5, over: 12, window: 15 }

async function fetched(url, name) {
  const file = join(scratch, name)
  if (!existsSync(file)) {
    const answer = await fetch(url, {
      headers: { 'user-agent': 'asset-fetch/1.0' },
    })
    if (!answer.ok) throw new Error(`${url}: ${answer.status}`)
    await writeFile(file, Buffer.from(await answer.arrayBuffer()))
  }
  return file
}

/** A Radiance .hdr picture's brightness: `{ width, height, light }`, light a Float32Array. */
function radiance(bytes) {
  let at = bytes.indexOf('\n\n') + 2
  const end = bytes.indexOf('\n', at)
  const [, height, width] = bytes
    .subarray(at, end)
    .toString()
    .match(/-Y (\d+) \+X (\d+)/)
    .map(Number)
  at = end + 1
  const light = new Float32Array(width * height)
  const row = new Uint8Array(width * 4)
  for (let y = 0; y < height; y++) {
    at += 4 // each row begins 2, 2, and its width
    for (let channel = 0; channel < 4; channel++)
      for (let x = 0; x < width;) {
        let count = bytes[at++]
        if (count > 128) for (count -= 128, at++; count--; x++) row[x * 4 + channel] = bytes[at - 1]
        else for (; count--; x++) row[x * 4 + channel] = bytes[at++]
      }
    for (let x = 0; x < width; x++) {
      const scale = 2 ** (row[x * 4 + 3] - 136)
      light[y * width + x] = (0.2126 * row[x * 4] + 0.7152 * row[x * 4 + 1] + 0.0722 * row[x * 4 + 2]) * scale
    }
  }
  return { width, height, light }
}

await mkdir(scratch, { recursive: true })
const files = await (
  await fetch(`https://api.polyhaven.com/files/${ASSET}`, {
    headers: { 'user-agent': 'asset-fetch/1.0' },
  })
).json()
const bright = radiance(await readFile(await fetched(files.hdri['1k'].hdr.url, `${ASSET}.hdr`)))
const seen = await sharp(await fetched(files.tonemapped.url, `${ASSET}.jpg`), {
  limitInputPixels: false,
})
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })

// The sun: the middle of the brightest thousandth of the sky.
const order = [...bright.light.keys()]
  .filter((i) => i < bright.light.length / 2)
  .sort((a, b) => bright.light[b] - bright.light[a])
const top = order.slice(0, Math.ceil(order.length / 1000))
const mean = (of) => top.reduce((sum, i) => sum + of(i), 0) / top.length
const sun = {
  // Round the circle its columns are averaged as directions, in case it straddles the seam.
  turn: Math.atan2(
    mean((i) => Math.sin(((i % bright.width) / bright.width) * 2 * Math.PI)),
    mean((i) => Math.cos(((i % bright.width) / bright.width) * 2 * Math.PI)),
  ),
  rise: (0.5 - mean((i) => Math.floor(i / bright.width) + 0.5) / bright.height) * Math.PI,
}
const median = bright.light[order[order.length >> 1]]
const ours = Math.asin(TOWARD.y)
console.log(
  `its sun stands ${((sun.rise * 180) / Math.PI).toFixed(1)}° up; ours ${((ours * 180) / Math.PI).toFixed(1)}°`,
)

const [width, height] = SIZE
const out = Buffer.alloc(width * height * 2 * 3)
const bilinear = (data, w, h, channels, u, v, k) => {
  const [x, y] = [u * w - 0.5, Math.min(h - 1, Math.max(0, v * h - 0.5))]
  const [x0, y0] = [Math.floor(x), Math.floor(y)]
  const [fx, fy] = [x - x0, y - y0]
  const at = (i, j) => data[(Math.min(h - 1, y0 + j) * w + ((x0 + i + w) % w)) * channels + k]
  return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy
}
const smooth = (t) => Math.min(1, Math.max(0, t)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, t)))
for (let j = 0; j < height; j++) {
  const rise = (1 - (j + 0.5) / height) * (Math.PI / 2)
  // Stretched below the sun and squeezed above it, or the other way, so that the suns agree.
  const theirs =
    rise <= ours
      ? (rise * sun.rise) / ours
      : sun.rise + ((rise - ours) * (Math.PI / 2 - sun.rise)) / (Math.PI / 2 - ours)
  const v = 0.5 - theirs / Math.PI
  for (let i = 0; i < width; i++) {
    const u = (((sun.turn / (2 * Math.PI) + (i + 0.5) / width - 0.5) % 1) + 1) % 1
    const o = (j * width + i) * 3
    for (let k = 0; k < 3; k++)
      out[o + k] = bilinear(seen.data, seen.info.width, seen.info.height, 3, u, v, k)
    const stops = Math.log2(
      Math.max(1e-6, bilinear(bright.light, bright.width, bright.height, 1, u, v, 0)) / median,
    )
    const glow = Math.min(1, Math.max(0, (stops - GLOW[0]) / (GLOW[1] - GLOW[0])))
    out[o + width * height * 3] = 255 * smooth(glow)
  }
}
// The highest thing that is not sky in each column: darker than cloud, or greener than it is
// blue and no brighter than a leaf (the sun's glare is yellow too).
const line = Float32Array.from({ length: width }, (_, i) => {
  let top = height
  for (let j = Math.floor(height / 2); j < height; j++) {
    const [r, g, b] = out.subarray((j * width + i) * 3)
    const light = (r + 2 * g + b) / 4
    if (light < 105 || (g > b + 6 && light < 170)) {
      top = j
      break
    }
  }
  return height - top
})
// A smooth line over the highest of them within a wide window, so that no tree's own outline
// shows in the sky; below it the painted sky (haze.js) carries on.
const wide = Math.round(CLEAR.window * DEGREE)
const taller = line.map((_, i) =>
  Math.max(...Array.from({ length: 2 * wide + 1 }, (_, k) => line[(i + k - wide + width) % width])),
)
let sum = 0
for (let k = -wide; k <= wide; k++) sum += taller[(k + width) % width]
for (let i = 0; i < width; i++) {
  const from = sum / (2 * wide + 1) + CLEAR.above * DEGREE
  for (let j = 0; j < height; j++)
    out[(j * width + i) * 3 + width * height * 3 + 1] =
      255 * smooth((height - j - from) / (CLEAR.over * DEGREE))
  sum += taller[(i + wide + 1) % width] - taller[(i - wide + width) % width]
}
const file = new URL('../../src/assets/woodland/sky.webp', import.meta.url).pathname
await sharp(out, { raw: { width, height: 2 * height, channels: 3 } })
  .webp({ quality: 82 })
  .toFile(file)
console.log(`sky.webp: ${((await readFile(file)).length / 1e6).toFixed(2)} MB`)
