import assert from 'node:assert/strict'
import test from 'node:test'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { Matrix4, Vector3 } from 'three'
import { heightAt } from '../src/js/grove/relief.js'
import { Footing } from '../src/js/woodland/footing.js'
import { HOME_TREES } from '../src/js/woodland/home.js'
import { cleared, HOUSE, inside, LADDER, LIFT, placed, TRUNKS } from '../src/js/woodland/homestead.js'
import { clear, treesNear } from '../src/js/woodland/stand.js'

/** The house's floors and walls, read from its file without a browser. */
async function built() {
  const document = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read('src/assets/woodland/treehouse.glb')
  const triangles = []
  for (const node of document.getRoot().listNodes()) {
    const frame = new Matrix4().fromArray(node.getWorldMatrix())
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      const [at, index] = [primitive.getAttribute('POSITION'), primitive.getIndices().getArray()]
      const corner = (i) => new Vector3(...at.getElement(index[i], [])).applyMatrix4(frame)
      for (let i = 0; i < index.length; i += 3) 
        triangles.push({ corners: [corner(i), corner(i + 1), corner(i + 2)], material: primitive.getMaterial().getName() })
    }
  }
  const footing = new Footing()
  footing.build(triangles, Math.min(...TRUNKS.map(placed).map(({ x, z }) => heightAt(x, z))) + LIFT)
  return footing
}

test('the tree house has its plot to itself, and its trunks are solid', () => {
  const fixed = Object.values(HOME_TREES)
  treesNear(HOUSE.x, HOUSE.z, 60, (tree) => {
    // The fixed trees may stand in its margin, but not among its trunks.
    if (!fixed.includes(tree)) assert.ok(!cleared(tree.x, tree.z), `a tree at ${tree.x}, ${tree.z}`)
    for (const { x, z } of TRUNKS.map(placed)) assert.ok(Math.hypot(tree.x - x, tree.z - z) > 4)
  })
  for (const { x, z } of TRUNKS.map(placed)) {
    assert.ok(cleared(x, z))
    const [cx, cz] = clear(x + 0.1, z)
    assert.ok(Math.hypot(cx - x, cz - z) > 0.8)
  }
})

test('the ladder leads to the decks, and from them one can walk to every room', async () => {
  const footing = await built()
  const foot = placed({ x: LADDER.x, z: LADDER.z + 0.8 })
  const body = { ...foot, y: footing.floorAt(foot.x, foot.z, 0) }
  const ladder = placed(LADDER)
  assert.equal(footing.grab(body, (ladder.x - body.x) / 9, (ladder.z - body.z) / 9), 1)
  let climbs = 0
  while (footing.climb(body, 0.05)) assert.ok(climbs++ < 1000)
  assert.ok(footing.aloft(body), 'stepped off onto the deck')
  // Turning round and walking at it goes down again.
  const down = { ...body }
  let way = 0
  for (let i = 0; i < 60 && !way; i++) {
    const [dx, dz] = [ladder.x - down.x, ladder.z - down.z].map((v) => (0.05 * v) / Math.hypot(ladder.x - down.x, ladder.z - down.z))
    way = footing.grab(down, dx, dz)
    if (!way) footing.walk(down, dx, dz)
  }
  assert.equal(way, -1)
  while (footing.climb(down, -0.05)) assert.ok(climbs++ < 1000)
  assert.ok(Math.abs(down.y - heightAt(down.x, down.z)) < 0.01, 'back on the ground')
  const STRIDE = 0.25
  const seen = new Map()
  const queue = [{ ...body }]
  for (const at of queue) {
    for (const [dx, dz] of [[STRIDE, 0], [-STRIDE, 0], [0, STRIDE], [0, -STRIDE]]) {
      const next = { ...at }
      if (!footing.walk(next, dx, dz) || (next.x === at.x && next.z === at.z)) continue
      next.y = footing.floorAt(next.x, next.z, next.y)
      assert.ok(footing.aloft(next), `fell at ${JSON.stringify(inside(next))}`)
      const id = [next.x, next.y, next.z].map((v) => Math.round(v * 4)).join()
      if (seen.has(id)) continue
      queue.push(next)
      seen.set(id, { ...inside(next), y: next.y - footing.base })
    }
  }
  const reached = (x, z, y) => [...seen.values()].some((at) => Math.hypot(at.x - x, at.z - z) < 0.7 && Math.abs(at.y - y) < 0.4)
  assert.ok(reached(2, 13.5, -0.1) || reached(2, 9, -0.1), 'the lower deck')
  assert.ok(reached(9.5, 11, 2.55), 'the porch')
  assert.ok(reached(6, 13.5, 2.55), 'the stove room')
  assert.ok(reached(0, 24, 2.9), 'the bunk room')
  assert.ok(reached(0, 4, 0), 'the rope bridge')
})

test('the stairs hold at the strides of fast and slow machines, up and down', async () => {
  const footing = await built()
  const stairs = [[-0.7, 9.2], [-0.5, 10], [-0.2, 11], [0.6, 11.7], [1.6, 11.9], [2.6, 11.9], [3.8, 11.6]]
  const go = (body, route, stride) => {
    for (const [x, z] of route)
      for (let i = 0; i < 200; i++) {
        const to = placed({ x, z })
        const [dx, dz] = [to.x - body.x, to.z - body.z]
        const left = Math.hypot(dx, dz)
        if (left < 0.15) break
        const part = Math.min(stride, left) / left
        footing.walk(body, dx * part, dz * part)
        body.y = footing.floorAt(body.x, body.z, body.y)
      }
    return body.y - footing.base
  }
  for (const stride of [0.02, 0.05, 0.3, 0.6]) {
    const body = { ...placed({ x: -0.7, z: 9.2 }), y: footing.base }
    assert.ok(Math.abs(go(body, stairs, stride) - 2.55) < 0.1, `up at ${stride}`)
    assert.ok(Math.abs(go(body, stairs.toReversed(), stride)) < 0.3, `down at ${stride}`)
  }
})
