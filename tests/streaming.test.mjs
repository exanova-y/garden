import assert from 'node:assert/strict'
import test from 'node:test'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { BufferGeometry, Group, MeshStandardMaterial, Scene } from 'three'
import grove from '../data/grove.js'
import { pin } from '../src/js/grove/bark.js'
import { Census } from '../src/js/woodland/census.js'
import { Sward } from '../src/js/woodland/sward.js'
import { Sunlight } from '../src/js/woodland/sunlight.js'
import { Umbra } from '../src/js/woodland/umbra.js'

const part = () => ({ geometry: new BufferGeometry(), material: new MeshStandardMaterial() })
const species = () => ({ shapes: [{ levels: [[part()], [part()]], trunk: 0.02 }], cards: [part()] })

test('Tools and Bookshelf arrive first and the completed piles match a single pass', () => {
  const { piles } = grove()
  const waiting = []
  // By place, not kind: which kinds load late changes with species.js HIDDEN.
  const { start } = piles.find(({ things }) => things.some(({ name }) => name === 'tools'))
  const first = pin(piles, { available: (tree) => Math.hypot(tree.x - start.x, tree.z - start.z) < 2, waiting })
  for (const name of ['tools', 'shelves']) assert.ok(first.some(({ item }) => item.name === name))
  assert.ok(waiting.length > 0)
  const order = (a, b) => a.item.name.localeCompare(b.item.name)
  assert.deepEqual([...first, ...pin(waiting)].sort(order), pin(piles).sort(order))
})

test('new trees and their shadows appear around a stationary visitor without replacing the landing', () => {
  const scene = new Scene()
  const eye = { x: -8.76, z: -11.49 }
  const kinds = { pine: species(), aspen: species() }
  const census = new Census(scene)
  const umbra = new Umbra(scene, kinds)
  const first = new Group()
  census.add(first, kinds)
  assert.ok(census.update(eye))
  umbra.root(eye)
  const pine = first.children[0]
  assert.ok(pine.count > 0)
  assert.equal(census.update(eye), false)
  const distant = census.distant
  assert.equal(distant.size, 2)
  const second = new Group()
  kinds.spruce = species() // a kind that is not hidden (species.js HIDDEN)
  census.add(second, { spruce: kinds.spruce })
  assert.ok(census.update(eye))
  umbra.root(eye)
  assert.ok(second.children[0].count > 0)
  assert.equal(distant.size, 3)
  assert.equal(first.children[0], pine)
  assert.equal(census.update(eye), false)
})

test('each foreground grass triangle is stored once and visible on both sides', async () => {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  const document = await io.read('src/assets/woodland/understory.glb')
  const tufts = document.getRoot().listMeshes().filter((mesh) => mesh.getName().startsWith('grass|'))
  assert.ok(tufts.length > 0)
  for (const tuft of tufts) {
    const [blade] = tuft.listPrimitives()
    assert.ok(blade.getMaterial().getDoubleSided())
    const index = blade.getIndices().getArray()
    const faces = new Set()
    for (let i = 0; i < index.length; i += 3) faces.add(index.slice(i, i + 3).sort().join())
    assert.equal(faces.size, index.length / 3)
  }
})

test('backlit grass and foxtails receive tree shadows without entering either shadow map', () => {
  const plants = new Group()
  const layers = ['grass', 'foxtail', 'turf']
  const kit = Object.fromEntries(layers.map((name) => [name, [{ height: 1, parts: [part()] }]]))
  const sward = new Sward(plants, kit)
  const sun = new Sunlight(new Scene())
  sun.include(plants, new Set())
  for (const name of layers) {
    const [mesh] = sward.kit[name][0].meshes
    assert.equal(Boolean(mesh.material.defines.BLADE), name === 'grass')
    assert.equal(Boolean(mesh.material.defines.FOXTAIL), name === 'foxtail')
    assert.ok(mesh.receiveShadow && !mesh.castShadow)
    for (const light of [sun.near, sun.wide]) assert.ok(!light.shadow.camera.layers.test(mesh.layers))
  }
})

function plants(lush, cache) {
  const kit = {}
  for (const layer of ['leaves', 'turf'])
    kit[layer] = [0.45, 0.6, 0.9].map((height) => ({ height, parts: [part()] }))
  return new Sward(new Scene(), kit, { lush, cache })
}

function active(attribute, count) {
  return Buffer.from(attribute.array.buffer, attribute.array.byteOffset, count * attribute.itemSize * 4)
}

test('wrapped placement caches exactly match fresh matrices, colours and fade distances', () => {
  const path = [[-8, -12], [-6, -10], [0, 0], [1, 3], [141, -117], [-8, -12]]
  for (const lush of [false, true]) {
    const cached = plants(lush, true)
    const fresh = plants(lush, false)
    assert.deepEqual(fresh.cache, {})
    const buffers = Object.values(cached.cache).flatMap((c) => Object.values(c).filter(ArrayBuffer.isView))
    assert.ok(buffers.reduce((sum, a) => sum + a.byteLength, 0) < 6 * 1024 ** 2)
    for (const [x, z] of path) {
      for (const layer of ['turf', 'leaves']) {
        cached.sow(layer, { x, z })
        fresh.sow(layer, { x, z })
        cached.kit[layer].forEach(({ meshes: [a] }, i) => {
          const b = fresh.kit[layer][i].meshes[0]
          assert.equal(a.count, b.count)
          for (const [left, right] of [
            [a.instanceMatrix, b.instanceMatrix],
            [a.instanceColor, b.instanceColor],
            [a.userData.vanish, b.userData.vanish],
          ]) assert.ok(active(left, a.count).equals(active(right, b.count)), layer)
        })
      }
    }
  }
})
