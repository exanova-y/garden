import assert from 'node:assert/strict'
import test from 'node:test'
import { BANDS, level } from '../src/js/woodland/bands.js'
import { HOME_CELLS, HOME_TREES } from '../src/js/woodland/home.js'
import { canopy, CELL, clear, LANDING, treeAt, treesNear } from '../src/js/woodland/stand.js'
import { age, tint } from '../src/js/woodland/tint.js'
import { leafTint, litter } from '../src/js/woodland/litter.js'
import { grain } from '../src/js/woodland/dissolve.js'
import { Sward } from '../src/js/woodland/sward.js'
import { BufferGeometry, Matrix4, MeshStandardMaterial, Scene, Vector3 } from 'three'

const gather = (x, z, radius) => {
  const found = []
  treesNear(x, z, radius, (tree, distance) => found.push({ ...tree, distance }))
  return found
}

test('the forest is the same wherever it is asked from', () => {
  const here = gather(1000, -3000, 60)
  const again = gather(1000, -3000, 60)
  assert.deepEqual(here, again)
  // A tree seen from one place is the tree seen from another.
  const tree = here[0]
  const from = gather(tree.x + 30, tree.z - 20, 60).find((t) => t.x === tree.x && t.z === tree.z)
  assert.deepEqual({ ...from, distance: 0 }, { ...tree, distance: 0 })
})

test('it has no edge: far from the origin trees stand as thick as near it', () => {
  const count = (x, z) => gather(x, z, 200).length
  const near = count(300, 300)
  for (const [x, z] of [[1e5, 0], [-4e5, 7e5], [0, -9e5]]) {
    const far = count(x, z)
    assert.ok(far > near * 0.5 && far < near * 2, `${far} trees at ${x}, ${z}; ${near} near`)
  }
})

test('every kind grows, maples the most common and pines next', () => {
  const trees = gather(0, 0, 600)
  const count = (kind) => trees.filter((tree) => tree.kind === kind).length
  const kinds = ['maple', 'pine', 'spruce', 'cedar', 'aspen']
  const [maples, pines, spruces, cedars, aspens] = kinds.map(count)
  assert.equal(maples + pines + spruces + cedars + aspens, trees.length)
  assert.ok(pines > trees.length * 0.15 && pines < trees.length * 0.5, `${pines} of ${trees.length}`)
  assert.ok(spruces > trees.length * 0.03 && spruces < pines, `${spruces} spruces, ${pines} pines`)
  assert.ok(cedars > trees.length * 0.03 && cedars < pines, `${cedars} cedars, ${pines} pines`)
  assert.ok(aspens > trees.length * 0.03 && aspens < pines, `${aspens} aspens, ${pines} pines`)
  assert.ok(maples > pines + spruces + cedars + aspens)
})

test('trees keep to their cells and off the landing', () => {
  for (const tree of gather(0, 0, 300)) {
    assert.ok(Math.hypot(tree.x, tree.z) >= LANDING)
    const again = treeAt(Math.floor(tree.x / CELL), Math.floor(tree.z / CELL))
    assert.equal(again.x, tree.x)
  }
})

test('glades are open and a walker is kept out of trunks', () => {
  for (let i = 0; i < 200; i++) {
    const closed = canopy(i * 13.7, i * -7.3)
    assert.ok(closed >= 0 && closed <= 1)
  }
  const tree = gather(50, 50, 40)[0]
  const [x, z] = clear(tree.x + 0.1, tree.z)
  assert.ok(Math.hypot(x - tree.x, z - tree.z) >= 0.449)
  assert.deepEqual(clear(0, 0), [0, 0])
})

test('levels of detail run 0, 1, 2 outward and stop at the fog', () => {
  assert.deepEqual([0, BANDS[0], BANDS[0] + 1, BANDS[1] + 1].map(level), [0, 0, 1, 2])
  assert.equal(level(BANDS[2] + 1), -1)
})

test('the trees around the landing are the ones written down', () => {
  const fixed = Object.values(HOME_TREES)
  assert.ok(fixed.length >= 10)
  assert.ok(fixed.every((tree) => Math.hypot(tree.x, tree.z) >= LANDING))
  for (let ix = -HOME_CELLS; ix < HOME_CELLS; ix++)
    for (let iz = -HOME_CELLS; iz < HOME_CELLS; iz++)
      assert.equal(treeAt(ix, iz), HOME_TREES[`${ix},${iz}`] ?? null)
  // Just outside the square the forest is computed again.
  assert.notEqual(treeAt(HOME_CELLS, 0), HOME_TREES[`${HOME_CELLS},0`])
})

