// What a phone's visitor can see, drawn once. They turn but never walk, so the forest is
// exposed as plates all round the eye, one a frame and out of sight, and turning the head
// then only turns the finished picture. The forest's own buffers are given back after.
import {
  Mesh,
  NoBlending,
  NormalBlending,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
  WebGLRenderTarget,
} from 'three'

const FIELD = 60 // degrees a plate spans, up and across
const FEATHER = 0.05 // share of a plate's width over which it thins into the one below
const TEXELS = { round: 1152, gaze: 1536 } // on a side; finer where the visitor first looks
// Degrees up and plates there: the fewest found that leave no gap (rendering.test.mjs).
const RINGS = [[0, 8], [-46, 6], [46, 6], [-90, 1], [90, 1]]
const SETTLE = 800 // milliseconds without a change before it is worth exposing
const RAD = Math.PI / 180

/**
 * The plates for every direction, most finely at `gaze` `{ yaw, pitch }`: a list of
 * `{ yaw, pitch, texels }`, later ones lying over earlier.
 */
export function plates(gaze) {
  const ring = (pitch, count) =>
    Array.from({ length: count }, (_, i) => {
      const yaw = gaze.yaw + (i / count) * 2 * Math.PI
      return { yaw, pitch: pitch * RAD, texels: TEXELS.round }
    })
  const round = RINGS.flatMap(([pitch, count]) => ring(pitch, count))
  return [...round, { yaw: gaze.yaw, pitch: gaze.pitch, texels: TEXELS.gaze }]
}

/** Whether a plate shows a direction at full strength, clear of its feathered edge. */
export function covers({ yaw, pitch }, direction) {
  const eye = lens({ yaw, pitch })
  const { x, y, z } = direction.clone().applyQuaternion(eye.quaternion.invert())
  const edge = Math.tan((FIELD / 2) * RAD) * (1 - 2 * FEATHER)
  return z < 0 && Math.abs(x / z) <= edge && Math.abs(y / z) <= edge
}

function lens({ yaw, pitch }) {
  const camera = new PerspectiveCamera(FIELD, 1, 0.1, 1200)
  camera.rotation.set(pitch, yaw, 0, 'YXZ')
  return camera
}

const VERTEX = `varying vec2 at;
  void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`
// The plates hold finished screen colours, so nothing is converted on the way.
const show = (map, alpha, blending) =>
  new ShaderMaterial({
    ...{ uniforms: { map: { value: map } }, vertexShader: VERTEX, blending },
    ...{ depthTest: false, depthWrite: false, transparent: true },
    fragmentShader: `uniform sampler2D map; varying vec2 at;
      void main() {
        vec2 rim = min( at, 1.0 - at ) / ${FEATHER.toFixed(3)};
        gl_FragColor = vec4( texture2D( map, at ).rgb, ${alpha} ); }`,
  })

export class Panorama {
  /**
   * `draw(camera, target)` draws the forest; `done()` is called when all is exposed.
   * `gaze` is as for `plates`.
   */
  constructor(renderer, { gaze, draw, done }) {
    Object.assign(this, { renderer, draw, done, whole: false, timer: 0, turn: 0 })
    this.scene = new Scene()
    this.flat = new OrthographicCamera(-0.5, 0.5, 0.5, -0.5, -1, 1)
    this.plates = plates(gaze).map((plate, order) => {
      const { texels } = plate
      const print = new WebGLRenderTarget(texels, texels, { depthBuffer: false })
      const material = show(print.texture, 'clamp( min( rim.x, rim.y ), 0.0, 1.0 )', NormalBlending)
      const mesh = new Mesh(new PlaneGeometry(1, 1), material)
      const camera = lens(plate)
      mesh.quaternion.copy(camera.quaternion)
      mesh.position.copy(new Vector3(0, 0, -1).applyQuaternion(camera.quaternion))
      mesh.scale.setScalar(2 * Math.tan((FIELD / 2) * RAD))
      mesh.renderOrder = order
      this.scene.add(mesh)
      return { camera, print, texels }
    })
  }

  /** Exposes it all, or all again, once the forest has stopped changing. */
  expose(eye) {
    this.whole = false
    const turn = ++this.turn
    clearTimeout(this.timer)
    this.timer = setTimeout(() => this.next(eye.clone(), turn, 0), SETTLE)
  }

  next(eye, turn, i) {
    if (turn !== this.turn) return
    if (i === this.plates.length) {
      this.film.dispose()
      this.film = null
      this.whole = true
      this.done()
      return
    }
    const { camera, print, texels } = this.plates[i]
    // One many-sampled target serves every plate in turn. Marked as a headset's, so that
    // three.js finishes the colours in it as it would on the canvas.
    if (!this.film) {
      this.film = new WebGLRenderTarget(texels, texels, { samples: 4, colorSpace: SRGBColorSpace })
      Object.assign(this.film, { isXRRenderTarget: true }).texture.internalFormat = 'RGBA8'
      this.sheet = new Mesh(new PlaneGeometry(1, 1), show(this.film.texture, '1.0', NoBlending))
    }
    this.film.setSize(texels, texels)
    camera.position.copy(eye)
    this.draw(camera, this.film)
    this.renderer.setRenderTarget(print)
    this.renderer.render(this.sheet, this.flat)
    this.renderer.setRenderTarget(null)
    requestAnimationFrame(() => this.next(eye, turn, i + 1))
  }

  /** The panorama as `camera` sees it; only its direction and lens count. */
  render(camera) {
    this.eye ??= new PerspectiveCamera()
    this.eye.copy(camera, false).position.set(0, 0, 0)
    this.renderer.render(this.scene, this.eye)
  }
}

/** Gives back what a scene holds on the graphics card; three.js sends it again if needed. */
export function release(scene) {
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return
    mesh.geometry.dispose()
    if (mesh.isInstancedMesh) mesh.dispose()
    for (const value of Object.values(mesh.material)) if (value?.isTexture) value.dispose()
  })
}
