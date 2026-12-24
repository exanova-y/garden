// How leaves take sunlight, after GPU Gems 3, chapter 4 (SpeedTree): light comes through
// them as well as off them (4.4.1), they are glossy near by (4.4.2), and their edges are
// smoothed by alpha to coverage (4.6). The chapter gives few formulas; the shapes of the
// lobes are the Shenzhen simulator's (photoreal/translucency.ts, default/camphorLeaves.ts).
import { ShaderChunk } from 'three'

const THROUGH = {
  amount: 0.55, // share of the sun on a leaf's far face that comes out of the near one
  toward: 0.9, // more of it, looking at the sun through the leaf
  narrow: 5, // how closely that follows the sun's direction
}
const GLOSS = {
  strength: 0.18,
  power: 18, // low, so a highlight is soft and not glassy
  // Share of it on these: their normals lean skyward (dissolve.js), so a whole plant would
  // catch the light at once.
  dull: { plants: /dandelion|fern/i, share: 0.25 },
  fade: [12, 36], // metres over which it goes; far off, small highlights only shimmer
}
// Leaves shrink in the small copies of their picture; each halving gives this much back.
const REGAIN = 0.2
const FULL = 1.4 // the same for needles, once each is finer than a pixel: more closes them into fronds

const f = (n) => n.toFixed(3)

/** GLSL: how many times over to count the alpha of `map` at `uv`, for what its small copies lost. */
export const regain = (map, uv) => `
  vec2 texels = ${uv} * vec2( textureSize( ${map}, 0 ) );
  vec2 across = dFdx( texels ), down = dFdy( texels );
  float halvings = max( 0.0, 0.5 * log2( max( dot( across, across ), dot( down, down ) ) ) );
  float regained = 1.0 + ${f(REGAIN)} * halvings;`

// The sunlight arrives already shadowed, so a leaf behind other leaves does not glow.
const DIRECT = `
#if defined( LEAF ) || defined( BLADE )
float leafShare = 1.0; // less where one point stands for bark too (detail.js)
vec3 throughLeaf( vec3 leaf ) {
  // Further through the pigment, so deeper in colour but no darker.
  vec3 deep = leaf * sqrt( leaf / max( max3( leaf ), 1e-3 ) );
  // The chapter's yellow is made from green, so only green leaves turn to it.
  float green = smoothstep( 0.0, 0.5, ( leaf.g - leaf.r ) / max( leaf.g, 1e-3 ) + 0.25 );
  // Green here is mostly needles, which are thick, so less comes through.
  return mix( deep, leaf.g * vec3( 0.9, 1.0, 0.2 ) * 0.6, green );
}
void RE_Direct_Leaf( const in IncidentLight light, const in vec3 position, const in vec3 normal, const in vec3 eye, const in vec3 coatNormal, const in PhysicalMaterial material, inout ReflectedLight result ) {
  RE_Direct_Physical( light, position, normal, eye, coatNormal, material, result );
  float sunward = saturate( - dot( eye, light.direction ) );
  #ifdef BLADE
  // Only transmission follows the actual bent ribbon. Its UV runs from 1 at the root to 0 at the tip.
  vec3 blade = normalize( cross( dFdx( position ), dFdy( position ) ) );
  float back = saturate( - dot( blade, light.direction ) );
  float through = back * ( 0.36 + 0.64 * sunward * sunward ) * ( 1.0 - vMapUv.y );
  result.directDiffuse += light.color * through * BRDF_Lambert( material.diffuseColor * vec3( 1.0, 0.90, 0.54 ) );
  #else
  float facing = dot( normal, light.direction );
  float through = ${f(THROUGH.amount)} * saturate( - facing ) + ${f(THROUGH.toward)} * pow( sunward, ${f(THROUGH.narrow)} );
  result.directDiffuse += light.color * leafShare * through * BRDF_Lambert( throughLeaf( material.diffuseColor ) );
  #ifdef FOXTAIL
  // The brush occupies the first 160 of 256 atlas columns. Its outer hairs catch the most light.
  float brush = 1.0 - step( 0.625, vMapUv.x );
  float hairs = smoothstep( 0.03, 0.24, abs( vMapUv.x - 0.3125 ) );
  float gold = brush * mix( 0.25, 1.5, hairs ) * sunward * sunward * sunward;
  result.directDiffuse += light.color * gold * BRDF_Lambert( material.diffuseColor * vec3( 1.0, 0.72, 0.28 ) );
  #elif defined( BACKLIT )
  // Other seeding grasses, lit from behind as the foxtails are, the whole plant alike: their
  // pictures do not say which part is hair. Broader than the foxtails', since stems glow too.
  float lit = BACKLIT * ( 0.35 * sunward + sunward * sunward * sunward );
  result.directDiffuse += light.color * lit * BRDF_Lambert( material.diffuseColor * vec3( 1.0, 0.72, 0.28 ) );
  #endif
  float gloss = pow( saturate( dot( normal, normalize( light.direction + eye ) ) ), ${f(GLOSS.power)} );
  gloss *= saturate( facing ) * ( 1.0 - sunward ) * ( 1.0 - smoothstep( ${f(GLOSS.fade[0])}, ${f(GLOSS.fade[1])}, - position.z ) );
  result.directSpecular += light.color * leafShare * gloss * LEAF * RECIPROCAL_PI;
  #endif
}
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf
#endif`

// three.js's own ramp starts at the cut-off and so eats half a pixel off every edge; this
// one is centred on it. Where there is one sample a pixel it is a plain cut-off.
const EDGE = `
#if defined( USE_ALPHATEST ) && defined( LEAF )
  #ifdef USE_MAP
  ${regain('map', 'vMapUv')}
  #ifdef NEEDLE
  // Too fine for that: far off they would close up into fronds. The mean alpha is the share of
  // a pixel they cover, which is what alpha to coverage wants.
  float covered = diffuseColor.a, fine = smoothstep( 0.5, 2.0, halvings );
  #endif
  diffuseColor.a *= regained;
  #endif
  diffuseColor.a = saturate( ( diffuseColor.a - alphaTest ) / max( fwidth( diffuseColor.a ), 1e-4 ) + 0.5 );
  #if defined( NEEDLE ) && defined( USE_MAP )
  diffuseColor.a = mix( diffuseColor.a, min( 1.0, ${f(FULL)} * covered ), fine );
  #endif
  if ( diffuseColor.a == 0.0 ) discard;
#else
${ShaderChunk.alphatest_fragment}
#endif`

ShaderChunk.lights_physical_pars_fragment += DIRECT
ShaderChunk.alphatest_fragment = EDGE

/** Makes a cut-out material a leaf's. It needs a canvas that has no alpha of its own. */
export function leafy(material) {
  const { strength, dull } = GLOSS
  const gloss = strength * (dull.plants.test(material.name) ? dull.share : 1)
  material.defines = { ...material.defines, LEAF: f(gloss) }
  if (/needle/i.test(material.name)) material.defines.NEEDLE = ''
  material.alphaToCoverage = true
  return material
}