test('grass runs from green to brown in patches, the same on every visit', () => {
  let [green, brown, step] = [0, 0, 0]
  for (let x = -100; x < 100; x += 2) for (let z = -100; z < 100; z += 2) {
    const [r, g] = tint(x, z, 0.5, 0)
    if (g > r * 1.3) green++
    if (r > g * 1.3) brown++
    step = Math.max(step, Math.abs(age(x + 0.3, z) - age(x, z)))
  }
  assert.ok(green > 2500 && brown > 200 && green > brown, `${green} green, ${brown} brown of 10000`)
  assert.ok(step < 0.2, 'neighbours are alike')
  assert.deepEqual(tint(7, -3, 0.2, 0.4), tint(7, -3, 0.2, 0.4))
})

test('no plant pops: what is in sight does not depend on where the sward was last sown', () => {
  const part = () => ({ geometry: new BufferGeometry(), material: new MeshStandardMaterial() })
  const kit = Object.fromEntries(['leaves', 'grass', 'turf', 'dandelion', 'fern'].map((name) => [name, [{ height: 1, parts: [part()] }]]))
  const seen = (sown, eye) => {
    const sward = new Sward(new Scene(), kit)
    sward.update(sown)
    const plants = []
    for (const [name, [{ meshes: [mesh] }]] of Object.entries(sward.kit)) {
      assert.ok(mesh.count < mesh.instanceMatrix.count, `room for every ${name}`)
      for (let i = 0; i < mesh.count; i++) {
        const at = new Vector3().setFromMatrixPosition(mesh.getMatrixAt(i, new Matrix4()) ?? new Matrix4().fromArray(mesh.instanceMatrix.array, i * 16))
        if (Math.hypot(at.x - eye.x, at.z - eye.z) < mesh.userData.vanish.getX(i)) plants.push(`${name} ${at.x} ${at.z}`)
      }
    }
    return plants.sort()
  }
  const eye = { x: 40, z: -25 }
  const here = seen(eye, eye)
  assert.ok(here.length > 1000)
  for (const [x, z] of [[40.99, -25], [39.3, -25.7], [40, -24.01]]) assert.deepEqual(seen({ x, z }, eye), here)
})

test('the dissolve takes a plant away evenly and wholly', () => {
  const noise = grain()
  for (const gone of [0.25, 0.5, 0.75]) {
    const lost = noise.filter((byte) => byte / 255 < gone).length / noise.length
    assert.ok(Math.abs(lost - gone) < 0.02, `${lost} lost at ${gone}`)
  }
  assert.ok(noise.every((byte) => byte < 255))
})

test('fallen leaves lie thicker under maples than away from them', () => {
  const [under, away] = [[], []]
  for (let x = -150; x < 150; x += 3) for (let z = -150; z < 150; z += 3) {
    let near = false
    treesNear(x, z, 8, (tree) => (near ||= tree.kind === 'maple'))
    let close = false
    treesNear(x, z, 2.5, (tree) => (close ||= tree.kind === 'maple'))
    if (close) under.push(litter(x, z).cover)
    else if (!near) away.push(litter(x, z).cover)
    assert.ok(leafTint(x, z, 0.5, 0.5).every((c) => c >= 0 && c <= 1))
  }
  const mean = (list) => list.reduce((a, b) => a + b) / list.length
  assert.ok(mean(under) > 2.5 * mean(away), `${mean(under)} under, ${mean(away)} away`)
})

test('walking never leaves a kind of plant unsown past its margin, nor sows the two slowest at once', () => {
  const part = () => ({ geometry: new BufferGeometry(), material: new MeshStandardMaterial() })
  const sward = new Sward(new Scene(), Object.fromEntries(['leaves', 'grass', 'turf', 'dandelion', 'fern', 'rudbeckia', 'debris'].map((name) => [name, [{ height: 1, parts: [part()] }]])))
  const reach = { leaves: 40, grass: 13, turf: 60, dandelion: 15, fern: 24, rudbeckia: 30, debris: 60 }
  sward.update({ x: 0, z: 0 })
  let sown = []
  const sow = sward.sow.bind(sward)
  sward.sow = (name, eye) => (sown.push(name), sow(name, eye))
  for (let i = 1; i < 300; i++) {
    const eye = { x: i * 0.4, z: 0 } // running (24 m/s, walk.js), at 60 frames a second
    sown = []
    sward.update(eye)
    assert.ok(!(sown.includes('leaves') && sown.includes('turf')), 'leaves and turf in one frame')
    for (const [name, at] of Object.entries(sward.at)) assert.ok(eye.x - at.x < (2 * reach[name]) / 25, name)
  }
})
