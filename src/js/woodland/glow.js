// A faint glow over the finished picture, as in "Toward Photorealism in Virtual Botany"
// (GPU Gems 2, section 1.6): a Gaussian-blurred copy laid thinly over the sharp frame, so
// the whole scene is a little diffused and the sky blooms round leaves and branches.
// The forest is still drawn straight to the canvas, which keeps its antialiasing, tones
// and haze; the glow reads the canvas back afterwards.
import {
  FramebufferTexture,
  HalfFloatType,
  LinearFilter,
  Matrix3,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RGBFormat,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
} from 'three'
import { SKY_GLOW, skyUniforms } from './haze.js'
import { FULLSCREEN } from './horizon.glsl.js'

const DIFFUSE = 0.1 // share of the blurred copy in the picture, everywhere
const BLOOM = 0.3 // further share where bright sky is near
const SIGMA = 0.011 // of the picture's height: the Gaussian's standard deviation
const SHRINK = 4 // the copy is blurred at a quarter of the size each way

// The copy made small. Its alpha is the chapter's luminous mask: the sun's glare and bright
// cloud (haze.js), where nothing near stands in front, so sunlit paper does not bloom.
const REDUCE = `uniform sampler2D frame; uniform sampler2D depth; uniform vec2 texel;
  uniform vec2 lens; uniform mat3 turn; varying vec2 vUv;
  ${SKY_GLOW}
  void main() {
    vec4 sum = vec4(0.0);
    for (int i = 0; i < 4; i++) {
      vec2 at = vUv + texel * vec2(i % 2 == 0 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0);
      sum += vec4(texture2D(frame, at).rgb, step(1.0, texture2D(depth, at).r));
    }
    sum /= 4.0;
    vec3 ray = turn * vec3((vUv * 2.0 - 1.0) * lens, -1.0);
    gl_FragColor = vec4(sum.rgb, sum.a * skyGlow(ray));
  }`

const BLUR = `uniform sampler2D small; uniform vec2 along; uniform float sigma; varying vec2 vUv;
  void main() {
    vec4 sum = vec4(0.0); float total = 0.0;
    int reach = int(ceil(2.5 * sigma));
    for (int i = -reach; i <= reach; i++) {
      float weight = exp(-0.5 * float(i * i) / (sigma * sigma));
      sum += weight * texture2D(small, vUv + along * float(i)); total += weight;
    }
    gl_FragColor = sum / total;
  }`

// Mixed in, not added, so the picture is never brighter than its brightest part. Mixed here
// and not by the canvas's blending, whose 8 bits leave contour rings in a smooth sky; the
// noise, under one step, hides the canvas's own rounding.
const LAY = `uniform sampler2D frame; uniform sampler2D small; uniform float amount; varying vec2 vUv;
  void main() {
    vec4 soft = texture2D(small, vUv);
    float share = amount * (${DIFFUSE.toFixed(3)} + ${BLOOM.toFixed(3)} * soft.a);
    float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
    gl_FragColor = vec4(mix(texture2D(frame, vUv).rgb, soft.rgb, share) + noise / 255.0, 1.0);
  }`

const pass = (fragmentShader, uniforms) => {
  const settings = { depthTest: false, depthWrite: false, vertexShader: FULLSCREEN }
  const mesh = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ ...settings, fragmentShader, uniforms }))
  mesh.frustumCulled = false
  return mesh
}

export class Glow {
  /** `depth` is a picture of what is near (occlusion.js); `amount` scales the glow, 0 for none. */
  constructor(renderer, depth, amount = 1) {
    Object.assign(this, { renderer, amount, flat: new OrthographicCamera(), size: new Vector2() })
    // Finer than the canvas's 8 bits, whose rounding the blur would spread.
    const options = { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false }
    this.small = [new WebGLRenderTarget(1, 1, options), new WebGLRenderTarget(1, 1, options)]
    this.reduce = pass(REDUCE, {
      ...skyUniforms,
      frame: { value: null },
      depth: { value: depth },
      texel: { value: new Vector2() },
      lens: { value: new Vector2() },
      turn: { value: new Matrix3() },
    })
    this.blur = pass(BLUR, { small: { value: null }, along: { value: new Vector2() }, sigma: { value: 1 } })
    const sharp = this.reduce.material.uniforms.frame
    this.lay = pass(LAY, { frame: sharp, small: { value: this.small[0].texture }, amount: { value: amount } })
  }

  /** Lays the glow over what `camera` drew on the canvas; call it in the same frame. */
  render(camera) {
    if (!this.amount) return
    const { renderer, small } = this
    const { lens, turn } = this.reduce.material.uniforms
    const rise = Math.tan((camera.fov * Math.PI) / 360)
    this.fit()
    // Keep the same angular spread with the wider lenses of the baked cube.
    this.blur.material.uniforms.sigma.value = (SIGMA * this.size.height * Math.tan(Math.PI / 6)) / (rise * SHRINK)
    lens.value.set(rise * camera.aspect, rise)
    turn.value.setFromMatrix4(camera.matrixWorld)
    renderer.setRenderTarget(null)
    renderer.copyFramebufferToTexture(this.frame)
    this.run(this.reduce, small[0])
    const { small: from, along } = this.blur.material.uniforms
    const { width, height } = small[0]
    from.value = small[0].texture
    along.value.set(1 / width, 0)
    this.run(this.blur, small[1])
    from.value = small[1].texture
    along.value.set(0, 1 / height)
    this.run(this.blur, small[0])
    this.run(this.lay, null)
  }

  run(mesh, to) {
    this.renderer.setRenderTarget(to)
    this.renderer.render(mesh, this.flat)
  }

  fit() {
    const { width, height } = this.renderer.getDrawingBufferSize(this.size)
    if (this.frame?.image.width === width && this.frame.image.height === height) return
    this.frame?.dispose()
    this.frame = new FramebufferTexture(width, height)
    // The canvas has no alpha (scene.js), and a copy may not ask for more than it has.
    const format = { format: RGBFormat, internalFormat: 'RGB8' }
    Object.assign(this.frame, format, { minFilter: LinearFilter, magFilter: LinearFilter })
    for (const each of this.small) each.setSize(Math.ceil(width / SHRINK), Math.ceil(height / SHRINK))
    const { frame, texel } = this.reduce.material.uniforms
    frame.value = this.frame
    texel.value.set(1 / width, 1 / height)
  }
}
