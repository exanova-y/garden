// Plants that dissolve into the distance instead of popping, after GPU Gems 2, chapter 1
// (1.2.1, "Simulating Alpha Transparency via Dissolve"): alpha is weighed against Perlin
// noise, so no blending and no sorting is needed. Each plant has its own vanishing distance.
import { DataTexture, InstancedBufferAttribute, MeshStandardMaterial, RedFormat, RepeatWrapping, LinearFilter } from 'three'
import { draw } from './stand.js'
import { bending } from './wind.js'

const SIDE = 64 // texels of the noise on a side
const PATCH = 0.4 // metres it covers, so its grain is a few centimetres
export const ONSET = 0.75 // share of the vanishing distance at which a plant starts to go

/** Perlin's gradient noise on a lattice of `waves` cells that wraps, about -1 to 1. */
function perlin(u, v, waves) {
  const [x, y] = [u * waves, v * waves]
  const [ix, iy] = [Math.floor(x), Math.floor(y)]
  const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10)
  const lean = (i, j) => {
    const angle = draw((ix + i) % waves, (iy + j) % waves, 80 + waves) * Math.PI * 2
    return Math.cos(angle) * (x - ix - i) + Math.sin(angle) * (y - iy - j)
  }
  const mix = (a, b, t) => a + (b - a) * t
  const [fx, fy] = [ease(x - ix), ease(y - iy)]
  return mix(mix(lean(0, 0), lean(1, 0), fx), mix(lean(0, 1), lean(1, 1), fx), fy)
}

/**
 * The noise as bytes 0 to 254, every level equally common, so a plant half gone has lost
 * half of itself. Never 255: at its vanishing distance all of a plant is gone.
 */
export function grain() {
  const noise = Float64Array.from({ length: SIDE * SIDE }, (_, i) => {
    const [u, v] = [(i % SIDE) / SIDE, Math.floor(i / SIDE) / SIDE]
    return perlin(u, v, 8) + 0.5 * perlin(u, v, 16) + 0.25 * perlin(u, v, 32)
  })
  const bytes = new Uint8Array(noise.length)
  const order = [...noise.keys()].sort((a, b) => noise[a] - noise[b])
  order.forEach((i, rank) => (bytes[i] = Math.floor((rank / noise.length) * 255)))
  return bytes
}

let map = null
function noiseMap() {
  if (map) return map
  map = new DataTexture(grain(), SIDE, SIDE, RedFormat)
  map.wrapS = map.wrapT = RepeatWrapping
  // No smaller copies: averaged noise is all one grey, and a plant would go at a stroke.
  map.minFilter = map.magFilter = LinearFilter
  map.needsUpdate = true
  return map
}

const vertex = (fadeIn) => `#include <project_vertex>
  vec3 foot = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 here = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
  float rangeToFoot = distance(cameraPosition.xz, foot.xz);
  gone = clamp((rangeToFoot / vanish - ${ONSET}) / ${1 - ONSET}, 0.0, 1.0);
  ${fadeIn ? `gone = max(gone, 1.0 - smoothstep(${fadeIn[0].toFixed(2)}, ${fadeIn[1].toFixed(2)}, rangeToFoot));` : ''}
  grainAt = vec2(here.x + 0.7 * here.z, here.y + 0.3 * here.z) / ${PATCH};`

// A cut-out leaf is one sheet seen from both sides, and three.js turns its normal toward the
// eye: seen from beneath it would be lit as if by the ground, near black. Light comes through
// a leaf, so its normal is kept on the sky's side and leaned upward, as the grass's are.
const SKYWARD = `#include <normal_fragment_begin>
  vec3 sky = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  normal = normalize(normal * (dot(normal, sky) < 0.0 ? -1.0 : 1.0) + 0.6 * sky);`

/**
 * Makes an instanced mesh dissolve, and lights its leaves from above if it has any. Returns
 * the attribute that holds, for each instance, the distance from the eye in metres at which
 * nothing of it is left. `bend`, if the wind moves it, is how far (wind.js).
 */
export function dissolving(mesh, bend = 0, fadeIn) {
  const vanish = new InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count), 1)
  mesh.geometry.setAttribute('vanish', vanish)
  // Also run on the plain material that stands in for the depth picture (occlusion.js).
  const shape = (mesh.material.userData.shape = (shader) => {
    shader.uniforms.grain = { value: noiseMap() }
    shader.vertexShader =
      'attribute float vanish; varying float gone; varying vec2 grainAt;\n' +
      shader.vertexShader.replace('#include <project_vertex>', vertex(fadeIn))
    shader.fragmentShader =
      'uniform sampler2D grain; varying float gone; varying vec2 grainAt;\n' +
      shader.fragmentShader.replace(
        '#include <alphatest_fragment>',
        '#include <alphatest_fragment>\n  if (texture2D(grain, grainAt).r < gone) discard;',
      )
    if (bend) bending(bend)(shader)
  })
  mesh.material.onBeforeCompile = (shader, renderer) => {
    // What every lit material shares (occlusion.js) hangs on the prototype.
    MeshStandardMaterial.prototype.onBeforeCompile.call(mesh.material, shader, renderer)
    shape(shader)
    // Both sides of a solid blade share the tuft's skyward normal for diffuse light.
    if (mesh.material.defines.BLADE)
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\n  normal *= faceDirection;')
    else if (mesh.material.alphaTest > 0)
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', SKYWARD)
  }
  mesh.material.customProgramCacheKey = () => `dissolving ${bend} ${fadeIn ?? ''}`
  return vanish
}
