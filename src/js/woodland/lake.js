// The water meets the terrain by depth testing. World-space waves share the
// grove's clock so a still lake needs neither frames nor a reflection pass.
import { DataTexture, LinearFilter, Mesh, MeshBasicMaterial, RepeatWrapping } from 'three'
import { CELL, LAND, PERIOD } from '../grove/relief.js'
import { WATER } from '../grove/shore.js'
import { reeds } from './cattails.js'
import { SKY_COLOUR, skyUniforms } from './haze.js'
import { treesNear } from './stand.js'
import { DISPLACE, GERSTNER, WAVES, waveGrid, waveMap } from './waves.js'
import { windTime } from './wind.js'

// Cache a low relief of the banks and crowns. A reflected ray sees broad
// tree silhouettes through the ripples without drawing a second forest.
function banks() {
  const data = new Uint8Array(PERIOD * PERIOD * 4)
  const level = (height) => Math.max(0, Math.min(255, (height - WATER) * 6))
  for (let i = 0; i < LAND.length; i++) {
    data[4 * i] = level(LAND[i])
    data[4 * i + 1] = data[4 * i]
  }
  treesNear(-72, -50, PERIOD * CELL / 2, ({ x, z, height, kind }) => {
    const radius = Math.min(5, height * 0.23)
    for (let u = Math.floor(x - radius); u <= x + radius; u++)
      for (let v = Math.floor(z - radius); v <= z + radius; v++) {
        const r = Math.hypot(u - x, v - z) / radius
        if (r > 1) continue
        const i = 4 * (((v + PERIOD) % PERIOD) * PERIOD + (u + PERIOD) % PERIOD)
        const top = level(LAND[i / 4] + height * (1 - r * r * 0.67))
        if (top < data[i + 1]) continue
        data[i + 1] = top
        data[i + 2] = kind === 'aspen' ? 255 : 0
        // Gaps under the high aspen crowns let the far bank show through.
        if (r > 0.2) data[i + 3] = level(LAND[i / 4] + height * (kind === 'aspen' ? 0.38 : 0.09))
        else data[i + 3] = 0
      }
  })
  const map = new DataTexture(data, PERIOD, PERIOD)
  map.wrapS = map.wrapT = RepeatWrapping
  map.minFilter = map.magFilter = LinearFilter
  map.needsUpdate = true
  return map
}

const depth = `
  float depthAt(vec2 p) {
    vec2 uv = (p / ${CELL.toFixed(1)} + 0.5) / ${PERIOD.toFixed(1)};
    return max(0.0, ${WATER} - texture2D(land, uv).r * risen(p));
  }`

