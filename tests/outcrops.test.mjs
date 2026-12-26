import assert from 'node:assert/strict'
import test from 'node:test'
import { BoxGeometry, MeshStandardMaterial, Ray, Scene, Vector3 } from 'three'
import { heightAt, PERIOD } from '../src/js/grove/relief.js'
import { RANGE, ROAD, VERGE, WATER } from '../src/js/grove/shore.js'
import { Footing } from '../src/js/woodland/footing.js'
import { Sward } from '../src/js/woodland/sward.js'
import { startingView } from '../src/js/woodland/vantage.js'

const start = startingView({})(1.6)

function field() {
  const geometry = new BoxGeometry(2, 1, 2).translate(0, 0.5, 0)
  geometry.computeBoundingBox()
  const parts = [{ geometry, material: new MeshStandardMaterial() }]
  const sward = new Sward(new Scene(), { rock: [{ height: 1, parts }] })
  sward.update(start)
  return sward
}

test('a return to the trail restores the same boulders and keeps the walking line clear', () => {
  const fieldAtStart = field()
  const footing = new Footing()
  footing.rocks = fieldAtStart.rocks
  const first = [...footing.rocks]
  assert.ok(first.some(({ radius }) => radius > 1.1))
  fieldAtStart.update({ x: 120, z: -80 })
  assert.notDeepEqual(footing.rocks, first)
  fieldAtStart.update(start)
  assert.deepEqual(footing.rocks, first)
  const body = { ...start, y: heightAt(start.x, start.z) }
  for (let i = 0; i < 150; i++) {
    footing.walk(body, -0.1 * Math.sin(start.yaw), -0.1 * Math.cos(start.yaw))
    body.y = heightAt(body.x, body.z)
  }
  assert.ok(Math.hypot(body.x, body.z) < 2.5)
})

test('a long running step stops outside a drawn boulder and can back away', () => {
  const footing = new Footing()
  footing.rocks = field().rocks
  const rock = footing.rocks[0]
  const body = { x: rock.x, y: 0, z: rock.z + rock.radius + 1 }
  footing.walk(body, 0, -8)
  assert.ok(body.z > rock.z + rock.radius && body.z < rock.z + rock.radius + 0.5)
  assert.ok(footing.walk(body, 0, 0.1))
})

test('taps meet uphill and downhill ground on both sides of a terrain repeat', () => {
  const footing = new Footing()
  for (const x of [0, PERIOD, -PERIOD]) {
    for (const direction of [new Vector3(0, 0.04, 1), new Vector3(-1, -0.2, 0)]) {
      const origin = new Vector3(x, heightAt(x, 0) + 1.7, 0)
      const hit = footing.ground(new Ray(origin, direction.normalize()), 60)
      assert.ok(hit && Math.abs(hit.y - heightAt(hit.x, hit.z)) < 0.001)
    }
  }
  assert.equal(footing.ground(new Ray(new Vector3(0, 2, 0), new Vector3(0, 1, 0)), 60), null)
})

test('the entire road stays dry and the pond is separated from the lake', () => {
  let lane = 0
  for (const [i, value] of ROAD.entries()) {
    if (value * RANGE / 255 > VERGE) continue
    assert.ok(heightAt(i % PERIOD, Math.floor(i / PERIOD)) > WATER + 0.15)
    lane++
  }
  assert.ok(lane > 1200)
  assert.ok(heightAt(-42, -112) < WATER && heightAt(-42, -40) < WATER)
  assert.ok(heightAt(-42, -86) > WATER)
})

test('running down the bank reaches the shallows and leaves a route back', () => {
  const footing = new Footing()
  const body = { x: -24, z: -9, y: heightAt(-24, -9) }
  const walk = (dx) => {
    footing.walk(body, dx, 0)
    body.y = heightAt(body.x, body.z)
  }
  for (let i = 0; i < 10; i++) walk(-2)
  assert.ok(body.y >= WATER - 0.08 && body.y < WATER)
  for (let i = 0; i < 4; i++) walk(2)
  assert.ok(body.y > WATER + 1)
})
