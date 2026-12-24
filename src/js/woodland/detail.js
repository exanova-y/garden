// Levels of detail. A tree is drawn as downloaded when near (0), simplified further
// off (1), and as two crossed flat cards far away (2). The cards are photographs of
// the simplified tree taken here at load, so a new model needs none drawn for it.
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  DoubleSide,
  OrthographicCamera,
  Scene,
  WebGLRenderTarget,
} from 'three'

const TILE = [256, 512] // pixels of one tree's photograph

/** Two upright planes crossed at the trunk, 1 tall, showing tile `i` of `n`. */
function cross(reach, i, n) {
  const [u0, u1] = [i / n, (i + 1) / n]
  const position = []
  const uv = []
  for (const [dx, dz] of [
    [reach, 0],
    [0, reach],
  ]) {
    position.push(-dx, 0, -dz, dx, 0, dz, dx, 1, dz, -dx, 1, -dz)
    uv.push(u0, 0, u1, 0, u1, 1, u0, 1)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7])
  return geometry
}

/**
 * Card parts for a species' shapes: one `{ geometry, material }` per shape, lit as
 * `lights` (cloned) light the simplified tree seen from the side.
 */
export function cards(renderer, shapes, lights) {
  const n = shapes.length
  const target = new WebGLRenderTarget(TILE[0] * n, TILE[1], {
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
  })
  const [colour, alpha] = [renderer.getClearColor(new Color()), renderer.getClearAlpha()]
  renderer.setRenderTarget(target)
  renderer.setClearColor(0x000000, 0)
  renderer.clear()
  target.scissorTest = true
  shapes.forEach((shape, i) => {
    const scene = new Scene()
    for (const light of lights) scene.add(light.clone())
    for (const { geometry, material } of shape.levels[1]) scene.add(new Mesh(geometry, material))
    const camera = new OrthographicCamera(-shape.reach, shape.reach, 1, 0, 0.1, 20)
    camera.position.set(0, 0, 10)
    target.viewport.set(TILE[0] * i, 0, TILE[0], TILE[1])
    target.scissor.copy(target.viewport)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
  })
  renderer.setRenderTarget(null)
  renderer.setClearColor(colour, alpha)
  // Lighting is in the photograph, so the card itself is unlit. The cut-out is lower
  // than a leaf's: thin crowns thin further in the small copies used far away.
  const material = new MeshBasicMaterial({ map: target.texture, alphaTest: 0.3, side: DoubleSide })
  return shapes.map((shape, i) => ({ geometry: cross(shape.reach, i, n), material }))
}
