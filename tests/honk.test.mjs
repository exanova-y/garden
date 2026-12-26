import assert from 'node:assert/strict'
import test from 'node:test'
import { heightAt } from '../src/js/grove/relief.js'
import { WATER } from '../src/js/grove/shore.js'
import { HABITAT, MIDDLE } from '../src/js/woodland/habitat.js'
import { EARSHOT, loudness } from '../src/js/woodland/honk.js'
import { startingView } from '../src/js/woodland/vantage.js'

test('the geese are heard beside every one of them on the bank, and not on arrival', () => {
  assert.equal(loudness(startingView({})(1.6)), 0)
  const loudest = loudness(MIDDLE)
  assert.ok(loudest > 0 && loudest <= 1)
  for (const goose of HABITAT.filter((animal) => animal.y < 4)) assert.ok(loudness(goose) > loudest / 2)
})

test('they grow louder all the way to the water, from nearly all of the shore', () => {
  for (let turn = 0; turn < 2 * Math.PI; turn += 0.1) {
    const at = (metres) => ({ x: MIDDLE.x + metres * Math.cos(turn), z: MIDDLE.z + metres * Math.sin(turn) })
    let shore = 0
    while (heightAt(at(shore).x, at(shore).z) < WATER) shore++
    // Only the tip of the longest inlet is out of earshot.
    if (shore < EARSHOT[1]) assert.ok(loudness(at(shore)) > 0, `${shore} m`)
    for (let away = 100; away > 0; away--) assert.ok(loudness(at(away - 1)) >= loudness(at(away)))
  }
})
