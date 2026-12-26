// The forest floor as a geometry clipmap (GPU Gems 2, chapter 2): three nested grids round
// the eye, level 0 finest, each next one twice as coarse and twice as wide. The grids never
// change; the vertex shader reads heights from a texture. The chapter refills a window of
// each level's texture as the eye moves; here one period of the ground fits whole in one
// texture, so moving uploads nothing.
import {
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  Mesh,
  MeshStandardMaterial,
  RedFormat,
  RepeatWrapping,
  RGBAFormat,
  ShaderChunk,
} from 'three'
import { CELL, CLEARING, LAND, PERIOD, SOIL } from '../grove/relief.js'
import { RANGE, ROAD, VERGE, WATER } from '../grove/shore.js'
import { lake } from './lake.js'
import { falloffGlsl } from './falloff.js'
import { N, pieces, placed } from './rings.js'
import { AGES } from './tint.js'

/** Metres between points at levels 0, 1 and 2; the last reaches past the fog (bands.js). */
export const LEVELS = [CELL, 2 * CELL, 4 * CELL]
const BLEND = (N - 1) / 10 // cells inside a level's edge over which it becomes the coarser one
const BUMPS = 60 // metres from the eye at which the photograph's relief has faded out (falloff.js)
// Past where turf is sown (sward.js) the dirt takes the grass's colours, or from a height the
// meadow would end in a line: metres over which it turns, how far, and how much darker than a
// lit blade, since blades shade one another and flat ground does not.
const MEADOW = { from: 36, to: 55, share: 0.9, shade: 0.6 }
const TILE = 3 // metres the floor's photograph covers (Poly Haven forest_ground_06)

/** Height in red, its slope along x and z in green and blue: one period, a point a cell. */
function landMap() {
  const data = new Uint16Array(PERIOD * PERIOD * 4)
  const at = (x, z) => LAND[((z + PERIOD) % PERIOD) * PERIOD + ((x + PERIOD) % PERIOD)]
  for (let z = 0; z < PERIOD; z++)
    for (let x = 0; x < PERIOD; x++) {
      const slope = [at(x + 1, z) - at(x - 1, z), at(x, z + 1) - at(x, z - 1)]
      const texel = [at(x, z), slope[0] / (2 * CELL), slope[1] / (2 * CELL), SOIL[z * PERIOD + x]]
      texel.forEach((v, k) => (data[4 * (z * PERIOD + x) + k] = DataUtils.toHalfFloat(v)))
    }
  const map = new DataTexture(data, PERIOD, PERIOD, RGBAFormat, HalfFloatType)
  map.wrapS = map.wrapT = RepeatWrapping
  map.minFilter = map.magFilter = LinearFilter
  map.needsUpdate = true
  return map
}

const float = (n) => n.toFixed(6)

// The clearing's levelling, as in grove/relief.js: its share of the height, and its change
// per metre outward.
const CLEAR = `uniform sampler2D land; varying vec2 landAt;
  vec2 gravelAt(vec2 p) { return p / 3.4; }
  float risen(vec2 at) {
    float t = clamp((distance(at, vec2(${float(CLEARING.x)}, ${float(CLEARING.z)})) - ${float(CLEARING.level)}) / ${float(CLEARING.full - CLEARING.level)}, 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t); }\n`

const HEIGHTS = `${CLEAR}
  float heightOf(ivec2 cell, float size) {
    ivec2 texel = cell * int(size / ${float(CELL)} + 0.5);
    texel -= ${PERIOD} * ivec2(floor(vec2(texel) / ${float(PERIOD)})); // GLSL's % is undefined below zero
    return texelFetch(land, texel, 0).r * risen(vec2(cell) * size); }\n`

// The photograph's bumps, fainter with distance, where they would only shimmer.
const RELIEF = ShaderChunk.normal_fragment_maps.replace(
  'mapN.xy *= normalScale;',
  `if (grit > 0.0) mapN = mix(mapN, texture2D(stones, gravelUV).xyz * 2.0 - 1.0, grit);
   mapN.xy *= normalScale * ${falloffGlsl('distance(landAt, cameraPosition.xz)', BUMPS)};`,
)

// A point the coarser level lacks lies on one of its edges, between the two ends of it.
const RISE = `#include <begin_vertex>
  float size = modelMatrix[0][0];
  landAt = (modelMatrix * vec4(position, 1.0)).xz;
  ivec2 cell = ivec2(floor(landAt / size + 0.5));
  ivec2 off = (cell & 1) * ivec2(1, -1);
  float coarse = 0.5 * (heightOf(cell + off, size) + heightOf(cell - off, size));
  vec2 out2 = abs(landAt - cameraPosition.xz) / size;
  float blend = clamp((max(out2.x, out2.y) - ${float((N - 1) / 2 - 1 - BLEND)}) / ${float(BLEND)}, 0.0, 1.0);
  transformed.y = mix(heightOf(cell, size), coarse, blend);`

const UV = `#include <uv_vertex>
  vec2 photo = (mod(modelMatrix[3].xz, ${float(TILE)}) + position.xz * modelMatrix[0][0]) / ${float(TILE)};
  #ifdef USE_MAP
    vMapUv = vec2(photo.x, -photo.y);
  #endif
  #ifdef USE_NORMALMAP
    vNormalMapUv = vec2(photo.x, -photo.y);
  #endif`

