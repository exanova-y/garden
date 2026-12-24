// One colour balance over all that is lit, before the tone curve, after the Shenzhen
// simulator's (photoreal/grade.ts). It is what makes trees from one maker, plants from
// another and the home page's own pictures look taken by the same camera.
import { ShaderChunk } from 'three'

const GRADE = {
  exposure: 1.06,
  contrast: 1.07, // about mid-grey, in stops
  saturation: 0.95, // the maples are near the edge of what a screen can show
  warmth: 0.02, // red up and blue down, throughout
  shade: 0.07, // the opposite, in the shadows only
}

// The colour map over the finished picture, sky and haze included, in the colours of the
// screen. Its tools are GPU Gems 1, chapter 22's: Levels for each channel, and mixing
// between channels. The values are our own, chosen by eye (examples/20-colour-maps.jpg)
// after the look of Kodachrome slides, with the shade kept open; no film was measured.
const MAP = {
  cool: 0.13, // green that leans to olive turned toward blue-green, and orange deepened
  saturation: 1.1,
  black: [0.015, 0.015, 0], // Levels, red, green and blue: what becomes black,
  gamma: [0.86, 0.87, 0.82], // below 1 opens the shade,
  low: [0.012, 0.02, 0.05], // and the darkest and lightest that come out
  high: [1, 0.985, 0.94],
  contrast: 0.3, // share of an S-curve
}

const f = (n) => n.toFixed(4)
const vec = (values) => `vec3( ${values.map(f).join(', ')} )`

/** GLSL for `vec3 develop( vec3 colour )`, the colour map. Drawn last, by haze.js. */
export const DEVELOP = `
vec3 develop( vec3 colour ) {
  colour.b += ${f(MAP.cool)} * ( colour.g - colour.r + 0.25 * ( 1.0 - colour.r ) * colour.g );
  colour = mix( vec3( dot( colour, vec3( 0.222, 0.707, 0.071 ) ) ), colour, ${f(MAP.saturation)} );
  colour = clamp( ( colour - ${vec(MAP.black)} ) / ${vec(MAP.black.map((v) => 1 - v))}, 0.0, 1.0 );
  colour = pow( colour, ${vec(MAP.gamma)} );
  colour = mix( colour, colour * colour * ( 3.0 - 2.0 * colour ), ${f(MAP.contrast)} );
  return mix( ${vec(MAP.low)}, ${vec(MAP.high)}, colour );
}`

ShaderChunk.tonemapping_pars_fragment += `
vec3 grade( vec3 light ) {
  const vec3 WEIGHTS = vec3( 0.2126, 0.7152, 0.0722 );
  light *= ${f(GRADE.exposure)} * vec3( ${f(1 + GRADE.warmth)}, 1.0, ${f(1 - GRADE.warmth)} );
  light = 0.18 * pow( max( light, 0.0 ) / 0.18, vec3( ${f(GRADE.contrast)} ) );
  light = max( mix( vec3( dot( light, WEIGHTS ) ), light, ${f(GRADE.saturation)} ), 0.0 );
  float dark = 1.0 - smoothstep( 0.0, 0.18, dot( light, WEIGHTS ) );
  return light * mix( vec3( 1.0 ), vec3( ${f(1 - GRADE.shade)}, 1.0, ${f(1 + GRADE.shade)} ), dark );
}`
ShaderChunk.tonemapping_fragment = `
#if defined( TONE_MAPPING )
  gl_FragColor.rgb = toneMapping( grade( gl_FragColor.rgb ) );
#endif`
