import assert from 'node:assert/strict'
import test from 'node:test'
import { HABITAT } from '../src/js/woodland/habitat.js'
import { heightAt } from '../src/js/grove/relief.js'
import { roadDistance, VERGE, WATER } from '../src/js/grove/shore.js'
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
  const geese = HABITAT.filter((animal) => animal.kind === 'goose' && animal.y > 4)
  assert.equal(geese.length, 5)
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

test('the lake geese keep to the water: some on the bank beside it, some afloat', () => {
  const geese = HABITAT.filter((animal) => animal.kind === 'goose' && animal.y < 4)
  const afloat = geese.filter((goose) => goose.afloat)
  assert.ok(afloat.length >= 3 && geese.length - afloat.length >= 5)
  const wet = (x, z) => heightAt(x, z) < WATER
  for (const goose of geese) {
    const place = `(${goose.x.toFixed(1)}, ${goose.z.toFixed(1)})`
    if (goose.afloat) {
      // Deep enough that the bed does not show through the bird, and it never stands up.
      assert.ok(heightAt(goose.x, goose.z) < WATER - 0.3, `${place} is aground`)
      assert.ok(goose.y < WATER && goose.y > WATER - 0.3 && goose.calm)
    } else {
      assert.ok(heightAt(goose.x, goose.z) > WATER + 0.02, `${place} is in the water`)
      assert.equal(goose.y, heightAt(goose.x, goose.z))
      let near = false
      for (let turn = 0; turn < 6.28; turn += 0.2)
        near ||= wet(goose.x + 5 * Math.cos(turn), goose.z + 5 * Math.sin(turn))
      assert.ok(near, `${place} is far from the water`)
      assert.ok(roadDistance(goose.x, goose.z) > VERGE, `${place} is on the path`)
    }
    let trunks = 0
    treesNear(goose.x, goose.z, 0.8, () => trunks++)
    assert.equal(trunks, 0, `${place} is in a tree`)
    for (const other of geese)
      if (other !== goose) assert.ok(Math.hypot(other.x - goose.x, other.z - goose.z) > 0.9)
  }
})
