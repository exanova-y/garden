import assert from 'node:assert/strict'
import test from 'node:test'
import {
  AnimationClip, Bone, BoxGeometry, Frustum, Group, Matrix4, MeshStandardMaterial, NumberKeyframeTrack, PerspectiveCamera,
  Scene, Skeleton, SkinnedMesh,
} from 'three'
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
    assert.ok(goose.alert.isRunning() && !goose.action.isRunning())
    assert.equal(step(index, 4.5).noticed, true) // not yet far enough to be forgotten
    assert.equal(step(index, 6).noticed, false)
    assert.ok(goose.action.isRunning() && !goose.alert.isRunning())
  })
})

test('a goose behind the visitor stays in the sun\'s maps, and one that moves near by asks for a new one', () => {
  const model = new Group()
  model.scale.setScalar(0.01) // as a converted model may be: the ball is the bird's size all the same
  const skin = new SkinnedMesh(new BoxGeometry(), new MeshStandardMaterial())
  const bone = new Bone()
  model.add(skin, bone)
  skin.bind(new Skeleton([bone]))
  const animations = [...HABITAT.map((animal) => animal.clip), 'Goose_Detect'].map((name) => new AnimationClip(name, 2, []))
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
