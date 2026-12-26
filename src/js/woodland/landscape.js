// The same height field, stands and flock as the WebGL scene. Limit CPU work
// by projecting only nearby terrain patches and camera-facing foliage.
import { heightAt, PERIOD } from '../grove/relief.js'
import { roadDistance, VERGE, WATER } from '../grove/shore.js'
import { HABITAT } from './habitat.js'
import { draw, treesNear } from './stand.js'
import { texture } from './raster.js'

const kinds = ['pine', 'aspen', 'spruce', 'cedar', 'maple']
const tile = 16

function patch(x, z, step) {
  const points = []
  for (let j = z; j <= z + tile; j += step)
    for (let i = x; i <= x + tile; i += step)
      points.push([i, Math.max(heightAt(i, j), WATER), j, i / PERIOD, j / PERIOD])
  return points
}

function scatter(x, z) {
  const plants = []
  for (let j = z; j < z + tile; j += 0.75)
    for (let i = x; i < x + tile; i += 0.75) {
      const u = i + draw(i * 4, j * 4, 50) * 0.75
      const v = j + draw(i * 4, j * 4, 51) * 0.75
      const y = heightAt(u, v)
      if (y < WATER - 0.22 || roadDistance(u, v) < VERGE) continue
      const r = draw(i * 4, j * 4, 52)
      const reed = y < WATER + 0.34
      const h = reed ? 0.55 + r * 0.8 : r < 0.18 ? 0.54 + r : 0.09 + r * 0.25
      plants.push({ x: u, y: y - 0.05, z: v, h, card: reed ? 7 : r < 0.18 ? 5 : 6 })
    }
  return plants
}

async function image(file) {
  const source = new Image()
  source.src = '/assets/woodland/' + file
  await source.decode()
  return source
}

export async function landscape({ vertex, triangle }) {
  const [atlas, surface, gravel] = await Promise.all(['cards.webp', 'surface.avif', 'gravel.webp'].map(image))
  const ground = texture(surface)
  ground.grain = Uint8Array.from(texture(gravel, 512, 512).pixels, pixel => pixel & 255)
  const cards = Array.from({ length: 16 }, (_, i) =>
    texture(atlas, 512, 512, (i % 4) * 512, Math.floor(i / 4) * 512, 512))
  const tiles = new Map()
  const tufts = new Map()
  let trees = []
  let last
  return function paint(camera) {
    const { x, z } = camera.position
    const cos = Math.cos(camera.rotation.y), sin = Math.sin(camera.rotation.y)
    const half = Math.atan(camera.aspect / Math.sqrt(3)) + Math.abs(camera.rotation.x)
    const limit = Math.cos(Math.min(Math.PI, half + 0.12))
    const visible = (u, v, r) => -(u - x) * sin - (v - z) * cos >= limit * Math.hypot(u - x, v - z) - r

    function card(u, y, v, h, width, index) {
      if (!visible(u, v, Math.abs(width) / 2)) return
      const scale = width / (2 * Math.max(0.03, Math.hypot(x - u, z - v)))
      const dx = (z - v) * scale, dz = (u - x) * scale
      const a = vertex(u - dx, y, v - dz, 0, 1)
      const b = vertex(u + dx, y, v + dz, 1, 1)
      const c = vertex(u + dx, y + h, v + dz, 1, 0)
      const d = vertex(u - dx, y + h, v - dz, 0, 0)
      triangle(a, b, c, cards[index])
      triangle(a, c, d, cards[index])
    }

    if (!last || Math.hypot(last.x - x, last.z - z) > 8) {
      last = { x, z }
      trees = []
      treesNear(x, z, 180, (tree, distance) => {
        trees.push({ ...tree, distance, y: heightAt(tree.x, tree.z) })
      })
      trees.sort((a, b) => a.distance - b.distance)
      if (tiles.size > 900) tiles.clear()
      if (tufts.size > 64) tufts.clear()
    }
    for (const tree of trees)
      card(tree.x, tree.y - 0.08, tree.z, tree.height, tree.height * (tree.lot < 0.5 ? -1 : 1), kinds.indexOf(tree.kind))

    for (const bird of HABITAT) {
      const angle = bird.turn - Math.atan2(x - bird.x, z - bird.z)
      const side = Math.round(Math.acos(Math.cos(angle)) * 3 / Math.PI)
      card(bird.x, bird.y, bird.z, 1, Math.sin(angle) > 0 ? 1.5 : -1.5, (bird.afloat || bird.calm ? 12 : 8) + side)
    }

    for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) {
      const u = (Math.floor(x / tile) + i) * tile, v = (Math.floor(z / tile) + j) * tile
      const distance = Math.hypot(u + 8 - x, v + 8 - z)
      if (distance > 184 || !visible(u + 8, v + 8, 16)) continue
      const step = distance < 34 ? 1 : distance < 66 ? 2 : 4
      const key = [u, v, step].join()
      if (!tiles.has(key)) tiles.set(key, patch(u, v, step))
      const row = tile / step + 1
      const points = tiles.get(key).map(p => vertex(...p))
      for (let k = row + 1; k < points.length; k++) {
        if (k % row === 0) continue
        triangle(points[k - row - 1], points[k - row], points[k - 1], ground)
        triangle(points[k], points[k - 1], points[k - row], ground)
      }
      if (distance > 34) continue
      if (!tufts.has(key)) tufts.set(key, scatter(u, v))
      for (const p of tufts.get(key))
        if ((p.x - x) ** 2 + (p.z - z) ** 2 < 22 ** 2)
          card(p.x, p.y, p.z, p.h, p.h * (p.card === 7 ? 1.5 : 2), p.card)
    }
  }
}
