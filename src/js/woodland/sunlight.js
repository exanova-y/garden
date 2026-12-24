// The light of the forest: one low fall sun through the canopy, and the sky and lit leaves
// filling its shade. The sun's shadow is kept in two maps, after the cascades of the
// Shenzhen simulator (Daylight.tsx): a sharp one near the eye, reused until the eye or a caster moves, and a
// wide one drawn only when the trees are counted again. three.js's own SunLight redraws
// all its cascades whenever the head turns, which this many leaves cannot afford.
import { DirectionalLight, HemisphereLight, Matrix4, ShaderChunk, Vector3 } from 'three'
import { BANDS } from './bands.js'

const SUN = {
  azimuth: 150, // compass degrees, with -z as north: behind the visitor's right shoulder, onto the notes they face
  elevation: 34, // degrees above the horizon: a late fall morning in Waterloo
  colour: '#ffdfae',
  strength: 5,
}
// Under a fall canopy the fill is as much lit leaves as sky, so it is warm, not blue.
const FILL = { above: '#f6e8cf', below: '#a98256', strength: 2.1 }
// Share of the sun a shadow takes away. Leaves let some through, so it is not all.
const SHADE = 0.86
// Share of the sun that reaches the ground on average, used where no map is drawn, so the
// shade thins into the distance instead of stopping at a line.
const DAPPLE = 0.4
const STANDOFF = 130 // metres from the middle of a map to its light

const small = globalThis.matchMedia?.('(pointer: coarse)').matches
const NEAR = { radius: 24, texels: 2048, bias: -0.0004, normalBias: 0.03 }
const WIDE = { radius: BANDS[1], texels: small ? 2048 : 4096, bias: -0.0008, normalBias: 0.1 }

// Independent update rates, after SpeedTree (GPU Gems 3 §4.3.2). Layer zero
// remains the main view. Only the wide map includes the second band of trees.
const LOCAL = 1
const DISTANT = 2
const SHIFT = 2 // metres, within the near map's 4.3 m blend zone

const RAD = Math.PI / 180
/** From the ground toward the sun. */
export const TOWARD = new Vector3(
  Math.sin(SUN.azimuth * RAD) * Math.cos(SUN.elevation * RAD),
  Math.sin(SUN.elevation * RAD),
  -Math.cos(SUN.azimuth * RAD) * Math.cos(SUN.elevation * RAD),
)

// Every lit material reads its sunlight here, so one change serves all of them. Light 0 is
// the sun; light 1 gives no light and only carries the wide map.
const LOOKUP =
  /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*;/
const map = (i) => `getShadow( directionalShadowMap[ ${i} ],
  directionalLightShadows[ ${i} ].shadowMapSize, directionalLightShadows[ ${i} ].shadowIntensity,
  directionalLightShadows[ ${i} ].shadowBias, directionalLightShadows[ ${i} ].shadowRadius,
  vDirectionalShadowCoord[ ${i} ] )`
const within = (i, from) => `1.0 - smoothstep( ${from}, 0.49,
  max( abs( vDirectionalShadowCoord[ ${i} ].x - 0.5 ), abs( vDirectionalShadowCoord[ ${i} ].y - 0.5 ) ) )`
const BLEND = `
  #if NUM_DIR_LIGHT_SHADOWS == 2 && UNROLLED_LOOP_INDEX == 0
  if ( directLight.visible && receiveShadow ) {
    float wide = mix( ${DAPPLE.toFixed(2)}, ${map(1)}, ${within(1, '0.34')} );
    directLight.color *= mix( wide, ${map(0)}, ${within(0, '0.40')} );
  }
  #endif`

function patch() {
  const chunk = ShaderChunk.lights_fragment_begin
  if (!LOOKUP.test(chunk)) throw new Error('sunlight.js: three.js has changed its shadow lookup')
  ShaderChunk.lights_fragment_begin = chunk.replace(LOOKUP, BLEND)
}

function beam(strength, { radius, texels, bias, normalBias }) {
  const light = new DirectionalLight(SUN.colour, strength)
  light.position.copy(TOWARD).multiplyScalar(STANDOFF)
  light.castShadow = true
  Object.assign(light.shadow, { bias, normalBias, intensity: SHADE })
  light.shadow.mapSize.setScalar(texels)
  const box = { left: -radius, right: radius, top: radius, bottom: -radius }
  Object.assign(light.shadow.camera, box, { near: 1, far: 2 * STANDOFF + radius })
  light.shadow.camera.updateProjectionMatrix()
  return light
}

const TO_LIGHT = new Matrix4().lookAt(TOWARD, new Vector3(), new Vector3(0, 1, 0))
const FROM_LIGHT = TO_LIGHT.clone().invert()

/** Centres a map on the eye in whole texels, so shadow edges do not crawl as it moves. */
function centre(light, { radius, texels }, eye) {
  const texel = (2 * radius) / texels
  const at = new Vector3(eye.x, 0, eye.z).applyMatrix4(FROM_LIGHT)
  at.x = Math.round(at.x / texel) * texel
  at.y = Math.round(at.y / texel) * texel
  light.target.position.copy(at.applyMatrix4(TO_LIGHT))
  light.position.copy(light.target.position).addScaledVector(TOWARD, STANDOFF)
}

export class Sunlight {
  constructor(scene) {
    patch()
    this.near = beam(SUN.strength, NEAR)
    this.wide = beam(0, WIDE)
    this.lastSwing = -Infinity
    this.near.shadow.camera.layers.set(LOCAL)
    this.wide.shadow.camera.layers.set(DISTANT)
    this.near.shadow.autoUpdate = this.wide.shadow.autoUpdate = false
    const fill = new HemisphereLight(FILL.above, FILL.below, FILL.strength)
    scene.add(fill, this.near, this.near.target, this.wide, this.wide.target)
    /** The same light without shadows, for photographing trees onto cards (detail.js). */
    this.lights = [fill, this.near.clone()]
    this.lights[1].castShadow = false
  }

  /** Static casters go in both maps, moving ornaments in the local map only. */
  include(root, distant) {
    root.traverse((mesh) => {
      if (!mesh.isMesh) return
      if (mesh.castShadow && !distant?.has(mesh)) mesh.layers.enable(LOCAL)
      if (distant && (mesh.castShadow || distant.has(mesh))) {
        mesh.layers.enable(DISTANT)
        mesh.castShadow = true
      }
    })
    this.near.shadow.needsUpdate = true
  }

  follow(eye) {
    if (this.at && Math.hypot(eye.x - this.at.x, eye.z - this.at.z) < SHIFT) return
    this.at = { x: eye.x, z: eye.z }
    centre(this.near, NEAR, eye)
    this.near.shadow.needsUpdate = true
  }

  /** Slow-moving paper crosses about one local shadow texel in an eighth of a second. */
  swing(seconds) {
    if (!this.near.shadow.needsUpdate && seconds - this.lastSwing < 0.125) return
    this.lastSwing = seconds
    this.near.shadow.needsUpdate = true
  }

  /** A new census replaces casters in both maps. */
  recast(eye) {
    centre(this.wide, WIDE, eye)
    this.wide.shadow.needsUpdate = this.near.shadow.needsUpdate = true
  }
}
