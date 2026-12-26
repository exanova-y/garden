import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, RepeatWrapping } from 'three'
import { heightAt } from '../src/js/grove/relief.js'
import { roadDistance, VERGE, WATER } from '../src/js/grove/shore.js'
import { cattails, reeds } from '../src/js/woodland/cattails.js'
import { Sward } from '../src/js/woodland/sward.js'
import { STEEPNESS, SWELL, waveGrid, waveMap } from '../src/js/woodland/waves.js'
import { wind, windTime } from '../src/js/woodland/wind.js'

test('near mesh resolves every Gerstner crest and stays aligned as the eye moves', () => {
  const points = waveGrid().attributes.position
  const xs = new Set()
  for (let i = 0; i < points.count; i++) xs.add(points.getX(i))
  const near = [...xs].filter((x) => Math.abs(x) <= 24)
  const shortest = Math.min(...SWELL.map(([length]) => length))
  assert.ok(STEEPNESS > 0 && STEEPNESS < 1)
  assert.ok(near.includes(0))
  for (let i = 1; i < near.length; i++) {
    assert.ok(near[i] - near[i - 1] <= shortest / 8)
    if (near[i] <= 23) assert.ok(xs.has(near[i] + 1))
  }
})

test('wave slopes track the height field, including both tile seams', () => {
  const map = waveMap()
  assert.equal(map.wrapS, RepeatWrapping)
  assert.equal(map.wrapT, RepeatWrapping)
  assert.ok(map.generateMipmaps)
  const { width, data } = map.image
  const sample = (x, z, channel) =>
    data[4 * (((z + width) % width) * width + ((x + width) % width)) + channel] - 128
  const spacing = 16 / width
  const height = (x, z) => sample(x, z, 0) * 0.032 / 127
  let crest = 0
  for (let x = 0; x < width; x++) for (let z = 0; z < width; z++) {
    crest = Math.max(crest, height(x, z))
    const dx = (height(x + 1, z) - height(x - 1, z)) / (2 * spacing)
    const dz = (height(x, z + 1) - height(x, z - 1)) / (2 * spacing)
    assert.ok(Math.abs(dx - sample(x, z, 1) * 0.064 / 127) < 0.0016)
    assert.ok(Math.abs(dz - sample(x, z, 2) * 0.064 / 127) < 0.0016)
  }
  assert.ok(crest > 0.01 && crest < 0.03)
})

test('wave time stops in a calm and resumes from the same phase', () => {
  wind(1, 0)
  assert.equal(windTime.value, 0)
  wind(1, 1)
  assert.ok(windTime.value > 0)
  for (let i = 0; i < 100; i++) wind(0.1, 0)
  const still = windTime.value
  wind(1, 0)
  assert.equal(windTime.value, still)
  wind(0.01, 1)
  assert.ok(windTime.value > still && windTime.value < still + 0.01)
})

test('cattails follow both shores and the local map clears on dry land', () => {
  const group = new Group()
  const field = new Sward(group, { cattail: cattails() })
  const { data, width } = reeds.reeds.value.image
  for (const eye of [{ x: -40, z: -92 }, { x: -72, z: 32 }]) {
    field.update(eye)
    const origin = reeds.bedOrigin.value
    const pitch = reeds.bedSpan.value / width
    let wet = 0, dry = 0
    for (const mesh of group.children) {
      assert.ok(mesh.count < mesh.instanceMatrix.count)
      for (let i = 0; i < mesh.count; i++) {
        const [x, y, z] = mesh.instanceMatrix.array.slice(16 * i + 12, 16 * i + 15)
        const bank = heightAt(x, z)
        assert.ok(y < bank && bank >= WATER - 0.321 && bank <= WATER + 0.121)
        assert.ok(roadDistance(x, z) > VERGE - 0.22)
        if (Math.hypot(x - eye.x, z - eye.z) > 22) continue
        const u = Math.floor((x - origin.x) / pitch), v = Math.floor((z - origin.y) / pitch)
        assert.ok(data[v * width + u] > 0)
        if (bank < WATER) wet++
        else dry++
      }
    }
    assert.ok(wet > 10 && dry > 0)
  }
  field.update({ x: 100, z: 90 })
  assert.ok(group.children.every((mesh) => !mesh.count))
  assert.ok(data.every((height) => !height))
})
