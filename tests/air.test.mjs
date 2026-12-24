import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { axes, phase, wrap } from '../src/js/woodland/air.js'
import { Flutter } from '../src/js/woodland/flutter.js'

test('dust sends out as much light as falls on it, most of it onward from the sun', () => {
  let sum = 0
  const steps = 20000
  for (let i = 0; i < steps; i++) sum += phase(-1 + (2 * (i + 0.5)) / steps) / steps
  assert.ok(Math.abs(sum - 1) < 1e-3, `mean ${sum}`)
  assert.ok(phase(1) > 50 * phase(0))
})

test('the air is seen along the same axes as the forest', () => {
  for (const [yaw, pitch] of [[0, 0], [3.652, 0.537], [-1.2, -0.9]]) {
    const camera = new PerspectiveCamera()
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    const { right, up, ahead } = axes({ yaw, pitch })
    for (const [mine, theirs] of [[right, [1, 0, 0]], [up, [0, 1, 0]], [ahead, [0, 0, -1]]])
      assert.ok(new Vector3(...theirs).applyQuaternion(camera.quaternion).distanceTo(new Vector3(...mine)) < 1e-9)
  }
})

test('nothing drifts out of reach, however far the visitor runs', () => {
  for (const value of [0, 4.9, 5.1, -5.1, 1234.5, -99999.9]) assert.ok(Math.abs(wrap(value, 5)) <= 5)
})

test('leaves come loose in the wind, seldom, and none in a calm', () => {
  const flutter = new Flutter()
  const gaze = axes({ yaw: 3.652, pitch: 0.537 })
  const run = (minutes, strength) => {
    let [seen, frames] = [0, minutes * 1800]
    for (let i = 0; i < frames; i++) {
      flutter.update(1 / 30, strength, gaze, [0.9, 0.58], [0, 0, 0])
      seen += flutter.leaves.length / frames
    }
    return seen
  }
  const blowing = run(60, 1)
  assert.ok(blowing > 0.5 && blowing < 3, `${blowing} leaves in the air`)
  run(1, 0)
  assert.equal(flutter.leaves.length, 0)
})
