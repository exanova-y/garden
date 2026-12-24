// Levels of detail. A tree is drawn as downloaded when near (0), simplified further
// off (1), and as two crossed flat cards far away (2). The cards are photographs of
// the simplified tree taken here at load, so a new model needs none drawn for it.
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  GLSL3,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  WebGLRenderTarget,
} from 'three'
import { leafy, regain } from './foliage.js'

const TILE = [256, 512] // pixels of one tree's photograph

/** Two upright planes crossed at the trunk, 1 tall, showing tile `i` of `n`. */
function cross(reach, i, n) {
  const [u0, u1] = [i / n, (i + 1) / n]
  const position = []
  const uv = []
  const normal = []
  for (const [dx, dz] of [
    [reach, 0],
    [0, reach],
  ]) {
    position.push(-dx, 0, -dz, dx, 0, dz, dx, 1, dz, -dx, 1, -dz)
    uv.push(u0, 0, u1, 0, u1, 1, u0, 1)
    for (let k = 0; k < 4; k++) normal.push(dz ? -1 : 0, 0, dx ? 1 : 0)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7])
  return geometry
}

/** Photographs a part's own colour, and beside it which way each point faces and if it is leaf. */
function lens({ map, color, alphaTest, side, userData }) {
  return new ShaderMaterial({
    glslVersion: GLSL3,
    side,
    defines: map ? { PICTURED: '' } : {},
    uniforms: { map: { value: map }, tone: { value: color }, cut: { value: alphaTest }, leaf: { value: Number(Boolean(userData.leaf)) } },
    vertexShader: `out vec2 at; out vec3 facing;
      void main() { at = uv; facing = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 tone; uniform float cut; uniform float leaf;
      in vec2 at; in vec3 facing;
      layout( location = 0 ) out vec4 colour; layout( location = 1 ) out vec4 way;
      void main() {
        colour = vec4( tone, 1.0 );
        #ifdef PICTURED
          ${regain('map', 'at')}
          colour *= texture( map, at );
          colour.a *= regained;
        #endif
        if ( colour.a < cut ) discard;
        colour.a = 1.0;
        way = vec4( normalize( facing ) * ( gl_FrontFacing ? 0.5 : - 0.5 ) + 0.5, leaf );
      }`,
  })
}

// Around a tree the photographs are empty, so in their small copies what is left of a
// thin twig is divided by the share of it that is there, or its edge would go dark.
const PAINT = `#include <map_fragment>
  diffuseColor.rgb /= max( sampledDiffuseColor.a, 0.01 );
  // Of the two planes one is always seen well; the other, near edge on, a bright streak.
  diffuseColor.a *= smoothstep( 0.35, 0.6, abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ) );`
// Many leaves share a point far off. The mean of their directions is left short of 1, as
// its light is then the mean of theirs; made whole again, a crown would shine like a wall.
const FACE = `#include <normal_fragment_maps>
  vec4 shot = texture2D( way, vMapUv );
  shot /= max( sampledDiffuseColor.a, 0.01 );
  leafShare = shot.a;
  vec3 turned = shot.rgb * 2.0 - 1.0;
  vec3 upright = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz;
  vec3 aside = cross( upright, normal * faceDirection );
  normal = turned.x * aside + turned.y * upright + turned.z * normal;`

/** A card is lit where it stands, as the trees before it are, whichever way it is turned. */
function print([map, way]) {
  // The cut-out is lower than a leaf's: thin crowns thin further in the small copies far away.
  const material = leafy(new MeshStandardMaterial({ map, roughness: 1, alphaTest: 0.3, side: DoubleSide }))
  material.onBeforeCompile = (shader, renderer) => {
    // What every lit material shares (occlusion.js) hangs on the prototype.
    MeshStandardMaterial.prototype.onBeforeCompile.call(material, shader, renderer)
    shader.uniforms.way = { value: way }
    shader.fragmentShader = `uniform sampler2D way;\n${shader.fragmentShader}`
      .replace('#include <map_fragment>', PAINT)
      .replace('#include <normal_fragment_maps>', FACE)
  }
  material.customProgramCacheKey = () => 'card'
  return material
}

/** Card parts for a species' shapes: one `{ geometry, material }` per shape. */
export function cards(renderer, shapes) {
  const n = shapes.length
  const target = new WebGLRenderTarget(TILE[0] * n, TILE[1], {
    count: 2,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
  })
  target.textures[0].colorSpace = SRGBColorSpace
  const [colour, alpha] = [renderer.getClearColor(new Color()), renderer.getClearAlpha()]
  renderer.setRenderTarget(target)
  renderer.setClearColor(0x000000, 0)
  renderer.clear()
  target.scissorTest = true
  shapes.forEach((shape, i) => {
    const scene = new Scene()
    for (const { geometry, material } of shape.levels[1]) scene.add(new Mesh(geometry, lens(material)))
    const camera = new OrthographicCamera(-shape.reach, shape.reach, 1, 0, 0.1, 20)
    camera.position.set(0, 0, 10)
    target.viewport.set(TILE[0] * i, 0, TILE[0], TILE[1])
    target.scissor.copy(target.viewport)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    scene.traverse((mesh) => mesh.material?.dispose())
  })
  renderer.setRenderTarget(null)
  renderer.setClearColor(colour, alpha)
  const material = print(target.textures)
  return shapes.map((shape, i) => ({ geometry: cross(shape.reach, i, n), material }))
}
