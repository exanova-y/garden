// Wind, after GPU Gems 3, chapter 6 ("GPU-Generated Procedural Wind Animations for Trees"):
// no physics, but sums of waves that look like it. The chapter's trunks sway too; ours stand
// still and only their branches move. Its trees have bones; ours do not, so a branch is known by its
// direction from the trunk and its height. Every vertex at a point then moves alike, bark or
// leaf, and nothing parts. The chapter leaves out leaves and plants; theirs is our own.
import { MeshStandardMaterial, Vector2 } from 'three'
import { BANDS } from './bands.js'
import { falloffGlsl } from './falloff.js'

const FORCE = 0.12 // how hard it blows: scales every movement below
const TOWARD = [0.86, 0.5] // the way it blows, x and z, of length 1
const SPEED = 5 // metres a second at which gusts travel
const LONG = 60 // metres from one gust to the next
const BRANCH = 0.09 // radians a branch swings
const SHAKE = 0.05 // metres a leaf moves on its twig
const REACH = BANDS[0] // metres to a tree at which it is still: its model changes there
const RISE = 4 // seconds in which the wind gets up, and
const FALL = 3 // in which it dies down
const DROP = 0.07 // strength also lost each second, or the last of it, too weak to see, would take 15

const air = { value: new Vector2(0, 0) } // seconds, and strength from 0 (still) to 1
const held = { value: new Vector2(1e9, 1e9) } // foot of the tree whose low boughs carry things

const f = (n) => n.toFixed(4)
const GUST = `uniform vec2 air, held;
  const vec2 toward = vec2(${f(TOWARD[0])}, ${f(TOWARD[1])});
  // Strength of the wind at a place, 0 to 1: a gust with a ragged front, and lulls.
  float gustAt(vec2 at) {
    float along = dot(at, toward) - ${f(SPEED)} * air.x;
    float across = dot(at, vec2(-toward.y, toward.x));
    float wave = sin(along * ${f((2 * Math.PI) / LONG)} + 1.4 * sin(across * 0.13));
    return air.y * (0.45 + 0.3 * wave + 0.25 * sin(along * 0.037 + across * 0.05)); }
`
// Added to what is projected and not to "transformed": shadows are kept (sunlight.js) and
// looked up from "transformed", so a leaf takes the shade of its resting place, unflickering.
const MOVE = (blown) => `#include <project_vertex>
  if (air.y > 0.0) {
    #ifdef USE_INSTANCING
    mat4 frame = instanceMatrix;
    #else
    mat4 frame = modelMatrix;
    #endif
    vec2 root = frame[3].xz;
    float tall = length(frame[1].xyz);
    float phase = dot(root, vec2(7.3, 11.9));
    vec3 blown = vec3(0.0);
    ${blown}
    mvPosition.xyz += mat3(viewMatrix) * (${f(FORCE)} * blown);
    gl_Position = projectionMatrix * mvPosition;
  }`

// A stem bends as a rod held at its foot: by the square of the height, dipping as it leans.
const BEND = (share) => `
    float lean = ${f(share)} * (gustAt(root) + 0.22 * air.y * sin(3.1 * air.x + phase));
    float bend = lean * transformed.y * transformed.y;
    blown = tall * vec3(bend * toward.x, -0.5 * bend * lean, bend * toward.y);`

const SWAY = (leaf) => `
    float near = ${falloffGlsl('distance(cameraPosition.xz, root)', REACH)};
    if (near > 0.0) {
      float t = air.x;
      float power = gustAt(root);
      vec3 arm = mat3(frame) * vec3(transformed.x, 0.0, transformed.z); // metres out from the trunk

      // Downwind of the trunk a branch flaps, upwind it is pressed up to it, sideways it swings round.
      float out1 = length(arm.xz);
      vec2 way = arm.xz / max(out1, 1e-3);
      float facing = dot(way, toward);
      float own = phase + dot(way, vec2(2.3, 3.1)) + 13.0 * (transformed.y - 0.5 * out1 / tall);
      float press = 0.6 + 0.3 * sin(1.1 * t + phase);
      float flap = 0.6 * sin(2.1 * t + own) + 0.4 * sin(3.7 * t + 1.9 * own);
      float a = mix(flap, 0.3 * flap - 0.6 * press, clamp(1.0 - facing, 0.0, 1.0) * power);
      float b = 0.7 * sin(1.7 * t + 1.3 * own) + 0.3 * press;
      float swing = ${f(BRANCH)} * power * smoothstep(0.02, 0.08, out1 / tall);
      if (distance(root, held) < 0.1) swing *= smoothstep(0.35, 0.6, transformed.y);
      vec3 turned = mix(vec3(0.0, a * facing, 0.0), b * vec3(-way.y, 0.0, way.x), 1.0 - abs(facing));
      blown += swing * out1 * turned;
      ${
        leaf
          ? `vec3 rest = (frame * vec4(transformed, 1.0)).xyz;
      blown += ${f(SHAKE)} * power * sin(t * vec3(5.3, 6.7, 4.6) + rest.yzx * 2.1 + rest.zxy * 1.3);`
          : ''
      }
      blown *= near;
    }`

function blow(shader, blown) {
  Object.assign(shader.uniforms, { air, held })
  shader.vertexShader = GUST + shader.vertexShader.replace('#include <project_vertex>', MOVE(blown))
}

/** Bends an instanced plant, 1 tall; `share` is how far its tip goes, as a share of its height. */
export const bending = (share) => (shader) => blow(shader, BEND(share))

/** Moves a tree's bark; also for what is drawn on the bark in the tree's own frame. */
export const swaying = (shader) => blow(shader, SWAY(false))

/** Makes a tree's material move. The plain depth material (occlusion.js) moves with it. */
export function windblown(material) {
  const { leaf } = material.userData
  const shape = (material.userData.shape = (shader) => blow(shader, SWAY(leaf)))
  material.onBeforeCompile = (shader, renderer) => {
    // What every lit material shares (occlusion.js) hangs on the prototype.
    MeshStandardMaterial.prototype.onBeforeCompile.call(material, shader, renderer)
    shape(shader)
  }
  material.customProgramCacheKey = () => `windblown ${Boolean(leaf)}`
}

/** Keeps the low boughs of a tree still, for things hung from them. One tree at a time. */
export const hold = ({ x, z }) => held.value.set(x, z)

/**
 * Moves the air on by `seconds`, its strength easing toward `strength`; returns the
 * strength now, 0 once it has died down.
 */
export function wind(seconds, strength) {
  const now = air.value
  const gap = strength - now.y
  now.y += gap * (1 - Math.exp(-seconds / (gap > 0 ? RISE : FALL)))
  if (gap < 0) now.y = Math.max(strength, now.y - DROP * seconds)
  if (now.y > 0) now.x += seconds
  return now.y
}
