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

const f = (n) => n.toFixed(3)

// The sunlight arrives already shadowed, so a leaf behind other leaves does not glow.
const DIRECT = `
#ifdef LEAF
vec3 throughLeaf( vec3 leaf ) {
  // Passed twice through the pigment, so deeper in colour but no darker.
  vec3 deep = leaf * leaf / max( max3( leaf ), 1e-3 );
  // The chapter's yellow is made from green, so only green leaves turn to it.
  float green = smoothstep( 0.0, 0.5, ( leaf.g - leaf.r ) / max( leaf.g, 1e-3 ) + 0.25 );
  // Green here is mostly needles, which are thick, so less comes through.
  return mix( deep, leaf.g * vec3( 0.9, 1.0, 0.2 ) * 0.6, green );
}
void RE_Direct_Leaf( const in IncidentLight light, const in vec3 position, const in vec3 normal, const in vec3 eye, const in vec3 coatNormal, const in PhysicalMaterial material, inout ReflectedLight result ) {
  RE_Direct_Physical( light, position, normal, eye, coatNormal, material, result );
  float facing = dot( normal, light.direction );
  float sunward = saturate( - dot( eye, light.direction ) );
  float through = ${f(THROUGH.amount)} * saturate( - facing ) + ${f(THROUGH.toward)} * pow( sunward, ${f(THROUGH.narrow)} );
  result.directDiffuse += light.color * through * BRDF_Lambert( throughLeaf( material.diffuseColor ) );
  float gloss = pow( saturate( dot( normal, normalize( light.direction + eye ) ) ), ${f(GLOSS.power)} );
  gloss *= saturate( facing ) * ( 1.0 - sunward ) * ( 1.0 - smoothstep( ${f(GLOSS.fade[0])}, ${f(GLOSS.fade[1])}, - position.z ) );
  result.directSpecular += light.color * gloss * LEAF * RECIPROCAL_PI;
}
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf
#endif`

// three.js's own ramp starts at the cut-off and so eats half a pixel off every edge; this
// one is centred on it. Where there is one sample a pixel it is a plain cut-off.
const EDGE = `
#if defined( USE_ALPHATEST ) && defined( LEAF )
  #ifdef USE_MAP
  vec2 texels = vMapUv * vec2( textureSize( map, 0 ) );
  vec2 across = dFdx( texels ), down = dFdy( texels );
  float halvings = max( 0.0, 0.5 * log2( max( dot( across, across ), dot( down, down ) ) ) );
  diffuseColor.a *= 1.0 + ${f(REGAIN)} * halvings;
  #endif
  diffuseColor.a = saturate( ( diffuseColor.a - alphaTest ) / max( fwidth( diffuseColor.a ), 1e-4 ) + 0.5 );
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
  material.alphaToCoverage = true
  return material
}
