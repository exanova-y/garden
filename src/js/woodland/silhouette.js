// GPU Gems 3 §4.2, adapted to WebGL 2. A geometry shader would emit a strip only
// where the view grazes the bark. Here each low bark triangle gets a quad and
// the vertex shader collapses it when the triangle has no silhouette.
import {
  Box3,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Sphere,
  Vector3,
} from 'three'
import { clipBark, REACH, TOP } from './silhouette.glsl.js'
import { swaying } from './wind.js'

/** One quad per triangle, with all three corners available to every vertex. */
function fins(source) {
  const { position, normal, uv } = source.attributes
  const corners = []
  const index = source.index
  for (let i = 0; i < (index?.count ?? position.count); i += 3) {
    const a = index ? index.getX(i) : i
    const b = index ? index.getX(i + 1) : i + 1
    const c = index ? index.getX(i + 2) : i + 2
    if (Math.min(position.getY(a), position.getY(b), position.getY(c)) < TOP) corners.push(a, b, c)
  }
  const geometry = new InstancedBufferGeometry()
  // The quad's position attribute describes its corners, so cull by the actual bark.
  const bounds = new Box3()
  const point = new Vector3()
  for (const i of corners) bounds.expandByPoint(point.fromBufferAttribute(position, i))
  geometry.boundingSphere = bounds.expandByScalar(0.01).getBoundingSphere(new Sphere())
  geometry.instanceCount = corners.length / 3
  geometry.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], 3))
  geometry.setIndex([0, 1, 2, 2, 1, 3])
  for (const [name, attribute] of [
    ['point', position],
    ['axis', normal],
    ['coord', uv],
  ]) {
    for (let i = 0; i < 3; i++) {
      const size = attribute.itemSize
      const values = new Float32Array(geometry.instanceCount * size)
      for (let j = 0; j < geometry.instanceCount; j++) {
        const k = corners[3 * j + i]
        values[j * size] = attribute.getX(k)
        values[j * size + 1] = attribute.getY(k)
        if (size === 3) values[j * size + 2] = attribute.getZ(k)
      }
      geometry.setAttribute(name + i, new InstancedBufferAttribute(values, size))
    }
  }
  return geometry
}

function outline({ geometry, material }) {
  const bark = material.clone()
  bark.side = DoubleSide
  bark.alphaToCoverage = true
  bark.onBeforeCompile = (shader, renderer) => {
    clipBark.call(bark, shader, renderer)
    swaying(shader)
  }
  const mesh = new Mesh(fins(geometry), bark)
  mesh.name = 'bark silhouette'
  mesh.receiveShadow = true
  mesh.matrixAutoUpdate = false
  mesh.userData.skipDepth = true
  return mesh
}

/** Share a shape's buffers between trees. Keep only as many meshes as ever fit nearby. */
export class Silhouettes {
  constructor(scene) {
    this.scene = scene
    this.pools = new Map()
  }

  reset() {
    for (const pool of this.pools.values()) {
      for (const mesh of pool.meshes) mesh.visible = false
      pool.used = 0
    }
  }

  place(part, matrix, distance, stride) {
    // A tree can approach by up to a stride before the next census.
    if (
      distance > REACH + stride ||
      part.material.userData.leaf ||
      !part.material.map ||
      !part.geometry.attributes.uv
    )
      return
    if (!this.pools.has(part)) this.pools.set(part, { meshes: [], used: 0 })
    const pool = this.pools.get(part)
    const i = pool.used++
    if (!pool.meshes[i]) {
      const mesh = i === 0 ? outline(part) : pool.meshes[0].clone()
      pool.meshes.push(mesh)
      this.scene.add(mesh)
    }
    const mesh = pool.meshes[i]
    mesh.matrix.copy(matrix)
    mesh.matrixWorldNeedsUpdate = true
    mesh.visible = true
  }
}
