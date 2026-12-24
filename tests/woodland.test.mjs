import assert from 'node:assert/strict'
import test from 'node:test'
import { BANDS, level } from '../src/js/woodland/bands.js'
import { HOME_CELLS, HOME_TREES } from '../src/js/woodland/home.js'
import { HIDDEN } from '../src/js/woodland/species.js'
import { canopy, CELL, clear, LANDING, treeAt, treesNear } from '../src/js/woodland/stand.js'
import { age, tint } from '../src/js/woodland/tint.js'
import { leafTint, litter, SHEDDING } from '../src/js/woodland/litter.js'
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
  // Thinned (stand.js FELLED): still the commonest kind, no longer most of the forest.
  // Hidden, only the ten planted by hand round the landing stand (home.js).
  if (HIDDEN.includes('maple')) assert.equal(maples, 10)
  else assert.ok(maples > pines, `${maples} maples, ${pines} pines`)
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
  // Those that hold the home page's things are never of a hidden kind (species.js).
  assert.ok(fixed.every((tree) => !tree.holds || !HIDDEN.includes(tree.kind)))
  assert.ok(fixed.filter((tree) => tree.holds).length >= 6)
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

function planted(names, options) {
  const kit = Object.fromEntries(names.map((name) => {
    const part = { geometry: new BufferGeometry(), material: new MeshStandardMaterial() }
    return [name, [{ height: 1, parts: [part] }]]
  }))
  return new Sward(new Scene(), kit, options)
}

test('lush grass grows taller and denser in the glade without moving the leaves', () => {
  const sample = (options) => {
    const sward = planted(['grass', 'turf', 'leaves'], options)
    sward.update({ x: 20, z: -60 })
    const [grass, turf, leaves] = Object.values(sward.kit).map(([prop]) => prop.meshes[0])
    let height = 0
    for (let i = 0; i < grass.count; i++) height += grass.instanceMatrix.getComponent(i, 5)
    return { grass: grass.count, turf: turf.count, height: height / grass.count, leaves: leaves.instanceMatrix.array }
  }
  const original = sample({ lush: 0 })
  const lush = sample()
  assert.ok(lush.grass > original.grass * 1.4 && lush.turf > original.turf * 1.4)
  assert.ok(lush.height > original.height * 1.3)
  assert.deepEqual(lush.leaves, original.leaves)
  assert.deepEqual(sample({ lush: 1 }), lush)
})

test('foxtails grow beside the path and leave room for pages around trunks', () => {
  const sward = planted(['foxtail'])
  const eye = { x: -8.76, z: -11.49 }
  sward.update(eye)
  const [mesh] = sward.kit.foxtail[0].meshes
  let near = 0
  for (let i = 0; i < mesh.count; i++) {
    const matrix = new Matrix4()
    mesh.getMatrixAt(i, matrix)
    const { x, z } = new Vector3().setFromMatrixPosition(matrix)
    assert.ok(Math.hypot(x, z) >= 4.2)
    treesNear(x, z, 1.25, () => assert.fail('foxtail beside a trunk'))
    if (Math.hypot(x - eye.x, z - eye.z) < 4) near++
  }
  assert.ok(near > 0)
})

test('turf fades in past the solid blades in both colour and depth', () => {
  const { kit } = planted(['grass', 'turf'])
  const program = (compile) => {
    const shader = { uniforms: {}, vertexShader: '#include <project_vertex>', fragmentShader: '#include <alphatest_fragment>' }
    compile(shader)
    return shader.vertexShader
  }
  const turf = kit.turf[0].meshes[0].material
  const grass = kit.grass[0].meshes[0].material
  const colour = program(turf.onBeforeCompile)
  assert.equal(colour, program(turf.userData.shape))
  assert.match(colour, /smoothstep\(4\.00, 7\.00, rangeToFoot\)/)
  assert.doesNotMatch(program(grass.onBeforeCompile), /smoothstep/)
  assert.notEqual(turf.customProgramCacheKey(), grass.customProgramCacheKey())
})

test('no plant pops: what is in sight does not depend on where the sward was last sown', () => {
  const seen = (sown, eye) => {
    const sward = planted(['leaves', 'grass', 'turf', 'foxtail', 'dandelion', 'fern'])
    sward.update(sown)
    const plants = []
    for (const [name, [{ meshes: [mesh] }]] of Object.entries(sward.kit)) {
      assert.ok(mesh.count < mesh.instanceMatrix.count, `room for every ${name}`)
      for (let i = 0; i < mesh.count; i++) {
        const matrix = new Matrix4()
        mesh.getMatrixAt(i, matrix)
        const at = new Vector3().setFromMatrixPosition(matrix)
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

test('while maples are hidden a tenth of the fallen leaves are red', { skip: SHEDDING.includes('maple') }, () => {
  let red = 0
  for (let i = 0; i < 4000; i++) {
    const [r, g] = leafTint(i * 1.37, i * 0.61, (i * 0.6180339) % 1, 0)
    if (r > 2.4 * g) red++
  }
  assert.ok(red > 280 && red < 520, `${red} of 4000`)
})

test('fallen leaves lie thicker under the trees that shed them than away from them', () => {
  assert.ok(SHEDDING.length > 0)
  const [under, away] = [[], []]
  for (let x = -150; x < 150; x += 3) for (let z = -150; z < 150; z += 3) {
    let near = false
    treesNear(x, z, 8, (tree) => (near ||= SHEDDING.includes(tree.kind)))
    let close = false
    treesNear(x, z, 2.5, (tree) => (close ||= SHEDDING.includes(tree.kind)))
    if (close) under.push(litter(x, z).cover)
    else if (!near) away.push(litter(x, z).cover)
    assert.ok(leafTint(x, z, 0.5, 0.5).every((c) => c >= 0 && c <= 1))
  }
  const mean = (list) => list.reduce((a, b) => a + b) / list.length
  assert.ok(mean(under) > 2.5 * mean(away), `${mean(under)} under, ${mean(away)} away`)
})

for (const lush of [false, true]) {
  test(`running through ${lush ? 'lush' : 'regular'} grass respects margins and separates leaves from turf`, () => {
    const reach = {
      leaves: 31, grass: 9, turf: 51, tussock: 22, foxtail: 16, tall: 35,
      panicle: 40, rudbeckia: 30, dandelion: 15, fern: 24, debris: 60, rock: 60,
    }
    const sward = planted(Object.keys(reach), { lush })
    sward.update({ x: 0, z: 0 })
    let sown = []
    const sow = sward.sow.bind(sward)
    sward.sow = (name, eye) => (sown.push(name), sow(name, eye))
    for (let i = 1; i < 300; i++) {
      const eye = { x: i * 0.4, z: 0 } // running (24 m/s, walk.js), at 60 frames a second
      sown = []
      sward.update(eye)
      assert.ok(!(sown.includes('leaves') && sown.includes('turf')), 'leaves and turf in one frame')
      for (const [name, at] of Object.entries(sward.at)) assert.ok(eye.x - at.x < Math.max(1.2, 2 * reach[name] / 25), name)
    }
  })
}
