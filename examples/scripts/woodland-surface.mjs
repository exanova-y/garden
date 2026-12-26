// A colour texture of one period of the terrain for the software renderer.
import sharp from 'sharp'
import { heightAt, PERIOD } from '../../src/js/grove/relief.js'
import { roadDistance, VERGE, WATER } from '../../src/js/grove/shore.js'
import { HABITAT } from '../../src/js/woodland/habitat.js'
import { draw, treesNear } from '../../src/js/woodland/stand.js'
import { SUNWARD } from '../../src/js/woodland/sun.js'
import { age } from '../../src/js/woodland/tint.js'

const density = 8
const width = PERIOD * density
const data = Buffer.alloc(width * width * 3)
const shade = new Float32Array(width * width).fill(1)
const wrap = x => (x + width) % width
treesNear(0, 0, PERIOD, ({ x, z, height }) => {
  if (Math.max(Math.abs(x), Math.abs(z)) > PERIOD / 2) return
  const r = height * density * 0.24
  for (let j = -Math.ceil(r * 2); j <= r * 2; j++)
    for (let i = -Math.ceil(r); i <= r; i++) {
      const a = j * 0.5 + r
      const weight = 1 - (i * i + j * j / 4) / (r * r)
      if (weight < 0) continue
      const col = wrap(Math.round(x * density + i - a))
      const row = wrap(Math.round(z * density + j - 2 * a))
      shade[row * width + col] *= 1 - Math.sqrt(weight) * (0.34 + draw(i, j, 1) * 0.33)
    }
})

for (const { x, y, z } of HABITAT) {
  if (y > 0) continue
  for (let j = -9; j <= 5; j++) for (let i = -7; i <= 5; i++) {
    const index = wrap(Math.round(z * density + j)) * width + wrap(Math.round(x * density + i))
    const shadow = Math.exp(-((i + 1) ** 2 / 9 + (j + 2) ** 2 / 18))
    shade[index] *= 1 - 0.72 * shadow
  }
}

for (let i = 0; i < width * width; i++) {
  const x = (i % width) / density, z = Math.floor(i / width) / density
  const u = x > PERIOD / 2 ? x - PERIOD : x
  const v = z > PERIOD / 2 ? z - PERIOD : z
  const y = heightAt(u, v)
  const noise = draw(i, 0, 74) - 0.5
  const slope = y - heightAt(u + SUNWARD[0], v + SUNWARD[2])
  const light = (1 + slope * 0.8 + noise * 0.19) * shade[i]
  const path = Math.max(0, Math.min(1, 2 * (VERGE + 0.2 - roadDistance(u, v)) + noise * 0.45))
  const t = age(u, v)
  let color = [102 + 71 * t, 111 + 23 * t, 58 + 17 * t]
  const gravel = [197, 173, 139]
  color = color.map((c, k) => (c + path * (gravel[k] - c)) * light)
  if (y < WATER) {
    const wave = noise * 9 + 7 * Math.sin(v * 21 + 3 * Math.sin(u * 2))
    color = [85 + wave, 133 + wave, 150 + wave].map(c => c * shade[i])
  }
  for (let k = 0; k < 3; k++) data[i * 3 + k] = Math.min(255, color[k])
}
await sharp(data, { raw: { width, height: width, channels: 3 } })
  .avif({ quality: 42, effort: 4 }).toFile('src/assets/woodland/surface.avif')
