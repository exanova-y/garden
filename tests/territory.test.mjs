import assert from 'node:assert/strict'
import test from 'node:test'
import { heightAt } from '../src/js/grove/relief.js'
import { WATER } from '../src/js/grove/shore.js'
import { HABITAT } from '../src/js/woodland/habitat.js'
import { APART, Guard, LEASH, RANGE, SHORT } from '../src/js/woodland/territory.js'

const TICK = 1 / 30
const far = { x: 500, z: 500 }

/** The lake's birds, those that defend their ground as guards. */
function flock() {
  const birds = HABITAT.filter((bird) => bird.y < 4).map((bird) => (bird.guards ? new Guard(bird, () => birds) : bird))
  return birds
}
const guards = (birds) => birds.filter((bird) => bird instanceof Guard)
const from = (bird, away, angle) => ({ x: bird.x + away * Math.sin(angle), z: bird.z + away * Math.cos(angle) })

/** Runs the flock for `seconds` with the visitor where `eye(t)` says; the stages `bird` goes through. */
function run(birds, bird, seconds, eye, each = () => {}) {
  const stages = [bird.stage]
  for (let t = 0; t < seconds; t += TICK) {
    for (const guard of guards(birds)) guard.step(TICK, eye(t))
    if (bird.stage !== stages.at(-1)) stages.push(bird.stage)
    each()
  }
  return stages
}

test('only standing birds at the lake defend their ground, two of them boldly', () => {
  const defending = HABITAT.filter((bird) => bird.guards)
  assert.equal(defending.length, 5)
  assert.ok(defending.every((bird) => !bird.calm && !bird.afloat && bird.y < 4))
  assert.equal(HABITAT.filter((bird) => bird.bold).length, 2)
  assert.ok(HABITAT.every((bird) => !bird.bold || bird.guards))
})

test('a visitor who keeps coming is stared at, threatened, charged, and left alone after', () => {
  const birds = flock()
  const bird = guards(birds).find((guard) => guard.bold)
  const home = { ...bird.home }
  const inland = home.turn - 2.6
  const at = { ...home }
  const stages = run(birds, bird, 10, (t) => from(at, Math.max(3, 8 - t), inland))
  assert.deepEqual(stages.slice(0, 5), ['calm', 'stare', 'threat', 'charge', 'stand'])
  const after = run(birds, bird, 20, () => far)
  assert.equal(after.at(-1), 'calm')
  assert.deepEqual([bird.x, bird.z, bird.turn], [home.x, home.z, home.turn])
})

test('one who stands off, or a bird that is not bold, brings on no charge', () => {
  const birds = flock()
  const bold = guards(birds).find((guard) => guard.bold)
  const off = from(bold.home, RANGE.threat.from + 0.5, bold.home.turn)
  assert.deepEqual(run(birds, bold, 30, () => off), ['calm', 'stare'])
  const others = flock()
  const meek = guards(others).find((guard) => !guard.bold)
  assert.deepEqual(run(others, meek, 20, () => from(meek.home, 2, 0)), ['calm', 'stare', 'threat'])
  assert.deepEqual([meek.x, meek.z], [meek.home.x, meek.home.z])
})

test('from every side a charge keeps to dry ground, its leash and its distance, and ends at home', () => {
  let charges = 0
  for (let index = 0; index < 2; index++)
    for (let turn = 0; turn < 24; turn++)
      for (const wander of [0, 0.7]) {
        const birds = flock()
        const bird = guards(birds).filter((guard) => guard.bold)[index]
        const angle = (turn * Math.PI) / 12
        let before = { x: bird.x, z: bird.z }
        const kept = () => {
          const place = `bird ${index}, side ${turn}, ${bird.stage}`
          assert.ok(heightAt(bird.x, bird.z) > WATER, `${place}: in the water`)
          assert.ok(Math.hypot(bird.x - bird.home.x, bird.z - bird.home.z) <= LEASH + 1e-6, `${place}: off its leash`)
          for (const other of birds)
            if (other !== bird) assert.ok(Math.hypot(other.x - bird.x, other.z - bird.z) >= APART - 0.02, `${place}: in another`)
          assert.ok(Math.hypot(bird.x - before.x, bird.z - before.z) <= 2.4 * TICK + 1e-6, `${place}: jumps`)
          before = { x: bird.x, z: bird.z }
          assert.ok(guards(birds).filter(({ stage }) => stage === 'charge').length <= 1)
          // Never in the visitor's face.
          if (bird.stage === 'charge') assert.ok(Math.hypot(eye.x - bird.x, eye.z - bird.z) >= SHORT - 0.05, place)
        }
        let eye
        const visitor = (t) => (eye = from(bird.home, 3.2 + 0.15 * t, angle + wander * t))
        const stages = run(birds, bird, 6, visitor, kept)
        if (stages.includes('charge')) charges++
        eye = far
        run(birds, bird, 25, () => far, kept)
        assert.deepEqual([bird.stage, bird.x, bird.z, bird.turn], ['calm', bird.home.x, bird.home.z, bird.home.turn], `side ${turn}`)
      }
  assert.ok(charges > 60, `${charges} of 96`)
})
