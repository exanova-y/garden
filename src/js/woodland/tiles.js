// The cube's downward face. Seen from above, x grows to the right and z down.
import { field } from './cube.js'

export const size = 4096
export const across = 4
export const tiles = Array.from({ length: across ** 2 }, (_, i) => ({
  col: i % across, row: Math.floor(i / across), file: 'ground-' + i + '.webp',
}))

/** Reject a tile if all four corners are outside the same side of the view.
 * The small overestimate at the corners avoids gaps as the eye turns. */
export function inView({ yaw, pitch }, aspect) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw)
  const sp = Math.sin(pitch), cp = Math.cos(pitch)
  const height = Math.tan(field / 2)
  const width = height * aspect
  return tiles.filter(({ col, row }) => {
    let outside = 15
    for (let i = 0; i < 4; i++) {
      const x = 2 * (col + (i & 1)) / across - 1
      const z = 2 * (row + (i >> 1)) / across - 1
      const back = x * sy + z * cy
      const depth = -sp - cp * back
      const right = x * cy - z * sy
      const up = sp * back - cp
      let mask = 0
      if (right > depth * width) mask |= 1
      if (-right > depth * width) mask |= 2
      if (up > depth * height) mask |= 4
      if (-up > depth * height) mask |= 8
      outside &= mask
    }
    return outside === 0
  })
}

// Retain one small ground image underneath. The larger tiles can be discarded
// individually when out of view, without leaving holes or holding a 64 MiB map.
export function groundTiles(face, base) {
  const visible = new Map()
  let timer
  return (view, aspect) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const needed = new Set(inView(view, aspect))
      for (const [tile, image] of visible) {
        if (needed.has(tile)) continue
        image.remove()
        visible.delete(tile)
      }
      for (const tile of needed) {
        if (visible.has(tile)) continue
        const image = new Image()
        visible.set(tile, image)
        image.alt = ''
        image.src = base + tile.file
        image.className = 'ground-tile'
        const span = 100 / across
        Object.assign(image.style, {
          top: tile.row * span + '%', left: tile.col * span + '%',
          width: span + '%', height: span + '%',
        })
        image.decode().then(() => {
          if (visible.get(tile) === image) face.append(image)
        }).catch(() => {
          if (visible.get(tile) === image) visible.delete(tile)
        })
      }
    }, 120)
  }
}