// Read for each pixel, at the finest level's detail whatever the grid's.
const LEAN = `${CLEAR}
  uniform sampler2D road, gravel, stones;
  vec3 landNormal() {
    vec3 here = texture2D(land, (landAt / ${float(CELL)} + 0.5) / ${float(PERIOD)}).rgb;
    vec2 away = landAt - vec2(${float(CLEARING.x)}, ${float(CLEARING.z)});
    float d = max(length(away), 0.001);
    float t = clamp((d - ${float(CLEARING.level)}) / ${float(CLEARING.full - CLEARING.level)}, 0.0, 1.0);
    vec2 slope = here.gb * risen(landAt) + here.r * 6.0 * t * (1.0 - t) / ${float(CLEARING.full - CLEARING.level)} * away / d;
    return normalize((viewMatrix * vec4(-slope.x, 1.0, -slope.y, 0.0)).xyz); }\n`

const vec3 = (rgb) => `vec3(${rgb.map(float).join(', ')})`
// The height map, read at two scales, stands in for the drifts of age (tint.js): patches
// tens of metres and a few metres across, from green through to straw.
const GRASSED = `#include <map_fragment>
  float meadow = ${float(MEADOW.share)} * smoothstep(${float(MEADOW.from)}, ${float(MEADOW.to)}, distance(landAt, cameraPosition.xz));
  float broad = texture2D(land, (landAt / ${float(CELL)} + 0.5) / ${float(PERIOD)}).a;
  float fine = texture2D(land, (landAt.yx * 5.3 / ${float(CELL)} + 0.5) / ${float(PERIOD)}).a;
  float aged = clamp(0.42 + 0.3 * broad + 0.45 * fine, 0.0, 1.0);
  vec3 grass = mix(${vec3(AGES[0])}, ${vec3(AGES[1])}, smoothstep(0.0, 0.55, aged));
  grass = mix(grass, ${vec3(AGES[2])}, smoothstep(0.55, 1.0, aged)) * (${float(MEADOW.shade)} + 0.12 * fine);
  vec2 terrainUV = (landAt / ${float(CELL)} + 0.5) / ${float(PERIOD)};
  float shore = texture2D(land, terrainUV).r * risen(landAt) - (${float(WATER)});
  float track = texture2D(road, terrainUV).r * ${float(RANGE)};
  float uneven = clamp(diffuseColor.g - 0.14, -0.1, 0.3);
  float lane = 1.0 - smoothstep(1.23, ${float(VERGE + 0.3)}, track + uneven);
  float beach = 1.0 - smoothstep(0.01, 0.26, shore + uneven * 0.35);
  float grit = max(lane, beach);
  vec2 gravelUV = gravelAt(landAt);
  diffuseColor.rgb = mix(diffuseColor.rgb, grass, meadow);
  if (grit > 0.0) {
    vec3 stone = texture2D(gravel, gravelUV).rgb * vec3(0.53, 0.54, 0.51);
    float wheel = 1.0 - smoothstep(0.05, 0.54, abs(track - 0.81 + uneven));
    stone *= (0.82 + 0.18 * wheel) * mix(1.0, 0.55, beach);
    diffuseColor.rgb = mix(diffuseColor.rgb, stone, grit);
  }`

export class Terrain {
  constructor(scene, material, gravel, stones) {
    const road = new DataTexture(ROAD, PERIOD, PERIOD, RedFormat)
    road.wrapS = road.wrapT = RepeatWrapping
    road.minFilter = road.magFilter = LinearFilter
    road.needsUpdate = true
    const land = { value: landMap() }
    this.water = lake(land, gravel, CLEAR)
    scene.add(this.water)
    // Also run on the plain material that stands in for the depth picture (occlusion.js).
    const shape = (material.userData.shape = (shader) => {
      shader.uniforms.land = land
      shader.vertexShader =
        HEIGHTS +
        shader.vertexShader.replace('#include <begin_vertex>', RISE).replace('#include <uv_vertex>', UV)
    })
    material.onBeforeCompile = (shader, renderer) => {
      MeshStandardMaterial.prototype.onBeforeCompile.call(material, shader, renderer)
      shape(shader)
      Object.assign(shader.uniforms, { road: { value: road }, gravel: { value: gravel }, stones: { value: stones } })
      const normal = ShaderChunk.normal_fragment_begin.replace('normalize( vNormal )', 'landNormal()')
      shader.fragmentShader =
        LEAN +
        shader.fragmentShader
          .replace('#include <normal_fragment_begin>', normal)
          .replace('#include <normal_fragment_maps>', RELIEF)
          .replace('#include <map_fragment>', GRASSED)
    }
    material.customProgramCacheKey = () => 'terrain'
    const { blocks, seams, middle, trims } = pieces()
    this.trims = trims
    this.levels = LEVELS.map((size, n) => {
      const add = (geometry) => {
        const mesh = new Mesh(geometry, material)
        mesh.receiveShadow = true
        mesh.scale.set(size, 1, size)
        mesh.userData.skipDepth = n > 0 // past where occlusion is seen
        scene.add(mesh)
        return mesh
      }
      const meshes = [...blocks, seams, n ? trims[0][0] : middle].map(add)
      return { size, meshes }
    })
  }

  /** Lays the levels round the eye again; each moves only by two of its own cells. */
  follow(eye) {
    this.water.position.set(Math.round(eye.x), WATER, Math.round(eye.z))
    let lean = null
    for (const { size, meshes } of this.levels) {
      const [x, z] = [placed(eye.x, size), placed(eye.z, size)]
      for (const mesh of meshes) mesh.position.set(x.corner, 0, z.corner)
      if (lean) meshes.at(-1).geometry = this.trims[lean[0]][lean[1]]
      lean = [x.lean, z.lean]
    }
  }
}
