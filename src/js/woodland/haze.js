// The sky, and the air between it and the eye. Distance fades to whatever sky lies behind
// a thing, sun's glow included, so the forest has no seam at the horizon. Everything here
// is in the colours of the screen: sky and haze are painted, not lit, and like the Shenzhen
// simulator's (photoreal/firmament.ts) they pass by the tone curve and the grade.
import {
  BackSide,
  Color,
  LinearFilter,
  Mesh,
  RepeatWrapping,
  ShaderChunk,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
} from 'three'
import { BANDS } from './bands.js'
import { DEVELOP } from './grade.js'
import { TOWARD } from './sunlight.js'

const SKY = {
  horizon: '#f0dcb8',
  middle: '#b9cbd6',
  zenith: '#6f9fce',
  sun: '#ffebc0',
}
const GLOW = {
  low: 0.8, // how far the horizon under the sun turns to its colour
  wide: 0.4, // the brightening of the sky around it
  close: 0.55, // the halo at its edge
}
// The photographed sky (examples/scripts/woodland-sky.mjs) over the painted one, after GPU
// Gems 2, chapter 1 (1.6.1): its share where it is clear of its own horizon. The painted sky
// stays beneath, since distance fades to it, and the two meet low down where they are alike.
const CLOUDS = {
  share: 0.85,
  sunward: 0.55, // less of it toward the sun, where the photograph is all white glare
  deepen: 1.35, // a power: its blue made deeper, its white left white
}
// Per metre: how much of a thing the air hides, and how many times more against the sun.
const AIR = { density: 0.0011, sunward: 1.6 }

const f = (n) => n.toFixed(5)
const vec = (values) => `vec3( ${values.map(f).join(', ')} )`
const paint = (hex) => vec(Object.values(new Color(hex).getRGB({ r: 0, g: 0, b: 0 }, SRGBColorSpace)))

const AIRLIGHT = `
const vec3 SUNWARD = ${vec(TOWARD.toArray())};
/** The sky's colour along a ray, without the sun's own disc. */
vec3 airlight( vec3 ray ) {
  float rise = max( ray.y, 0.0 );
  vec3 colour = mix( ${paint(SKY.horizon)}, ${paint(SKY.middle)}, smoothstep( 0.02, 0.34, rise ) );
  colour = mix( colour, ${paint(SKY.zenith)}, smoothstep( 0.12, 0.8, rise ) );
  float round_ = max( dot( ray, SUNWARD ), 0.0 );
  float under = max( dot( normalize( ray.xz + 1e-5 ), normalize( SUNWARD.xz ) ), 0.0 );
  float glow = ${f(GLOW.low)} * pow( under, 4.0 ) * exp( - 4.0 * rise );
  glow += ${f(GLOW.wide)} * pow( round_, 7.0 ) + ${f(GLOW.close)} * pow( round_, 90.0 );
  return mix( colour, ${paint(SKY.sun)}, min( glow, 1.0 ) );
}`

/** For a pass's uniforms: the photographed sky, and whether it has arrived. */
export const skyUniforms = { skyMap: { value: null }, skyOn: { value: 0 } }
const PHOTO = `uniform sampler2D skyMap; uniform float skyOn;
// Across: round from the sun, which is in the middle. Up: the horizon to the zenith.
vec2 skyPlace( vec3 ray ) {
  float turn = atan( ray.x, - ray.z ) - ${f(Math.atan2(TOWARD.x, -TOWARD.z))};
  return vec2( fract( 0.5 + turn / 6.2831853 ), clamp( asin( clamp( ray.y, 0.0, 1.0 ) ) / 1.5707963, 0.002, 0.998 ) );
}`

export const SKY_COLOUR = `${PHOTO}
vec3 skyColour(vec3 along) {
  vec2 at = skyPlace(along);
  float clear = texture2D(skyMap, vec2(at.x, 0.5 * at.y)).g;
  vec3 photo = pow(texture2D(skyMap, vec2(at.x, 0.5 + 0.5 * at.y)).rgb, vec3(${f(CLOUDS.deepen)}));
  float glare = smoothstep(0.55, 0.97, dot(along, SUNWARD));
  return mix(airlight(along), photo, ${f(CLOUDS.share)} * (1.0 - ${f(CLOUDS.sunward)} * glare) * skyOn * clear);
}`
/** GLSL for `float skyGlow( vec3 ray )`: how luminous the sky is that way, 0 to 1 (glow.js). Needs `skyUniforms`. */
export const SKY_GLOW = `${PHOTO}
float skyGlow( vec3 ray ) {
  vec2 at = skyPlace( normalize( ray ) );
  return skyOn * texture2D( skyMap, vec2( at.x, 0.5 * at.y ) ).r;
}`

// Read by every material the fog touches, whichever module made it.
ShaderChunk.fog_pars_vertex += `
#ifdef USE_FOG
  varying vec3 vAirRay;
#endif`
ShaderChunk.fog_vertex += `
#ifdef USE_FOG
  vAirRay = mvPosition.xyz * mat3( viewMatrix );
#endif`
ShaderChunk.fog_pars_fragment += `
#ifdef USE_FOG
  varying vec3 vAirRay;
  ${AIRLIGHT}
#endif
${DEVELOP}`
ShaderChunk.fog_fragment = `
#ifdef USE_FOG
  vec3 airRay = normalize( vAirRay );
  float against = pow( max( dot( airRay, SUNWARD ), 0.0 ), 2.0 );
  float seen = exp( - length( vAirRay ) * ${f(AIR.density)} * ( 1.0 + ${f(AIR.sunward)} * against ) );
  // The far edge still closes wholly, where the trees end.
  seen *= 1.0 - smoothstep( fogNear, fogFar, vFogDepth );
  gl_FragColor.rgb = mix( airlight( airRay ), gl_FragColor.rgb, seen );
#endif
// Not while trees are photographed onto cards (detail.js): those are developed when drawn.
#ifdef TONE_MAPPING
  gl_FragColor.rgb = develop( gl_FragColor.rgb );
#endif`

/** The dome of the sky, with the sun in it; `changed` is called when its photograph has arrived. */
export function sky(changed) {
  skyUniforms.skyMap.value = new TextureLoader().load('/assets/woodland/sky.webp', () => {
    skyUniforms.skyOn.value = 1
    changed()
  })
  // Screen colours, as the painted sky's are; no smaller copies, which would seam where it wraps.
  Object.assign(skyUniforms.skyMap.value, {
    wrapS: RepeatWrapping,
    minFilter: LinearFilter,
    generateMipmaps: false,
  })
  const material = new ShaderMaterial({
    uniforms: skyUniforms,
    side: BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 ray;
      void main() { ray = ( modelMatrix * vec4( position, 1.0 ) ).xyz - cameraPosition; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
    fragmentShader: `varying vec3 ray;
      ${AIRLIGHT}
      ${SKY_COLOUR}
      ${DEVELOP}
      void main() {
        vec3 along = normalize( ray );
        vec3 colour = skyColour( along );
        // Half a degree across, as it is, with a soft rim.
        colour = mix( colour, vec3( 1.0, 0.99, 0.94 ), smoothstep( 0.99990, 0.99997, dot( along, SUNWARD ) ) );
        // Less than one step of colour, so the long gradient shows no bands.
        float grain = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
        gl_FragColor = vec4( develop( colour ) + ( grain - 0.5 ) / 255.0, 1.0 );
      }`,
  })
  const dome = new Mesh(new SphereGeometry(BANDS.at(-1) * 2, 48, 24), material)
  dome.renderOrder = -1
  return dome
}
