import assert from 'node:assert/strict'
import test from 'node:test'
import { AnimationClip, AnimationMixer, Bone, Group, Quaternion, QuaternionKeyframeTrack, Vector3 } from 'three'
import { prng } from '../src/js/grove/heap.js'
import { Saccades } from '../src/js/woodland/saccade.js'

const PARTS = ['Pelvis', 'Spine', 'Neck', 'Neck1', 'Neck2', 'Neck3', 'Neck4', 'Head']

/** A bird of bare bones, and a leg and tail beside its spine. */
function bird() {
  const root = new Group()
  let parent = root
  for (const part of PARTS) {
    const bone = new Bone()
    bone.name = `Bip01_${part}`
    bone.position.y = 0.1
    parent.add(bone)
    parent = bone
  }
  for (const part of ['L_Thigh', 'Tail']) {
    const bone = new Bone()
    bone.name = `Bip01_${part}`
    root.children[0].add(bone)
  }
  return root
}

/** Degrees the head turns, and the pose of the named bones, in each sixtieth of a second. */
function watched(manner, seconds, each = () => {}) {
  const [body, ghost] = [bird(), bird()]
  // The neck of the loop drifts slowly to and fro, as the pack's do.
  const turns = [-0.2, 0.2, -0.2].flatMap((a) => new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), a).toArray())
  const clip = new AnimationClip('drift', 8, [new QuaternionKeyframeTrack('Bip01_Neck1.quaternion', [0, 4, 8], turns)])
  const mixer = new AnimationMixer(ghost)
  mixer.clipAction(clip).play()
  const saccades = new Saccades(body, ghost, (time) => mixer.update(time), prng(7), manner)
  const head = body.getObjectByName('Bip01_Head')
  const [before, now] = [new Quaternion(), new Quaternion()]
  const speeds = []
  for (let i = 0; i < seconds * 60; i++) {
    head.getWorldQuaternion(before)
    saccades.step(1 / 60)
    head.getWorldQuaternion(now)
    speeds.push({ turned: (before.angleTo(now) * 180) / Math.PI, shaking: Boolean(saccades.shake) })
    each(body, saccades)
  }
  return speeds
}

test('a resting goose holds its head dead still, and turns it in quick jumps', () => {
  const speeds = watched('resting', 120).filter(({ shaking }) => !shaking)
  const still = speeds.filter(({ turned }) => turned < 1e-3).length / speeds.length
  assert.ok(still > 0.85 && still < 0.99, `still ${still} of the time`)
  const fastest = Math.max(...speeds.map(({ turned }) => turned)) * 60
  assert.ok(fastest > 300 && fastest < 1500, `${fastest} degrees a second`)
  // No jump takes longer than the longest seen, 0.4 s.
  let run = 0
  for (const { turned } of speeds) {
    run = turned < 1e-3 ? 0 : run + 1
    assert.ok(run <= 0.42 * 60 + 1, `turning for ${run / 60} s`)
  }
})

test('it rattles now and then: the body shakes about seven times a second over planted legs', () => {
  const rolls = []
  let shakes = 0
  let shaking = false
  watched('resting', 240, (body, { shake }) => {
    if (shake && !shaking) shakes++
    shaking = Boolean(shake)
    if (!shake?.whole) return
    rolls.push(body.getObjectByName('Bip01_Spine').quaternion.z)
    assert.ok(body.getObjectByName('Bip01_L_Thigh').quaternion.angleTo(new Quaternion()) < 1e-6)
  })
  assert.ok(shakes >= 240 / 26 && shakes <= 240 / 7, `${shakes} in four minutes`)
  const crossings = rolls.filter((roll, i) => i && Math.sign(roll) !== Math.sign(rolls[i - 1])).length
  const rate = crossings / 2 / (rolls.length / 60)
  assert.ok(rate > 6 && rate < 9, `${rate} a second`)
  assert.ok(Math.max(...rolls.map(Math.abs)) > 0.03)
})

test('a sleeping one breathes on without jumps', () => {
  const speeds = watched('asleep', 30)
  assert.ok(Math.max(...speeds.map(({ turned }) => turned)) < 0.3)
  assert.ok(speeds.every(({ shaking }) => !shaking))
})
