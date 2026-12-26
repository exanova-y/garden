import * as THREE from 'three'
import { heightAt } from '../grove/relief.js'
import { readable } from '../grove/reader.js'
import { sheetTexture } from '../grove/sheet.js'
import { texture } from './raster.js'
import { startingView } from './vantage.js'

// Convert each model once. Only positions need to be projected again while walking.
export function objects(root, { vertex, triangle }) {
  const batches = []
  const textures = new Map()
  root.updateMatrixWorld(true)
  root.traverse(mesh => {
    if (!mesh.isMesh) return
    const { geometry, material } = mesh
    const image = material.map?.image
    if (!image) return
    if (!textures.has(image)) {
      const width = Math.min(image.width, 1024)
      textures.set(image, texture(image, width, Math.round(image.height * width / image.width)))
    }
    const { position, uv } = geometry.attributes
    const vertices = Array.from({ length: position.count }, (_, i) => {
      const p = new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
      const v = uv.getY(i)
      return [p.x, p.y, p.z, uv.getX(i), material.map.flipY ? 1 - v : v]
    })
    geometry.computeBoundingSphere()
    const bounds = geometry.boundingSphere.clone().applyMatrix4(mesh.matrixWorld)
    batches.push({ vertices, indices: geometry.index.array, map: textures.get(image), bounds })
  })
  const frustum = new THREE.Frustum()
  const matrix = new THREE.Matrix4()
  return camera => {
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const { vertices, indices, map, bounds } of batches) {
      if (!frustum.intersectsSphere(bounds)) continue
      const points = vertices.map(p => vertex(...p))
      for (let i = 0; i < indices.length; i += 3)
        triangle(points[indices[i]], points[indices[i + 1]], points[indices[i + 2]], map)
    }
  }
}

// Panorama measurements are relative to the original eye, even on a lake start.
export async function papers() {
  const [sheets, grove] = await Promise.all(['/assets/woodland/panorama/sheets.json', '/grove.json']
    .map(url => fetch(url).then(r => r.json())))
  const items = grove.piles.flatMap(pile => pile.things)
  const root = new THREE.Group()
  const { x, z } = startingView({})(1)
  root.position.set(x, heightAt(x, z) + 1.7, z)
  for (const { name, points, indices } of sheets) {
    const item = items.find(each => each.name === name)
    if (!item) continue
    const geometry = new THREE.BufferGeometry()
    const coords = points.flatMap(([x, y, z]) => [x, y, z])
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(points.flatMap(p => [p[3], 1 - p[4]]), 2))
    geometry.setIndex(indices)
    const map = sheetTexture(THREE, item)
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }))
    mesh.userData.item = item
    root.add(mesh)
  }
  root.linkAt = ray => {
    const hit = ray.intersectObjects(root.children)[0]
    if (!hit) return
    const { x, y } = hit.uv
    return hit.object.material.map.userData.links.find(link =>
      x >= link.left && x <= link.right && 1 - y >= link.top && 1 - y <= link.bottom)?.href
  }
  readable(root, root.children)
  return root
}
