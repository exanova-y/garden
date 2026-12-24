// Fallen maple leaves for woodland-understory.mjs: patches of a dozen or so, made from the
// nine scans in src/assets/woodland/leaves/ (woodland-ground.mjs cuts those out).
import sharp from 'sharp'
import { stream } from './woodland-understory-grass.mjs'

const SCANS = new URL('../../src/assets/woodland/leaves/', import.meta.url).pathname
const TILE = 256 // pixels a side of one leaf; the map holds three by three
const OWN = 0.35 // share of the scan's own colour kept; the rest is given where it falls (litter.js)

/** The colour map: the nine leaves near grey, each evened to the same brightness. */
export async function leafMap() {
  const side = 3 * TILE
  const out = Buffer.alloc(side * side * 4)
  for (let n = 0; n < 9; n++) {
    const leaf = await sharp(`${SCANS}${n + 1}.webp`).resize(TILE, TILE).ensureAlpha().raw().toBuffer()
    const mean = [0, 0, 0]
    let covered = 0
    for (let i = 0; i < leaf.length; i += 4)
      if (leaf[i + 3] > 250) {
        for (let k = 0; k < 3; k++) mean[k] += leaf[i + k]
        covered++
      }
    for (let k = 0; k < 3; k++) mean[k] /= covered
    const light = (r, g, b) => 0.3 * r + 0.6 * g + 0.1 * b
    for (let i = 0; i < leaf.length; i += 4) {
      // Bare texels take the mean, so smaller mipmaps do not fade to the scan's white table.
      const rgb = leaf[i + 3] > 128 ? leaf.subarray(i, i + 3) : mean
      const at = 4 * (((Math.floor(n / 3) * TILE + Math.floor(i / 4 / TILE)) * side) + (n % 3) * TILE + ((i / 4) % TILE))
      const grey = light(...rgb) / light(...mean)
      for (let k = 0; k < 3; k++) {
        const own = rgb[k] / light(...mean)
        out[at + k] = Math.min(255, 185 * (grey * (1 - OWN) + own * OWN))
      }
      out[at + 3] = leaf[i + 3]
    }
  }
  return sharp(out, { raw: { width: side, height: side, channels: 4 } }).png().toBuffer()
}

/** A patch as a soup with its own normals: `count` leaves, each folded along its midrib. */
export function patch(seed, { count, spread, size }) {
  const random = stream(seed)
  const out = { position: [], normal: [], uv: [], index: [] }
  for (let n = 0; n < count; n++) {
    const [away, turn] = [random() * Math.PI * 2, random() * Math.PI * 2]
    const root = spread * Math.sqrt(random())
    const half = (size * (0.75 + 0.5 * random())) / 2
    const curl = half * (0.1 + 0.35 * random()) * (random() < 0.3 ? -1 : 1)
    const lift = 0.004 + 0.022 * (n / count) + Math.abs(curl) * 0.3
    const tip = (random() - 0.5) * 0.3
    const tile = Math.floor(random() * 9)
    const base = out.position.length / 3
    for (const v of [-1, 1])
      for (const u of [-1, 0, 1]) {
        const [x, z] = [u * half, v * half]
        out.position.push(
          root * Math.cos(away) + x * Math.cos(turn) - z * Math.sin(turn),
          Math.max(0.002, lift + (u ? curl : 0) + tip * z),
          root * Math.sin(away) + x * Math.sin(turn) + z * Math.cos(turn),
        )
        out.normal.push(0, 1, 0)
        out.uv.push(((tile % 3) + 0.5 + 0.49 * u) / 3, (Math.floor(tile / 3) + 0.5 + 0.49 * v) / 3)
      }
    for (const a of [base, base + 1]) out.index.push(a, a + 3, a + 1, a + 1, a + 3, a + 4)
  }
  return {
    position: Float32Array.from(out.position),
    normal: Float32Array.from(out.normal),
    uv: Float32Array.from(out.uv),
    index: Uint32Array.from(out.index),
  }
}
