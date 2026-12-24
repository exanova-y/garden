import assert from 'node:assert/strict'
import test from 'node:test'
import { BufferGeometry, Float32BufferAttribute, Matrix4, MeshStandardMaterial, Scene, Texture } from 'three'
import { Silhouettes } from '../src/js/woodland/silhouette.js'
import { falloff, falloffGlsl } from '../src/js/woodland/falloff.js'
import { REACH } from '../src/js/woodland/silhouette.glsl.js'

function bark() {
  const geometry = new BufferGeometry()
  const positions = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 1, 1]
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute(
    'normal',
    new Float32BufferAttribute(
      positions.map(() => 1),
      3,
    ),
  )
  geometry.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1, 0, 0], 2))
  geometry.setIndex([2, 0, 1, 2, 3, 4])
  return { geometry, material: new MeshStandardMaterial({ map: new Texture() }) }
}

test('only nearby textured bark contributes low triangles, in the original index order', () => {
  const scene = new Scene()
  const fins = new Silhouettes(scene)
  const part = bark()
  const matrix = new Matrix4()
  fins.place(part, matrix, REACH + 4.01, 4)
  part.material.userData.leaf = true
  fins.place(part, matrix, 0, 4)
  assert.equal(scene.children.length, 0)
  part.material.userData.leaf = false
  fins.place(part, matrix, REACH + 4, 4)
  const [mesh] = scene.children
  assert.equal(mesh.geometry.instanceCount, 1)
  assert.deepEqual([...mesh.geometry.attributes.point0.array], [0, 1, 0])
  assert.deepEqual([...mesh.geometry.attributes.coord2.array], [1, 0])
  assert.equal(mesh.castShadow, false)
  assert.equal(mesh.receiveShadow, true)
  assert.equal(mesh.userData.skipDepth, true)
  assert.notEqual(mesh.material, part.material)
  assert.equal(mesh.material.map, part.material.map)
})

test('trees share their fin buffers and unused meshes disappear at the next census', () => {
  const scene = new Scene()
  const fins = new Silhouettes(scene)
  const part = bark()
  const matrix = new Matrix4()
  fins.place(part, matrix, 0, 4)
  fins.place(part, matrix.makeTranslation(4, 0, 0), 4, 4)
  const [a, b] = scene.children
  assert.equal(a.geometry, b.geometry)
  assert.equal(a.material, b.material)
  assert.equal(a.matrix.elements[12], 0)
  assert.equal(b.matrix.elements[12], 4)
  fins.reset()
  fins.place(part, matrix.makeTranslation(9, 0, 0), 2, 4)
  assert.equal(scene.children.length, 2)
  assert.equal(a.matrix.elements[12], 9)
  assert.ok(a.visible && !b.visible)
})

test('fins are whole near by, narrow in a straight line, and are gone at their reach', () => {
  assert.equal(falloff(0, REACH), 1)
  assert.equal(falloff(0.5 * REACH, REACH), 1)
  const [a, b, c] = [0.6, 0.7, 0.8].map((share) => falloff(share * REACH, REACH))
  assert.ok(a > b && b > c && Math.abs(a - b - (b - c)) < 1e-9)
  assert.equal(falloff(REACH, REACH), 0)
  assert.equal(falloff(2 * REACH, REACH), 0)
  assert.equal(falloffGlsl('range', 10), 'clamp((10.000 - (range)) / 4.500, 0.0, 1.0)')
})
