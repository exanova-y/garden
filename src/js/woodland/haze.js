// The sky, and the air between it and the eye. Distance fades to whatever sky lies behind
// a thing, sun's glow included, so the forest has no seam at the horizon. Everything here
// is in the colours of the screen: sky and haze are painted, not lit, and like the Shenzhen
// simulator's (photoreal/firmament.ts) they pass by the tone curve and the grade.
import { BackSide, Color, Mesh, ShaderChunk, ShaderMaterial, SphereGeometry, SRGBColorSpace } from 'three'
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

/** The dome of the sky, with the sun in it. */
export function sky() {
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 ray;
      void main() { ray = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
    fragmentShader: `varying vec3 ray;
      ${AIRLIGHT}
      ${DEVELOP}
      void main() {
        vec3 along = normalize( ray );
        vec3 colour = airlight( along );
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
