import assert from 'node:assert/strict'
import test from 'node:test'
import { preset, Resolution, selectGraphics } from '../src/js/woodland/graphics.js'

test('software rendering and unsupported buffers stay in the panorama', () => {
  assert.equal(selectGraphics({ getContext: () => null }), false)
  assert.equal(selectGraphics({ getContext: () => ({ getExtension: () => null }) }), false)
  assert.equal(selectGraphics({}, 'panorama'), false)
  for (const device of ['SwiftShader Device', 'llvmpipe', 'Microsoft Basic Render Driver'])
    assert.equal(preset(device, 16384, 'full'), 'panorama')
  assert.equal(preset('NVIDIA', 2048), 'panorama')
})

test('an unknown or integrated adapter starts balanced, and the full preset respects hardware limits', () => {
  for (const device of ['', 'Intel Iris Xe', 'AMD Radeon Graphics'])
    assert.equal(preset(device, 16384), 'balanced')
  for (const device of ['ANGLE (NVIDIA GB10)', 'AMD Radeon RX 6700 XT', 'Apple M2 Pro']) {
    assert.equal(preset(device, 16384), 'full')
    assert.equal(preset(device, 4096), 'balanced')
    assert.equal(preset(device, 16384, 'balanced'), 'balanced')
  }
  assert.equal(preset('', 16384, 'full'), 'full')
})

test('the render budget ignores intentional idle frames and recovers after sustained fast motion', () => {
  const resolution = new Resolution('full', true)
  let now = 0
  const run = (dt, moving, count) => {
    for (let i = 0; i < count; i++) resolution.update(now += dt, moving)
  }
  run(40, false, 100)
  run(40, true, 30)
  run(1000, true, 1)
  run(40, true, 20)
  assert.equal(resolution.scale, 1)
  run(40, true, 25)
  assert.equal(resolution.scale, 0.85)
  run(60, true, 200)
  assert.equal(resolution.scale, 0.6)
  run(16, true, 450)
  assert.equal(resolution.scale, 1)
})

test('pixel limits apply to interactive views and preserve fixed captures', () => {
  const ratio = (profile, adaptive) => new Resolution(profile, adaptive).ratio(2000, 1500, 2)
  assert.equal(ratio('full', false), 2)
  assert.equal(ratio('balanced', true), Math.sqrt(0.4))
  assert.equal(ratio('full', true), Math.sqrt(1.6))
})
