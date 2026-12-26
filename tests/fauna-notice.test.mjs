import assert from 'node:assert/strict'
import test from 'node:test'
import {
  AnimationClip, Bone, BoxGeometry, Frustum, Group, Matrix4, MeshStandardMaterial, NumberKeyframeTrack, PerspectiveCamera,
  Scene, Skeleton, SkinnedMesh,
} from 'three'
import { Fauna } from '../src/js/woodland/fauna.js'
import { HABITAT } from '../src/js/woodland/habitat.js'

const GAITS = ['Goose_Fast_Walk_Forward', 'Goose_Run_Forward_01']

test('standing geese on the tree house look up when a visitor comes close, and settle when they leave', () => {
  const names = [...new Set(HABITAT.map((animal) => animal.clip)), ...GAITS, 'Goose_Detect']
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
    if (animal.guards) return
    const goose = step(index, 2)
    assert.equal(goose.noticed, !animal.calm)
    if (animal.calm) return
    assert.ok(goose.alert.isRunning() && !goose.action.isRunning())
    assert.equal(step(index, 4.5).noticed, true) // not yet far enough to be forgotten
    assert.equal(step(index, 6).noticed, false)
    assert.ok(goose.action.isRunning() && !goose.alert.isRunning())
  })
})

test('a goose at the lake hisses, runs at the visitor even unseen, and takes its shadow and shade along', () => {
  const names = [...HABITAT.map((animal) => animal.clip), ...GAITS, 'Goose_Detect']
  const animations = names.map((name) => new AnimationClip(name, 2, [new NumberKeyframeTrack('.scale[x]', [0, 2], [1, 1])]))
  const hisses = []
  const fauna = new Fauna(new Scene(), { goose: { scene: new Group(), animations } }, false, (x, z, near) => near, (away) => hisses.push(away))
  const animal = fauna.animals.find(({ guard }) => guard?.bold)
  const { x, y, z } = animal.place
  const camera = new PerspectiveCamera(60, 1, 0.1, 200)
  const [dx, dz] = [Math.sin(1), Math.cos(1)]
  const stand = (away, seconds, each = () => {}) => {
    camera.position.set(x + away * dx, y + 1.6, z + away * dz)
    camera.lookAt(camera.position.x + dx, camera.position.y, camera.position.z + dz) // away from the bird
    camera.updateMatrixWorld()
    for (let t = 0; t < seconds; t += 0.05) each(fauna.update(0.05, camera))
  }
  camera.position.set(x + 4.5 * dx, y + 1, z + 4.5 * dz)
  camera.lookAt(x, y, z)
  camera.updateMatrixWorld()
  fauna.update(0.05, camera)
  assert.equal(animal.guard.stage, 'stare')
  let furthest = 0
  stand(3.3, 4, () => {
    const gone = Math.hypot(animal.body.position.x - x, animal.body.position.z - z)
    furthest = Math.max(furthest, gone)
    if (animal.guard.stage === 'charge' && gone) assert.ok(fauna.stirring && fauna.strayed && fauna.quick)
    assert.ok(Math.hypot(animal.ball.center.x - animal.body.position.x, animal.ball.center.z - animal.body.position.z) < 1e-9)
    assert.equal(animal.place.x, animal.body.position.x)
  })
  assert.ok(furthest > 1.5, `${furthest} m`)
  assert.ok(hisses.length >= 2 && hisses.every((away) => away < 5))
  stand(40, 20)
  assert.equal(animal.guard.stage, 'calm')
  assert.ok(animal.action.isRunning() && !fauna.strayed)
  assert.deepEqual(animal.body.position.toArray(), [x, y, z])
})

test('a goose behind the visitor stays in the sun\'s maps, and one that moves near by asks for a new one', () => {
  const model = new Group()
  model.scale.setScalar(0.01) // as a converted model may be: the ball is the bird's size all the same
  const skin = new SkinnedMesh(new BoxGeometry(), new MeshStandardMaterial())
  const bone = new Bone()
  model.add(skin, bone)
  skin.bind(new Skeleton([bone]))
  const animations = [...HABITAT.map((animal) => animal.clip), ...GAITS, 'Goose_Detect'].map((name) => new AnimationClip(name, 2, []))
  const fauna = new Fauna(new Scene(), { goose: { scene: model, animations } }, false, (x, z, near) => near)
  const { body, ball } = fauna.animals[0]
  const mesh = body.children[0]
  const camera = new PerspectiveCamera(60, 1, 0.1, 200)
  const sees = () => new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsObject(mesh)
  const look = (across, up) => {
    camera.position.copy(ball.center).x += 6
    camera.lookAt(camera.position.x + across, camera.position.y + up, camera.position.z)
    camera.updateMatrixWorld()
    return fauna.update(0.1, camera)
  }
  look(-0.1, 1) // at the sky, where no goose is
  assert.ok(!sees() && body.visible && mesh.visible && mesh.castShadow)
  assert.equal(fauna.stirring, false)
  let stirred = 0
  for (let i = 0; i < 300; i++) if (look(-1, 0) && fauna.stirring) stirred++
  assert.ok(sees())
  assert.ok(stirred > 0 && stirred < 300, `${stirred} of 300`)
})
