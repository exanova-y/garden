// The animals: each stands where habitat.js puts it and goes through one loop, in the
// jumps and holds of a bird (saccade.js).
// They move only while someone can see them, so a view with no animal in it costs
// nothing more than before.
import { AnimationMixer, Frustum, Group, Matrix4, Sphere, Vector3 } from 'three'
import { GLTFLoader } from '../vendor/three/GLTFLoader.js'
import { clone } from '../vendor/three/SkeletonUtils.js'
import { heightAt } from '../grove/relief.js'
import { prng } from '../grove/heap.js'
import { wet } from './eye.js'
import { HABITAT } from './habitat.js'
import { Saccades } from './saccade.js'
import { SHARP } from './sunlight.js'
import { Guard, RANGE } from './territory.js'

const FILES = { goose: '/assets/woodland/goose.glb' }
// What a kind plays while a visitor is close, in place of its own loop.
const ALERT = { goose: 'Goose_Detect' }
// Metres to the visitor's eye at which it takes notice, and at which it settles again:
// apart, so that someone standing on the line does not set it switching to and fro.
const NOTICE = { from: 3.5, until: 5 }
// Loops in which a bird is not merely resting (saccade.js).
const MANNER = {
  Goose_Idle_03: 'busy',
  Goose_Idle_Eat_02: 'busy',
  Goose_Bird_Feeding: 'busy',
  Goose_Bed_Sleep_Idle: 'asleep',
}
const EYE = 'Material_05' // the eyes' material in goose.glb
const ASKANCE = 0.9 // radians: a goose watches with one eye, its bill well to the side of what it sees
// How one that defends its ground carries itself at each stage (territory.js), and what it plays there.
const STAGES = {
  stare: 'resting',
  threat: 'threatening',
  charge: 'charging',
  stand: 'threatening',
  return: 'resting',
}
const HISS = [2.2, 4.5] // seconds between one hiss and the next
const SIGHT = 70 // metres past which an animal's movement is too small to be worth drawing
const SIZE = 1 // metres: the ball an animal is taken to fill when asking if it is in view
const STIR = 0.6 // seconds after setting out for a pose until its shadow has surely settled too

export class Fauna {
  /**
   * Loads the animals into `scene`. With `still`, they hold one pose and never move.
   * `floorAt(x, z, near)` gives the height of what is underfoot at a place, near a
   * height: the planks of the tree house, or the ground (footing.js). `hiss(away)` sounds
   * a goose that many metres off (honk.js).
   */
  static async load(scene, still, floorAt, hiss) {
    const loader = new GLTFLoader()
    const kinds = [...new Set(HABITAT.map((animal) => animal.kind))]
    const models = Object.fromEntries(
      await Promise.all(kinds.map(async (kind) => [kind, await loader.loadAsync(FILES[kind])])),
    )
    return new Fauna(scene, models, still, floorAt, hiss)
  }

  constructor(scene, models, still, floorAt, hiss = () => {}) {
    this.still = still
    this.hiss = hiss
    this.random = prng(HABITAT.length + 1)
    const flock = () => this.animals.map(({ guard, place }) => guard ?? place)
    /** Every animal's body, for the sun to cast (sunlight.js include). */
    this.group = new Group()
    this.animals = HABITAT.map((animal, index) => {
      const { scene: model, animations } = models[animal.kind]
      // A copy with a skeleton of its own: a plain clone would share one set of bones.
      const body = clone(model)
      // The place names a height to look near; the feet go on what is really there.
      const y = animal.afloat ? animal.y : floorAt(animal.x, animal.z, animal.y)
      body.position.set(animal.x, y, animal.z)
      body.rotation.y = animal.turn
      body.traverse((part) => {
        if (!part.isMesh) return
        part.castShadow = part.receiveShadow = true
        if (part.material.name === EYE) wet(part.material)
      })
      // The loop moves a copy that is never drawn; the bird itself takes poses from it.
      const ghost = clone(model)
      const mixer = new AnimationMixer(ghost)
      const clip = animations.find((each) => each.name === animal.clip) ?? animations[0]
      const action = mixer.clipAction(clip).play()
      action.time = animal.from % clip.duration
      const play = (seconds) => mixer.update(seconds)
      const saccades = new Saccades(body, ghost, play, prng(index + 1), MANNER[animal.clip])
      this.group.add(body)
      const ball = new Sphere(new Vector3(animal.x, y + SIZE / 2, animal.z), SIZE)
      // A skinned mesh's bounds are its bind pose's, so each part is given the ball. three.js
      // then leaves it out of the picture and of each shadow map by itself: one behind the
      // visitor keeps its shadow, which must be there when they turn round.
      body.updateMatrixWorld(true)
      body.traverse((part) => {
        if (part.isMesh) part.boundingSphere = ball.clone().applyMatrix4(part.matrixWorld.clone().invert())
      })
      const wary = animal.calm ? null : animations.find((each) => each.name === ALERT[animal.kind])
      return {
        body, place: { ...animal, y }, saccades, ball, action, alert: wary && mixer.clipAction(wary), noticed: false,
        manner: MANNER[animal.clip] ?? 'resting',
        guard: animal.guards ? new Guard(animal, flock) : null,
        gaits: (name) => mixer.clipAction(animations.find((each) => each.name === name)),
        playing: action,
        quiet: 0, // seconds until it may hiss
      }
    })
    scene.add(this.group)
    this.frustum = new Frustum()
    this.view = new Matrix4()
  }

