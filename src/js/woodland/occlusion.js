// Ambient occlusion: the fill light (sunlight.js) reaches creases in bark, the inside of a
// crown and the foot of a tuft less than open ground. As in the Shenzhen simulator
// (photoreal/occlusion.ts) it darkens indirect light only. three.js's GTAOPass would see
// each cut-out leaf as a solid card and need the frame drawn through another stage, which
// changes the haze; here a depth picture is taken first and materials read the result.
import {
  DepthTexture,
  HalfFloatType,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NearestFilter,
  OrthographicCamera,
  PlaneGeometry,
  RGFormat,
  ShaderChunk,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
} from 'three'
import { BANDS } from './bands.js'
import { APPLY, DECLARE, FULLSCREEN, GATHER, SMOOTH } from './horizon.glsl.js'

// Metres over which things shade each other, as in the simulator, and how much that grows
// per metre from the eye, so a crown across the clearing still shades its own inside.
const SPREAD = [0.6, 0.06]
const STRENGTH = 1.4 // above 1 darkens; as in the simulator
const FADE = [0.6 * BANDS[0], 0.85 * BANDS[0]] // metres; only the nearest trees are in the depth picture
const SAMPLES = { SLICES: 3, STEPS: 4 }

const shared = { horizonMap: { value: null }, horizonOn: { value: 0 } }

// Every lit material, whichever module made it, reads the same two values.
function patch() {
  ShaderChunk.aomap_pars_fragment += DECLARE
  ShaderChunk.aomap_fragment += APPLY
  MeshStandardMaterial.prototype.onBeforeCompile = (shader) => Object.assign(shader.uniforms, shared)
}

const target = (options) =>
  new WebGLRenderTarget(1, 1, { minFilter: NearestFilter, magFilter: NearestFilter, ...options })

function pass(fragmentShader, uniforms, defines = {}) {
  const settings = { depthTest: false, depthWrite: false, vertexShader: FULLSCREEN }
  const material = new ShaderMaterial({ ...settings, fragmentShader, uniforms, defines })
  const mesh = new Mesh(new PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  return mesh
}

export class Occlusion {
  constructor(renderer) {
    patch()
    this.renderer = renderer
    this.stand = new Map() // material → the plain one that stands in for it
    this.flat = new OrthographicCamera()
    this.size = new Vector2()
    this.depth = target({ depthTexture: new DepthTexture(1, 1) })
    this.rough = target({ format: RGFormat, type: HalfFloatType, depthBuffer: false })
    this.smooth = this.rough.clone()
    const texel = { value: new Vector2() }
    this.gather = pass(
      GATHER,
      {
        depth: { value: this.depth.depthTexture },
        texel,
        lens: { value: new Vector2() },
        clip: { value: new Vector2() },
        spread: { value: new Vector2(...SPREAD) },
        strength: { value: STRENGTH },
        fade: { value: new Vector2(...FADE) },
      },
      SAMPLES,
    )
    this.blur = pass(SMOOTH, { rough: { value: this.rough.texture }, texel })
    shared.horizonMap.value = this.smooth.texture
  }

  /**
   * Draws the scene with occlusion, on the canvas or a render target. `far` are meshes too
   * distant for it to be seen on.
   */
  render(scene, camera, far, to = null) {
    this.fit(camera, to)
    this.picture(scene, camera, far)
    this.run(this.gather, this.rough)
    this.run(this.blur, this.smooth)
    this.renderer.setRenderTarget(to)
    shared.horizonOn.value = 1
    this.renderer.render(scene, camera)
    shared.horizonOn.value = 0
  }

  run(mesh, to) {
    this.renderer.setRenderTarget(to)
    this.renderer.render(mesh, this.flat)
  }

  /** Half the canvas each way: the smoothing hides it, at a quarter of the cost. */
  fit(camera, to) {
    const { width, height } = to ?? this.renderer.getDrawingBufferSize(this.size)
    const [w, h] = [Math.ceil(width / 2), Math.ceil(height / 2)]
    for (const each of [this.depth, this.rough, this.smooth]) each.setSize(w, h)
    const { texel, lens, clip } = this.gather.material.uniforms
    texel.value.set(1 / w, 1 / h)
    const rise = Math.tan((camera.fov * Math.PI) / 360)
    lens.value.set(rise * camera.aspect, rise)
    clip.value.set(camera.near, camera.far)
  }

  /** The depth of everything lit and near, leaves cut out, with nothing shaded. */
  picture(scene, camera, far) {
    const { shadowMap } = this.renderer
    const [drawn, hidden] = [[], []]
    scene.traverseVisible((mesh) => {
      if (!mesh.isMesh) return
      const { material } = mesh
      if (
        material.isMeshStandardMaterial &&
        !material.transparent &&
        !far.has(mesh) &&
        !mesh.userData.skipDepth
      )
        drawn.push([mesh, material])
      else hidden.push(mesh)
    })
    for (const [mesh, material] of drawn) mesh.material = this.plain(material)
    for (const mesh of hidden) mesh.visible = false
    // Shadows wait for the real frame, after the original materials are restored.
    shadowMap.autoUpdate = false
    this.renderer.setRenderTarget(this.depth)
    this.renderer.render(scene, camera)
    shadowMap.autoUpdate = true
    for (const mesh of hidden) mesh.visible = true
    for (const [mesh, material] of drawn) mesh.material = material
  }

  plain(material) {
    if (!this.stand.has(material)) {
      const plain = new MeshBasicMaterial({ colorWrite: false, fog: false })
      // Shaders that move or cut away what is drawn do the same here (terrain.js, dissolve.js).
      const { shape } = material.userData
      if (shape) {
        plain.onBeforeCompile = shape
        plain.customProgramCacheKey = () => material.customProgramCacheKey()
      }
      this.stand.set(material, plain)
    }
    const stand = this.stand.get(material)
    const { side, alphaTest, visible } = material
    const map = alphaTest > 0 ? material.map : null
    // Pictures arrive after their materials (grove/piles.js).
    if (stand.map !== map) stand.needsUpdate = true
    return Object.assign(stand, { side, alphaTest, visible, map })
  }
}
