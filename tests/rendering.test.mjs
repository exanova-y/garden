import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { Vector3 } from 'three'
import { motion } from '../src/js/grove/motion.js'
import { heightAt } from '../src/js/grove/relief.js'
import { BANDS } from '../src/js/woodland/bands.js'
import { covers, plates } from '../src/js/woodland/panorama.js'
import { Sunlight } from '../src/js/woodland/sunlight.js'
import { N, placed } from '../src/js/woodland/rings.js'
import { LEVELS, Terrain } from '../src/js/woodland/terrain.js'
import { wind, windblown } from '../src/js/woodland/wind.js'

const eyes = [0, 0.99, 1, 2.5, 3, -1, -7.3, 190, 30001.5, -94527]

test('the three levels cover the ground out to the fog exactly once, wherever the eye is', () => {
  const scene = new THREE.Scene()
  const ground = new Terrain(scene, new THREE.MeshStandardMaterial())
  const reach = BANDS.at(-1)
  for (const [n, x] of eyes.entries()) {
    const z = eyes[(n * 3 + 1) % eyes.length]
    ground.follow({ x, z })
    const [left, back] = [Math.floor(x) - 512, Math.floor(z) - 512]
    const covered = new Uint8Array(1024 * 1024) // square metres round the eye
    for (const { size, meshes } of ground.levels)
      for (const mesh of meshes) {
        const at = mesh.geometry.attributes.position
        const index = mesh.geometry.index.array
        for (let i = 0; i < index.length; i += 6) {
          const xs = [0, 1, 2].map((k) => at.getX(index[i + k]))
          const zs = [0, 1, 2].map((k) => at.getZ(index[i + k]))
          if (Math.min(...xs) === Math.max(...xs) || Math.min(...zs) === Math.max(...zs)) continue // the hem
          const [cx, cz] = [mesh.position.x + size * Math.min(...xs) - left, mesh.position.z + size * Math.min(...zs) - back]
          for (let dx = 0; dx < size; dx++) for (let dz = 0; dz < size; dz++) covered[(cz + dz) * 1024 + cx + dx]++
        }
      }
    assert.ok(covered.every((times) => times <= 1), `overlap at ${x}, ${z}`)
    for (let dx = -reach; dx < reach; dx++)
      for (let dz = -reach; dz < reach; dz++)
        if (!covered[(512 + dz) * 1024 + 512 + dx]) assert.fail(`hole at ${dx}, ${dz} from ${x}, ${z}`)
  }
})

test('each level has become the coarser one before its edge, and coarse ground strays little', () => {
  // By 126 cells from the eye the blend is whole (terrain.js); no edge is nearer.
  for (const x of eyes)
    for (const size of LEVELS) {
      const { corner } = placed(x, size)
      assert.ok(Math.min(x - corner, corner + (N - 1) * size - x) >= 126 * size)
    }
  let worst = 0
  const size = LEVELS.at(-1)
  for (let x = 200; x < 584; x += 3) for (let z = 200; z < 584; z += 5) {
    const [x0, z0] = [Math.floor(x / size) * size, Math.floor(z / size) * size]
    const [u, v] = [(x - x0) / size, (z - z0) / size]
    const h = (dx, dz) => heightAt(x0 + dx * size, z0 + dz * size)
    const drawn = u + v <= 1 ? h(0, 0) + (h(1, 0) - h(0, 0)) * u + (h(0, 1) - h(0, 0)) * v
      : h(1, 1) + (h(0, 1) - h(1, 1)) * (1 - u) + (h(1, 0) - h(1, 1)) * (1 - v)
    worst = Math.max(worst, Math.abs(drawn - heightAt(x, z)))
  }
  assert.ok(worst < 0.08, `${worst} m`) // the depth trees are set into the ground (stem.js)
})

test('shadow maps stay fixed through turns and update independently with translation and sway', () => {
  const scene = new THREE.Scene()
  const sun = new Sunlight(scene)
  const tree = new THREE.Mesh()
  const far = new THREE.Mesh()
  const hanging = new THREE.Mesh()
  tree.castShadow = hanging.castShadow = true
  scene.add(tree, far)
  sun.include(scene, new Set([far]))
  sun.include(hanging)
  const near = sun.near.shadow
  const wide = sun.wide.shadow
  assert.ok(!near.autoUpdate && !wide.autoUpdate)
  assert.ok(near.camera.layers.test(tree.layers) && wide.camera.layers.test(tree.layers))
  assert.ok(far.castShadow && !near.camera.layers.test(far.layers) && wide.camera.layers.test(far.layers))
  assert.ok(near.camera.layers.test(hanging.layers) && !wide.camera.layers.test(hanging.layers))
  const eye = new THREE.Vector3(10, 1.7, 2)
  sun.follow(eye)
  sun.recast(eye)
  assert.ok(near.needsUpdate && wide.needsUpdate)
  near.needsUpdate = wide.needsUpdate = false
  sun.follow(eye)
  sun.follow(eye.setY(2.5))
  assert.ok(!near.needsUpdate && !wide.needsUpdate)
  sun.follow(eye.setX(12))
  assert.ok(near.needsUpdate && !wide.needsUpdate)
  sun.swing(1)
  near.needsUpdate = false
  sun.swing(1.01)
  assert.ok(!near.needsUpdate)
  sun.swing(1.2)
  assert.ok(near.needsUpdate && !wide.needsUpdate)
})

test('turning between leaves and paper suspends whichever group is out of sight', () => {
  let updates = 0
  const litter = { update: () => updates++ }
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 500)
  const pose = { bough: { x: 0, y: 4, z: 10 }, x: 0, y: 1, z: 10, yaw: 0, phase: 0, width: 1 }
  const thing = new THREE.Group()
  const swing = { pose, thing, thread: new THREE.Mesh() }
  const update = motion(THREE, litter, [swing], [0, -10], 1)
  const initial = thing.position.clone()
  assert.deepEqual(update(1, camera), { flutter: true, sway: false })
  assert.deepEqual(thing.position, initial)
  camera.rotation.y = Math.PI
  assert.deepEqual(update(2, camera), { flutter: false, sway: true })
  assert.notDeepEqual(thing.position, initial)
  camera.rotation.y = Math.PI / 2
  assert.deepEqual(update(3, camera), { flutter: false, sway: false })
  assert.equal(updates, 1)
})

test('the wind gets up without a jolt, dies down to nothing, and moves what is drawn', () => {
  assert.equal(wind(1 / 60, 0), 0)
  let last = 0
  const run = (seconds, strength) => {
    for (let i = 0; i < seconds * 60; i++) {
      const now = wind(1 / 60, strength)
      assert.ok(Math.abs(now - last) < 0.02)
      last = now
    }
  }
  run(16, 1)
  assert.ok(last > 0.95)
  run(6, 0)
  assert.equal(last, 0)
  const bark = new THREE.MeshStandardMaterial()
  windblown(bark)
  const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader }
  bark.userData.shape(shader)
  assert.match(shader.vertexShader, /mvPosition\.xyz \+=/)
  assert.ok(shader.uniforms.air)
})

test('the plates of a phone\'s panorama leave no direction uncovered', () => {
  const all = plates({ yaw: 3.35, pitch: 0.537 }).slice(0, -1) // the last only adds detail
  for (let up = -90; up <= 90; up += 1)
    for (let round = 0; round < 360; round += 2) {
      const [a, b] = [(up * Math.PI) / 180, (round * Math.PI) / 180]
      const way = new Vector3(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b))
      assert.ok(all.some((plate) => covers(plate, way)), `${up} up, ${round} round`)
    }
})
