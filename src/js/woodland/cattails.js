// Cattail fans at the waterline. A local height map keeps their feet and reflections together.
import {
  BufferGeometry, DataTexture, DoubleSide, Float32BufferAttribute, LinearFilter,
  MeshStandardMaterial, RedFormat, Vector2,
} from 'three'
import { WATER } from '../grove/shore.js'
import { leafy } from './foliage.js'
import { draw, drift } from './stand.js'

export function bedCover(x, z) {
  const density = 0.7 * drift(x, z, 8, 312) + 0.3 * drift(x, z, 2.5, 313)
  return Math.min(1, Math.max(0, (density - 0.46) * 5))
}

const SIZE = 512
const SPAN = 64
const heights = new DataTexture(new Uint8Array(SIZE * SIZE), SIZE, SIZE, RedFormat)
heights.minFilter = heights.magFilter = LinearFilter
heights.needsUpdate = true
const origin = new Vector2()
export const reeds = { reeds: { value: heights }, bedOrigin: { value: origin }, bedSpan: { value: SPAN } }

// Each kind of plant is resown by itself, but they share the map: the last sowing of each.
const beds = new Map()

// Eight samples per metre. Repaint only when the plants are resown, on a world-fixed grid.
export function recordBeds(meshes, eye) {
  beds.set(meshes[0], meshes)
  origin.set(Math.round(eye.x) - SPAN / 2, Math.round(eye.z) - SPAN / 2)
  const data = heights.image.data
  data.fill(0)
  for (const mesh of [...beds.values()].flat()) {
    const m = mesh.instanceMatrix.array
    for (let i = 0; i < mesh.count * 16; i += 16) {
      const x = (m[i + 12] - origin.x) * SIZE / SPAN
      const z = (m[i + 14] - origin.y) * SIZE / SPAN
      const top = Math.min(255, (m[i + 13] + m[i + 5] - WATER) * 127.5)
      if (x < 3 || z < 3 || x >= SIZE - 3 || z >= SIZE - 3) continue
      for (let u = Math.floor(x) - 2; u <= x + 2; u++)
        for (let v = Math.floor(z) - 2; v <= z + 2; v++) {
          const fall = 1 - 0.18 * ((u + 0.5 - x) ** 2 + (v + 0.5 - z) ** 2)
          data[v * SIZE + u] = Math.max(data[v * SIZE + u], top * fall)
        }
    }
  }
  heights.needsUpdate = true
}

export const cattail = {
  density: 2, reach: 54, size: (cover) => 0.66 + 0.52 * cover, random: 0.37,
  salt: 310, cover: bedCover, low: WATER - 0.32, high: WATER + 0.12,
  bend: 0.33, sunk: 0.025, backlit: 0.28, planted: recordBeds,
  tinted: (x, z, lot) => [0.68 + 0.6 * lot, 0.76 + 0.32 * lot, 0.68 + 0.22 * lot],
}

function clump(seed) {
  const points = [], colours = [], faces = []
  const vertex = (x, y, z, rgb, light) => {
    points.push(x, y, z)
    for (const c of rgb) colours.push(c * light)
  }
  // Each strap twists along its length. Older, straw-coloured leaves arch outward.
  for (let i = 0; i < 24; i++) {
    const lot = (salt) => draw(seed, i, salt)
    const angle = i * 2.4
    const age = lot(1)
    const spread = 0.05 + 0.38 * age
    const height = (0.68 + lot(2) * 0.31) * (1 - 0.27 * age)
    const blade = [0.095 + 0.28 * age ** 3, 0.15 + 0.1 * age, 0.032 + 0.04 * age]
    for (let j = 0; j <= 5; j++) {
      const t = j / 5
      const out = 0.05 * age + spread * t ** 2
      const twist = angle + t * (lot(3) - 0.5) * 3
      const width = (0.005 + lot(4) * 0.005) * (1 - 0.98 * t ** 4)
      const y = height * t - age ** 3 * 0.32 * t ** 5
      const k = points.length / 3
      for (const side of [-width, width]) {
        vertex(out * Math.cos(angle) - side * Math.sin(twist), y,
          out * Math.sin(angle) + side * Math.cos(twist), blade, 0.19 + t * (side > 0 ? 1.1 : 0.78))
      }
      if (j) faces.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }

  // A slender stem through a rust-brown spike, with a bare tip above the seeds.
  for (let i = 0; i < seed; i++) {
    const x = draw(seed, i, 5) * 0.28 - 0.14
    const z = draw(seed, i, 6) * 0.24 - 0.12
    const tall = 1 - draw(seed, i, 7) * 0.16
    const straw = [0.2, 0.16, 0.06], rust = [0.041, 0.022, 0.012]
    for (const [y, radius, colour] of [
      [0, 0.004, straw], [0.795, 0.003, straw], [0.805, 0.008, rust],
      [0.932, 0.007, rust], [0.94, 0.002, rust], [1, 0.001, straw],
    ]) {
      const k = points.length / 3
      for (let j = 0; j < 6; j++) {
        const a = j * Math.PI / 3
        vertex(x * y + radius * Math.cos(a), y * tall, z * y + radius * Math.sin(a), colour, 0.4 + y)
        const p = k + j, q = k + (j + 1) % 6
        if (y) faces.push(p - 6, p, q, p - 6, q, q - 6)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  const material = leafy(new MeshStandardMaterial({ vertexColors: true, side: DoubleSide }))
  return { height: 1.45, parts: [{ geometry, material }] }
}

export const cattails = () => [0, 1, 2, 3].map(clump)
