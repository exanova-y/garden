// The animals: each stands where habitat.js puts it and plays one loop over and over.
// They move only while someone can see them, so a view with no animal in it costs
// nothing more than before.
import { AnimationMixer, Frustum, Group, Matrix4, Sphere, Vector3 } from 'three'
import { GLTFLoader } from '../vendor/three/GLTFLoader.js'
import { clone } from '../vendor/three/SkeletonUtils.js'
import { HABITAT } from './habitat.js'

const FILES = { goose: '/assets/woodland/goose.glb' }
// What a kind plays while a visitor is close, in place of its own loop.
const ALERT = { goose: 'Goose_Detect' }
// Metres to the visitor's eye at which it takes notice, and at which it settles again:
// apart, so that someone standing on the line does not set it switching to and fro.
const NOTICE = { from: 3.5, until: 5 }
const TURN = 0.6 // seconds to pass from one loop into the other
const SIGHT = 70 // metres past which an animal's movement is too small to be worth drawing
const SIZE = 1 // metres: the ball an animal is taken to fill when asking if it is in view

export class Fauna {
  /**
   * Loads the animals into `scene`. With `still`, they hold one pose and never move.
   * `floorAt(x, z, near)` gives the height of what is underfoot at a place, near a
   * height: the planks of the tree house, or the ground (footing.js).
   */
  static async load(scene, still, floorAt) {
    const loader = new GLTFLoader()
    const kinds = [...new Set(HABITAT.map((animal) => animal.kind))]
    const models = Object.fromEntries(
      await Promise.all(kinds.map(async (kind) => [kind, await loader.loadAsync(FILES[kind])])),
    )
    return new Fauna(scene, models, still, floorAt)
  }

  constructor(scene, models, still, floorAt) {
    this.still = still
    /** Every animal's body, for the sun to cast (sunlight.js include). */
    this.group = new Group()
    this.animals = HABITAT.map((animal) => {
      const { scene: model, animations } = models[animal.kind]
      // A copy with a skeleton of its own: a plain clone would share one set of bones.
      const body = clone(model)
      // The place names a height to look near; the feet go on what is really there.
      const y = floorAt(animal.x, animal.z, animal.y)
      body.position.set(animal.x, y, animal.z)
      body.rotation.y = animal.turn
      body.traverse((part) => {
        if (!part.isMesh) return
        part.castShadow = part.receiveShadow = true
        // A skinned mesh's bounds are its bind pose's; the ball below decides instead.
        part.frustumCulled = false
      })
      const mixer = new AnimationMixer(body)
      const clip = animations.find((each) => each.name === animal.clip) ?? animations[0]
      const action = mixer.clipAction(clip).play()
      action.time = animal.from % clip.duration
      mixer.update(0)
      this.group.add(body)
      const ball = new Sphere(new Vector3(animal.x, y + SIZE / 2, animal.z), SIZE)
      const wary = animal.calm ? null : animations.find((each) => each.name === ALERT[animal.kind])
      return { body, mixer, ball, action, alert: wary && mixer.clipAction(wary), noticed: false }
    })
    scene.add(this.group)
    this.frustum = new Frustum()
    this.view = new Matrix4()
  }

  /** Looks up at a visitor who comes close, and goes back to its own business after. */
  notice(animal, away) {
    const { action, alert, noticed } = animal
    if (!alert || noticed === away < (noticed ? NOTICE.until : NOTICE.from)) return
    animal.noticed = !noticed
    const [from, to] = noticed ? [alert, action] : [action, alert]
    to.reset().play().crossFadeFrom(from, TURN)
  }

  /** Moves the animals in view on by `seconds`; true when any of them moved. */
  update(seconds, camera) {
    if (this.still) return false
    this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.view)
    let moved = false
    for (const animal of this.animals) {
      const { body, mixer, ball } = animal
      // Out of view it is not drawn either, which saves its bones being worked out.
      body.visible = this.frustum.intersectsSphere(ball)
      if (!body.visible || ball.center.distanceTo(camera.position) > SIGHT) continue
      this.notice(animal, ball.center.distanceTo(camera.position))
      mixer.update(seconds)
      moved = true
    }
    return moved
  }
}
