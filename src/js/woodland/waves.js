// GPU Gems 1, ch. 1. Each texel stores a height and its two analytic derivatives.
// Whole cycles across the tile let waves pass through its edges without a seam.
import { DataTexture, LinearFilter, LinearMipmapLinearFilter, PlaneGeometry, RepeatWrapping } from 'three'
import { BANDS } from './bands.js'
import { TOWARD } from './gale.js'

const SIZE = 128
const TILE = 16 // metres
const STEP = 0.25 // metres between vertices within 24 m
const TAU = 2 * Math.PI
// Wavelength and amplitude in metres, direction relative to the wind in radians, phase.
export const SWELL = [
  [4.8, 0.012, 0, 0.7],
  [3.1, 0.008, -0.64, 3.1],
  [2.2, 0.005, 0.82, 1.6],
]
export const STEEPNESS = 0.14 // sum of horizontal slope amplitudes, below 1 to keep crests from folding
// Cycles along x and z, amplitude in metres, phase in radians.
const MODES = [
  [3, 2, 0.007, 0], [4, 1, 0.005, 1.1], [2, 4, 0.004, 3.2],
  [5, 3, 0.003, 2.6], [4, -2, 0.002, 0.8], [1, 5, 0.002, 4.5],
  [6, 1, 0.0018, 5.7], [3, 6, 0.0016, 1.9], [6, 4, 0.0012, 3.8],
]
const RANGE = [0.032, 0.064, 0.064]

export function waveMap() {
  const pixels = new Uint8Array(SIZE * SIZE * 4)
  for (let i = 0; i < SIZE * SIZE; i++) {
    const u = (i % SIZE + 0.5) / SIZE
    const v = (Math.floor(i / SIZE) + 0.5) / SIZE
    let h = 0, dx = 0, dz = 0
    for (const [x, z, amplitude, phase] of MODES) {
      const angle = TAU * (u * x + v * z) + phase
      h += amplitude * Math.sin(angle)
      const slope = TAU / TILE * amplitude * Math.cos(angle)
      dx += slope * x
      dz += slope * z
    }
    pixels[4 * i] = Math.round(128 + 127 * h / RANGE[0])
    pixels[4 * i + 1] = Math.round(128 + 127 * dx / RANGE[1])
    pixels[4 * i + 2] = Math.round(128 + 127 * dz / RANGE[2])
    pixels[4 * i + 3] = 255
  }
  const map = new DataTexture(pixels, SIZE, SIZE)
  map.wrapS = map.wrapT = RepeatWrapping
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

// Only the still, outer skirt has long triangles. Keep it past the last trees.
export function waveGrid() {
  const width = 54
  const grid = new PlaneGeometry(width, width, width / STEP, width / STEP).rotateX(-Math.PI / 2)
  const p = grid.attributes.position
  const stretch = (x) => x + Math.sign(x) * Math.max(0, (Math.abs(x) - 24) / 3) ** 3 * BANDS.at(-1)
  for (let i = 0; i < p.count; i++) p.setXYZ(i, stretch(p.getX(i)), 0, stretch(p.getZ(i)))
  return grid
}

export const WAVES = `
  uniform sampler2D waves;
  uniform float elapsed;
  varying vec3 vSwell;
  float waveStrength(float depth) { return smoothstep(0.0, 0.26, depth); }
  vec3 wave(vec2 p, float scale) {
    // Gravity wave phase speed scales with the square root of wavelength.
    vec2 drift = vec2(${TOWARD.join(', ')}) * elapsed * (2.5 * inversesqrt(scale));
    vec3 sampleAt = texture2D(waves, (p - drift) * (scale / ${TILE.toFixed(1)})).rgb;
    return (sampleAt * 255.0 - 128.0) * vec3(${RANGE.join(', ')}) / 127.0;
  }
  vec2 ripples(vec2 p) {
    return wave(p, 6.3).gb + 0.95 * wave(p.yx, 19.1).bg;
  }`

// The tangent vectors follow the horizontal motion too. The height map rides
// on top in world space, so its slopes add after projecting back onto xz.
export const GERSTNER = `
  void crest(vec2 p, vec2 dir, float k, float amplitude, float phase,
             inout vec3 offset, inout vec3 dx, inout vec3 dz) {
    float angle = k * dot(p, dir) - sqrt(9.81 * k) * elapsed + phase;
    float s = sin(angle), c = cos(angle);
    float steep = ${STEEPNESS / SWELL.length};
    offset.xz += dir * (steep / k) * c;
    offset.y += amplitude * s;
    vec3 derivative = vec3(-steep * dir.x * s, k * amplitude * c, -steep * dir.y * s);
    dx += derivative * dir.x;
    dz += derivative * dir.y;
  }
  vec3 gerstner(vec2 p, float amount, out vec3 swell) {
    vec3 offset = vec3(0.0), dx = vec3(0.0), dz = vec3(0.0);
    ${SWELL.map(([length, amplitude, turn, phase]) => {
      const angle = Math.atan2(TOWARD[1], TOWARD[0]) + turn
      const dir = `vec2(${Math.cos(angle)}, ${Math.sin(angle)})`
      return `crest(p, ${dir}, ${TAU / length}, ${amplitude}, ${phase}, offset, dx, dz);`
    }).join('\n    ')}
    vec3 n = cross(vec3(0, 0, 1) + amount * dz, vec3(1, 0, 0) + amount * dx);
    swell = vec3(-n.xz / n.y, amount * offset.y);
    return amount * offset;
  }\n`

export const DISPLACE = `#include <begin_vertex>
  vec2 p = position.xz + modelMatrix[3].xz;
  float nearWave = 1.0 - smoothstep(16.0, 24.0, distance(cameraPosition.xz, p));
  float amount = nearWave * waveStrength(depthAt(p));
  vec3 offset = gerstner(p, amount, vSwell);
  transformed += offset;
  transformed.y += wave(p + offset.xz, 1.0).r * amount;`
