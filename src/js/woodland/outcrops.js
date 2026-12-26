// Large stones share the small rocks' six scans, shadow passes and draw calls.
import { Object3D } from 'three'
import { heightAt } from '../grove/relief.js'
import { roadDistance, VERGE } from '../grove/shore.js'
import { cleared } from './homestead.js'
import { draw, treesNear } from './stand.js'

const REACH = 96
const CELL = 31
// Centres, heights before burial and strikes in radians. Leave the aspen
// trail, reading trees and the route to the ladder open.
const LEDGES = [
  [-1.1, -6.8, 1.32, 1.06],
  [8, 25, 2.25, 0.65],
]

/** Refresh the visible formations and their nearby footprints together. */
export function outcrops(eye, props, rocks) {
  rocks.length = 0
  const post = new Object3D()
  function ledge(x, z, size, strike) {
    if (Math.hypot(x - eye.x, z - eye.z) > REACH + 14) return
    const lot = (salt) => draw(Math.round(x * 10), Math.round(z * 10), salt)
    // A broken face, one lower shoulder and smaller fragments in the grass.
    for (const [i, along, across, scale] of [
      [0, 0, 0, 1], [1, 0.94, -0.2, 0.71], [2, -0.9, 0.1, 0.48],
      [3, 0.33, 0.72, 0.38], [4, -1.48, 0.34, 0.24],
    ]) {
      const a = size * along
      const b = size * across
      const px = x + a * Math.sin(strike) + b * Math.cos(strike)
      const pz = z + a * Math.cos(strike) - b * Math.sin(strike)
      const tall = size * scale * (0.94 + 0.32 * lot(i + 20))
      const radius = size * scale * (0.84 + lot(i + 5) * 0.34)
      if (heightAt(px, pz) < -1 || roadDistance(px, pz) < VERGE + radius || cleared(px, pz)) continue
      let occupied = false
      treesNear(px, pz, radius + 0.65, () => { occupied = true })
      if (occupied) continue
      const { meshes } = props[Math.floor(lot(i + 10) * props.length)]
      if (meshes.some((mesh) => mesh.count >= mesh.instanceMatrix.count)) continue
      const box = meshes[0].geometry.boundingBox
      const width = box ? Math.max(box.max.x, box.max.z) : 1
      post.scale.set(radius / width, tall, radius / width)
      post.position.set(px, heightAt(px, pz) - tall * (0.22 + 0.2 * lot(i + 25)), pz)
      post.rotation.set(0, strike + (lot(i + 15) - 0.5) * 2.4, 0)
      post.updateMatrix()
      for (const mesh of meshes) {
        mesh.userData.vanish.setX(mesh.count, REACH)
        mesh.setMatrixAt(mesh.count++, post.matrix)
      }
      if (tall > 0.82 && Math.hypot(px - eye.x, pz - eye.z) < 16)
        rocks.push({ x: px, z: pz, radius })
    }
  }
  for (const ledgeAt of LEDGES) ledge(...ledgeAt)
  const span = Math.ceil((REACH + 14) / CELL)
  const [cx, cz] = [Math.floor(eye.x / CELL), Math.floor(eye.z / CELL)]
  for (let ix = cx - span; ix <= cx + span; ix++)
    for (let iz = cz - span; iz <= cz + span; iz++) {
      const x = (ix + draw(ix, iz, 70)) * CELL
      const z = (iz + draw(ix, iz, 71)) * CELL
      if (Math.hypot(x, z) < 32 || heightAt(x, z) < 3) continue
      const rise = Math.hypot(heightAt(x + 3, z) - heightAt(x - 3, z), heightAt(x, z + 3) - heightAt(x, z - 3))
      if (draw(ix, iz, 72) < 0.04 + 0.22 * rise)
        ledge(x, z, 1.2 + 1.7 * draw(ix, iz, 73), Math.PI * draw(ix, iz, 74))
    }
}
