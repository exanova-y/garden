import assert from 'node:assert/strict'
import test from 'node:test'
import { WATER } from '../src/js/grove/shore.js'
import { HABITAT } from '../src/js/woodland/habitat.js'
import { reed } from '../src/js/woodland/reeds.js'

test('reeds stand on both sides of the waterline', () => {
  assert.ok(reed.low < WATER && reed.high > WATER)
})

test('reeds grow in stands, and none hides a goose at the lake', () => {
  let grown = 0
  for (let x = -120; x < 0; x += 2) for (let z = -120; z < 40; z += 2) grown += reed.cover(x, z) > 0
  assert.ok(grown > 300 && grown < 3600, `${grown} of 4800 places`)
  for (const { x, z } of HABITAT.filter(({ y }) => y < WATER + 2)) assert.equal(reed.cover(x + 2, z - 2), 0)
})
