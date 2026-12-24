// Builds the forest floor: the height map (src/js/grove/heightmap.js), and the dirt and
// fallen leaves in src/assets/woodland/.
//
//   node examples/scripts/woodland-ground.mjs [folder]
//
// The height map is read from originals/heightmap.png, a grey picture that can be painted
// on: 128 is level, 0 deepest, 255 highest, one pixel per 3 m. Without that file a new one
// is drawn from noise. With no folder only the height map is built. <folder> holds the downloads, all CC0: from https://polyhaven.com/a/forest_ground_06
// forest_ground_06_diff_2k.jpg and forest_ground_06_nor_gl_2k.jpg, and from
// https://ambientcg.com/view?id=LeafSet027 LeafSet027_1K-JPG_Color.jpg and _Opacity.jpg.
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

const OUT = new URL('../../src/assets/woodland/', import.meta.url).pathname
const PICTURE = new URL('../../originals/heightmap.png', import.meta.url).pathname
const MODULE = new URL('../../src/js/grove/heightmap.js', import.meta.url).pathname
const SIDE = 128 // cells of the height map on a side; it repeats past them
// Waves per side of the map, and each octave's share of the height.
const OCTAVES = [[4, 1], [9, 0.45], [19, 0.12]]

const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10)

/** A repeatable number in [-1, 1) for a lattice point. */
function lot(x, y, salt) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(salt + 1, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1103515245)
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 31 - 1
}

/** Value noise whose lattice wraps, so the map's opposite edges meet. */
function noise(u, v, waves) {
  const [x, y] = [u * waves, v * waves]
  const [ix, iy] = [Math.floor(x), Math.floor(y)]
  const [fx, fy] = [smooth(x - ix), smooth(y - iy)]
  const at = (i, j) => lot((ix + i) % waves, (iy + j) % waves, waves)
  const mix = (a, b, t) => a + (b - a) * t
  return mix(mix(at(0, 0), at(1, 0), fx), mix(at(0, 1), at(1, 1), fx), fy)
}

async function draw() {
  const land = Float64Array.from({ length: SIDE * SIDE }, (_, i) => {
    const [u, v] = [(i % SIDE) / SIDE, Math.floor(i / SIDE) / SIDE]
    return OCTAVES.reduce((sum, [waves, share]) => sum + share * noise(u, v, waves), 0)
  })
  const mean = land.reduce((a, b) => a + b) / land.length
  const reach = land.reduce((most, h) => Math.max(most, Math.abs(h - mean)), 0)
  const grey = Uint8Array.from(land, (h) => 128 + Math.round(((h - mean) / reach) * 127))
  await sharp(grey, { raw: { width: SIDE, height: SIDE, channels: 1 } })
    .png()
    .toFile(PICTURE)
}

/** The picture as a module, so heightAt answers at once, in the browser and in tests. */
async function heightmap() {
  if (!existsSync(PICTURE)) await draw()
  const { data, info } = await sharp(PICTURE).extractChannel(0).raw().toBuffer({ resolveWithObject: true })
  if (info.width !== info.height) throw new Error('heightmap.png must be square')
  await writeFile(
    MODULE,
    `// Built by examples/scripts/woodland-ground.mjs from originals/heightmap.png: one byte
// per cell, row by row, 128 level. Edit the picture, not this file.
export const SIDE = ${info.width};
export const GREY = Uint8Array.from(atob("${data.toString('base64')}"), c => c.charCodeAt(0));
`,
  )
}

async function dirt(folder) {
  const scan = (map) => sharp(join(folder, `forest_ground_06_${map}_2k.jpg`))
  await scan('diff').webp({ quality: 72 }).toFile(join(OUT, 'dirt.webp'))
  await scan('nor_gl').resize(1024).webp({ quality: 80 }).toFile(join(OUT, 'dirt-normal.webp'))
}

/** The scan shows nine leaves, three by three; each becomes a square picture. */
async function leaves(folder) {
  await mkdir(join(OUT, 'leaves'), { recursive: true })
  const scan = (map) => join(folder, `LeafSet027_1K-JPG_${map}.jpg`)
  const { width } = await sharp(scan('Color')).metadata()
  const side = Math.floor(width / 3)
  for (let i = 0; i < 9; i++) {
    const cell = { left: (i % 3) * side, top: Math.floor(i / 3) * side, width: side, height: side }
    const alpha = await sharp(scan('Opacity')).extract(cell).extractChannel(0).raw().toBuffer()
    // One step at a time: in one pipeline sharp reorders these and loses the outline.
    const colour = await sharp(scan('Color')).extract(cell).removeAlpha().png().toBuffer()
    const leaf = await sharp(colour)
      .joinChannel(alpha, { raw: { width: side, height: side, channels: 1 } })
      .png()
      .toBuffer()
    await sharp(leaf)
      .resize(256)
      .webp({ quality: 82 })
      .toFile(join(OUT, 'leaves', `${i + 1}.webp`))
  }
}

const folder = process.argv[2]
await heightmap()
if (folder) await Promise.all([dirt(folder), leaves(folder)])