  /** The way a bird that has noticed the visitor at `eye` looks, from straight ahead: one eye on them. */
  watch({ body, noticed, guard }, eye) {
    if (!noticed && (!guard || guard.stage === 'calm' || guard.stage === 'return')) return undefined
    const way = Math.atan2(eye.x - body.position.x, eye.z - body.position.z) - body.rotation.y
    const off = Math.atan2(Math.sin(way), Math.cos(way))
    if (guard?.threatening) return off // the bill straight at them
    return off - ASKANCE * (Math.sign(off) || 1)
  }

  /** Looks up at a visitor who comes close, and goes back to its own business after. */
  notice(animal, away) {
    const { action, alert, noticed } = animal
    if (!alert || noticed === away < (noticed ? NOTICE.until : NOTICE.from)) return
    animal.noticed = !noticed
    const [from, to] = noticed ? [alert, action] : [action, alert]
    from.stop()
    to.reset().play()
    animal.saccades.wait = 0 // at once
  }

  /** Has one that defends its ground do so; true while it is on its feet and away. */
  defend(animal, seconds, eye) {
    const { guard, body, place, ball, saccades, action, alert } = animal
    const stage = guard.stage
    guard.step(seconds, eye)
    const loop = guard.gait ? animal.gaits(guard.gait.clip) : guard.stage === 'calm' ? action : alert
    if (loop !== animal.playing) {
      animal.playing.stop()
      loop.reset().play()
      animal.playing = loop
      saccades.wait = 0
    }
    loop.setEffectiveTimeScale(guard.gait?.rate ?? 1)
    const walks = guard.gait && !guard.threatening
    saccades.behave(guard.gait && guard.stage === 'charge' ? 'charging' : walks ? 'walking' : STAGES[guard.stage] ?? animal.manner)
    animal.quiet -= seconds
    if (guard.threatening && (animal.quiet <= 0 || (guard.stage === 'stand' && stage === 'charge'))) {
      this.hiss(ball.center.distanceTo(eye))
      animal.quiet = HISS[0] + (HISS[1] - HISS[0]) * this.random()
    }
    if (!guard.astray && place.x === guard.x && place.z === guard.z && place.turn === guard.turn) return false
    const y = heightAt(guard.x, guard.z)
    Object.assign(place, { x: guard.x, y, z: guard.z, turn: guard.turn })
    body.position.set(guard.x, y, guard.z)
    body.rotation.y = guard.turn
    ball.center.set(guard.x, y + SIZE / 2, guard.z)
    return true
  }

  /** Moves the animals in view on by `seconds`; true when any of them moved. */
  update(seconds, camera) {
    if (this.still) return false
    this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.view)
    let moved = false
    this.stirring = false // whether one is moving where the sun's sharp map shows its shadow
    this.quick = false // whether one in view is turning its head or rattling (scene.js draws faster)
    this.strayed = false // whether one has moved from where its shade was put (umbra.js)
    for (const animal of this.animals) {
      const { saccades, ball, guard } = animal
      const away = ball.center.distanceTo(camera.position)
      // Behind the visitor's back too, one that defends its ground does.
      const roused = guard && (guard.stage !== 'calm' || away < RANGE.stare.from)
      if (!roused && (away > SIGHT || !this.frustum.intersectsSphere(ball))) continue
      if (!guard) this.notice(animal, away)
      else if (this.defend(animal, seconds, camera.position)) this.strayed = this.quick = this.stirring = true
      if (saccades.step(seconds, () => this.watch(animal, camera.position))) this.quick = true
      // A sleeper only breathes, which its shadow does not show.
      if (away < SHARP && !saccades.manner.flows && (saccades.shake || saccades.moved < STIR)) this.stirring = true
      moved = true
    }
    return moved
  }
}
