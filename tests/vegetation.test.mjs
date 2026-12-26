import assert from 'node:assert/strict'
import test from 'node:test'
import { heightAt, PERIOD } from '../src/js/grove/relief.js'
import { roadDistance, VERGE, WATER } from '../src/js/grove/shore.js'
import { HOME_CELLS } from '../src/js/woodland/home.js'
import { canopy, CELL, treesNear } from '../src/js/woodland/stand.js'

test('trees clear the water and the gravel road across repeated terrain', () => {
  let count = 0
  treesNear(0, 0, 2 * PERIOD, ({ x, z }) => {
    assert.ok(heightAt(x, z) > WATER + 0.2, `wet roots at ${x}, ${z}`)
    assert.ok(roadDistance(x, z) >= VERGE + 0.6, `trunk in road at ${x}, ${z}`)
    count++
  })
  assert.ok(count > 1000)
})

test('aspens predominate on the banks and pines on the ridges', () => {
  const bank = []
  const ridge = []
  treesNear(0, 0, PERIOD / 2, ({ x, z, kind }) => {
    if (Math.max(Math.abs(x), Math.abs(z)) <= CELL * HOME_CELLS) return
    const height = heightAt(x, z)
    if (height < 0) bank.push(kind)
    if (height > 6) ridge.push(kind)
  })
  assert.ok(bank.includes('cedar'))
  assert.ok(bank.filter((kind) => kind === 'aspen').length > bank.length / 2)
  assert.ok(ridge.filter((kind) => kind === 'pine').length > ridge.length / 2)
})

test('grass has full light along the shore outside the home grove', () => {
  let shore = 0
  for (let x = -160; x < -48; x += 2) for (let z = -140; z < 60; z += 2) {
    const height = heightAt(x, z)
    if (height <= WATER || height > WATER + 0.5) continue
    assert.equal(canopy(x, z), 0)
    shore++
  }
  assert.ok(shore > 100)
})