const surface = `${SKY_COLOUR}
  uniform sampler2D banks, gravel, reeds;
  uniform vec2 bedOrigin;
  uniform float bedSpan;
  float reedShade(vec2 p, vec3 ray) {
    vec2 uv = (p - bedOrigin) / bedSpan;
    float edge = max(abs(uv.x - 0.5), abs(uv.y - 0.5));
    if (edge >= 0.48) return 0.0;
    float shade = 0.0;
    for (int i = 0; i < 9; i++) {
      float d = float(i) * 0.24;
      float top = texture2D(reeds, uv + ray.xz * (d / bedSpan)).r * 2.0;
      shade = max(shade, smoothstep(0.0, 1.1, top - max(0.0, ray.y) * d) * (1.0 - 0.42 * d));
    }
    return shade * (1.0 - smoothstep(0.36, 0.48, edge));
  }
  vec3 reflected(vec2 p, vec3 ray, vec3 sky) {
    if (ray.y > 0.52) return sky;
    vec3 seen = sky;
    for (int i = 1; i <= 36; i++) {
      float d = float(i) * (1.8 + 0.062 * float(i));
      vec2 at = (p + ray.xz * d + 0.5) / ${PERIOD.toFixed(1)};
      vec4 rise = texture2D(banks, at);
      float y = max(0.1, ray.y * d);
      if (rise.g * 42.5 < y) continue;
      vec3 tint = mix(vec3(0.18, 0.25, 0.21), vec3(0.68, 0.50, 0.19), rise.b);
      if (rise.r * 42.5 > y) tint = vec3(0.40, 0.41, 0.26);
      else {
        if (rise.a * 42.5 > y) continue;
        vec2 crown = (p + ray.xz * d) * 0.34 + vec2(0.13, 0.38) * y;
        float leaves = textureLod(gravel, crown, 3.0).g;
        tint *= 0.62 + 1.4 * leaves;
      }
      seen = mix(tint, sky, 0.08 + d * 0.002);
      break;
    }
    return seen;
  }
  vec3 waterNormal(vec2 p, float depth, vec3 swell) {
    vec3 broad = wave(p, 1.0);
    vec2 fine = ripples(p) * (1.15 + 22.0 * broad.r + 8.0 * swell.z);
    vec2 slope = swell.xy + (broad.gb + fine) * waveStrength(depth);
    return normalize(vec3(-slope.x, 1.0, -slope.y));
  }
  const float IOR = 1.333;
  // GPU Gems 1, ch. 2. Trace back from the bed along the flat-water sun ray.
  // At the tilted surface only a narrow cone leads back to the morning sun.
  float caustic(vec2 bed, float depth, out float shadow) {
    vec3 up = -refract(-SUNWARD, vec3(0, 1, 0), 1.0 / IOR);
    vec2 entry = bed + up.xz * (depth / up.y);
    shadow = reedShade(entry, SUNWARD);
    float water = depthAt(entry);
    vec3 swell;
    gerstner(entry, waveStrength(water), swell);
    vec3 light = refract(up, -waterNormal(entry, water, swell), IOR);
    vec3 miss = light - SUNWARD;
    return exp(-10500.0 * dot(miss, miss)) * smoothstep(0.08, 0.23, min(water, depth)) * (1.0 - shadow);
  }
  vec3 water(vec3 toLake) {
    vec2 p = cameraPosition.xz + toLake.xz;
    vec3 ray = normalize(toLake);
    float depth = max(0.0, depthAt(p) + cameraPosition.y + toLake.y - (${WATER}));
    vec3 normal = waterNormal(p, depth, vSwell);
    vec3 bounce = reflect(ray, normal);
    vec3 sky = skyColour(bounce) * vec3(0.81, 0.92, 1.0);
    float sun = pow(max(0.0, dot(bounce, SUNWARD)), 1700.0);
    float fresnel = pow(1.0 - clamp(dot(-ray, normal), 0.0, 1.0), 4.0);
    vec3 reflection = reflected(p, bounce, sky);
    vec3 through = refract(ray, normal, 1.0 / IOR);
    vec2 bed = p + through.xz * (depth / -through.y);
    vec3 gravelBed = sqrt(texture2D(gravel, gravelAt(bed)).rgb) * vec3(0.82, 0.78, 0.59);
    float shadow;
    float beam = caustic(bed, depth, shadow) * (1.0 - smoothstep(6.0, 16.0, length(toLake)));
    gravelBed *= 1.0 + vec3(1.35, 1.21, 0.88) * beam;
    vec3 bottom = mix(gravelBed, vec3(0.095, 0.245, 0.25), 1.0 - exp(-4.0 * depth));
    float shade = reedShade(p, bounce);
    reflection = mix(reflection, vec3(0.21, 0.22, 0.12), shade);
    bottom *= 1.0 - 0.32 * shadow;
    float sheen = (0.17 + 0.78 * fresnel) * smoothstep(0.0, 0.1, depth);
    return mix(bottom, reflection, sheen) + vec3(1.0, 0.89, 0.65) * sun * (1.0 - shade);
  }`

export function lake(land, gravel, clearing) {
  const material = new MeshBasicMaterial()
  const skyline = banks()
  const waves = waveMap()
  const shared = clearing + depth + WAVES + GERSTNER
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, reeds, skyUniforms, {
      land, banks: { value: skyline }, waves: { value: waves }, gravel: { value: gravel }, elapsed: windTime,
    })
    shader.vertexShader = shared + shader.vertexShader.replace('#include <begin_vertex>', DISPLACE)
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', shared + surface + '\nvoid main() {')
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb = water(vAirRay);\n#include <fog_fragment>')
  }
  const water = new Mesh(waveGrid(), material)
  water.renderOrder = 1
  return water
}
