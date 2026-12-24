import assert from 'node:assert/strict'
import test from 'node:test'
import { AnimationClip, Group, NumberKeyframeTrack, PerspectiveCamera, Scene } from 'three'
import { Fauna } from '../src/js/woodland/fauna.js'
import { HABITAT } from '../src/js/woodland/habitat.js'

test('standing geese look up when a visitor comes close, and settle when they leave', () => {
  const names = [...new Set(HABITAT.map((animal) => animal.clip)), 'Goose_Detect']
  const animations = names.map((name) => new AnimationClip(name, 2, [new NumberKeyframeTrack('.scale[x]', [0, 2], [1, 1])]))
  const fauna = new Fauna(new Scene(), { goose: { scene: new Group(), animations } }, false, (x, z, near) => near)
  const camera = new PerspectiveCamera(60, 1, 0.1, 200)
  const step = (index, away) => {
    const { x, y, z } = HABITAT[index]
    camera.position.set(x + away, y + 0.5, z)
    camera.lookAt(x, y + 0.5, z)
    camera.updateMatrixWorld()
    for (let i = 0; i < 10; i++) assert.ok(fauna.update(0.1, camera))
    return fauna.animals[index]
  }
  HABITAT.forEach((animal, index) => {
    const goose = step(index, 2)
    assert.equal(goose.noticed, !animal.calm)
    if (animal.calm) return
    assert.ok(goose.alert.getEffectiveWeight() > 0.99 && goose.action.getEffectiveWeight() < 0.01)
    assert.equal(step(index, 4.5).noticed, true) // not yet far enough to be forgotten
    assert.equal(step(index, 6).noticed, false)
    assert.ok(goose.action.getEffectiveWeight() > 0.99 && goose.alert.getEffectiveWeight() < 0.01)
  })
})
