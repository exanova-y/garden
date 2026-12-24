import assert from 'node:assert/strict'
import test from 'node:test'
import { HABITAT } from '../src/js/woodland/habitat.js'
import { cleared } from '../src/js/woodland/homestead.js'
import { LANDING, treesNear } from '../src/js/woodland/stand.js'

test('every animal has a place, a heading and a loop to play', () => {
  assert.ok(HABITAT.length >= 3)
  for (const animal of HABITAT) {
    for (const key of ['x', 'y', 'z', 'turn', 'from']) assert.ok(Number.isFinite(animal[key]), key)
    assert.equal(typeof animal.clip, 'string')
    assert.ok(Math.hypot(animal.x, animal.z) >= LANDING)
  }
})

test('the geese stand on the tree house, up on its decks, apart from one another', () => {
  const geese = HABITAT.filter((animal) => animal.kind === 'goose')
  for (const goose of geese) {
    assert.ok(cleared(goose.x, goose.z), `(${goose.x.toFixed(1)}, ${goose.z.toFixed(1)}) is off the house`)
    assert.ok(goose.y > 4 && goose.y < 14)
    // No forest tree's trunk stands where a bird does.
    let trunks = 0
    treesNear(goose.x, goose.z, 0.6, () => trunks++)
    assert.equal(trunks, 0)
    for (const other of geese)
      if (other !== goose) assert.ok(Math.hypot(other.x - goose.x, other.z - goose.z) > 0.8)
  }
})
