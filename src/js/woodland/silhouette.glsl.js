// GPU Gems 3 §4.2 and §4.6.3. The normal and view direction are perpendicular
// at the silhouette. On a crossing triangle one vertex has the opposite sign
// to both others, so the two edges at that vertex give the ends of the fin.
import { MeshStandardMaterial } from 'three'
import { falloffGlsl } from './falloff.js'

export const REACH = 9 // metres from the trunk
// Metres from the eye to the bark. Nearer than this, flat-sided trunks show the fins
// standing off the bark as loose strips.
const NEAR = [6, 7]
export const TOP = 0.3 // fraction of tree height
const WIDTH = 0.014 // metres above the original surface at most

const VARYINGS = `
varying float lift;
varying vec2 traceUv;
`

const CORNERS = `
attribute vec3 point0, point1, point2;
attribute vec3 axis0, axis1, axis2;
attribute vec2 coord0, coord1, coord2;
`

const EDGE = `
  float scale = length(modelMatrix[0].xyz);
  float range = distance(cameraPosition.xz, modelMatrix[3].xz);
  vec3 eye = transpose(mat3(modelViewMatrix)) * -modelViewMatrix[3].xyz / (scale * scale);
  vec3 side = vec3(dot(axis0, eye-point0), dot(axis1, eye-point1), dot(axis2, eye-point2));
  bvec3 front = greaterThanEqual(side, vec3(0.0));
  if (range >= ${REACH.toFixed(1)} || all(front) || !any(front)) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  int a = front.y == front.z ? 0 : (front.x == front.z ? 1 : 2);
  int b = (a + 1 + int(position.x)) % 3;
  vec3 w = vec3(0.0);
  w[b] = side[a] / (side[a] - side[b]);
  w[a] = 1.0 - w[b];
  mat3 points = mat3(point0, point1, point2);
  vec3 base = points * w;
  vec3 objectNormal = normalize(mat3(axis0, axis1, axis2) * w);
  float fade = ${falloffGlsl('range', REACH)}
             * (1.0 - smoothstep(0.18, ${TOP.toFixed(2)}, base.y))
             * smoothstep(${NEAR[0].toFixed(1)}, ${NEAR[1].toFixed(1)}, distance(eye, base) * scale);
  if (fade <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  // A flat side can hide the whole fin on a coarse trunk. Extend its base
  // to the outermost endpoint of the crossed edge, keeping the seam filled.
  int rim = dot(points[a] - points[b], objectNormal) > 0.0 ? a : b;
  float gap = dot(points[rim] - base, objectNormal);
  float width = ${WIDTH} / scale;
  float inset = clamp(gap / width, 0.0, 3.0);
  float offset = position.y * (1.0 + inset) * width * fade;
  lift = mix(-inset, 1.0, position.y);
  vec3 transformed = base + objectNormal * offset;

  // Project the sight line into the triangle's texture coordinates. Clamp
  // the search at thin or nearly degenerate triangles.
  vec3 u = point1 - point0, v = point2 - point0, n = cross(u, v);
  vec3 ray = normalize(eye - base) * (0.025 / scale);
  vec2 span = vec2(dot(cross(ray,v), n), dot(cross(u,ray), n)) / max(dot(n,n), 1e-16);
  vec2 along = mat2(coord1 - coord0, coord2 - coord0) * span;
  traceUv = mat2(mapTransform) * along / max(1.0, length(along) * 32.0);
  vec2 at = mat3x2(coord0, coord1, coord2) * w;
  vMapUv = (mapTransform * vec3(at, 1.0)).xy + traceUv * (1.0 - position.y);
`

// On a faceted trunk the smooth silhouette can lie inside the visible face.
// Push only its depth back along the ray so the original bark wins the overlap.
const PROJECT = `
  #include <project_vertex>
  vec4 behind = projectionMatrix * vec4(mvPosition.xyz + normalize(mvPosition.xyz) * 0.14, 1.0);
  gl_Position.z = behind.z / behind.w * gl_Position.w;
`

// The GLBs have colour only. Treat dark fissures as low and light ridges
// as high. Sample either side of the tangent point with a curved footprint.
const TRACE = `
  float margin = -1.0;
  vec3 bark = vec3(0.0);
  for (int i = -2; i <= 2; ++i) {
    float t = float(i) * 0.5;
    vec3 sampleColor = texture2D(map, vMapUv + t * traceUv, -0.75).rgb;
    float height = smoothstep(0.16, 0.51, sqrt(dot(sampleColor, vec3(0.3, 0.6, 0.1))));
    float hit = height - lift - 0.45 * t * t;
    if (i == 0) bark = sampleColor;
    margin = max(margin, hit);
  }
  float coverage = clamp(0.5 + margin / max(fwidth(lift), 0.001), 0.0, 1.0);
  if (coverage <= 0.0) discard;
  diffuseColor *= vec4(bark, coverage);
`

export function clipBark(shader, renderer) {
  MeshStandardMaterial.prototype.onBeforeCompile.call(this, shader, renderer)
  shader.vertexShader =
    VARYINGS +
    CORNERS +
    shader.vertexShader
      .replace('#include <uv_vertex>', EDGE)
      .replace('#include <beginnormal_vertex>', '')
      .replace('#include <begin_vertex>', '')
      .replace('#include <project_vertex>', PROJECT)
  // Either winding can face the camera. The lighting normal always points out of the trunk.
  shader.fragmentShader =
    VARYINGS +
    shader.fragmentShader
      .replace('#include <map_fragment>', TRACE)
      .replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal *= faceDirection;',
      )
}
