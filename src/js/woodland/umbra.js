// Contact shadows: the soft shade where a trunk meets the ground, and under each sheet
// and animal on it. The sun's shadow map is too coarse for either (4 cm a texel, and it is biased
// past the 1 cm between sheets), and both are there in shade as well as in sun. After the
// Shenzhen simulator's Umbra.tsx. The shades add no light; they only darken.
import {
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Object3D,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from 'three'
import { heightAt } from '../grove/relief.js'
import { BANDS } from './bands.js'
import { treesNear } from './stand.js'

const TREE = {
  depth: 0.7, // darkening against the bark, 0 to 1
  reach: 5, // trunk radii from the middle to where the shade is gone
  lift: 0.03, // metres above the ground, clear of the floor's facets
  // Share of its distance it is drawn nearer the eye, in depth only, so a rise in the
  // ground does not cut it far off; close by it must not climb the bark.
  pull: 0.006,
  room: 1000,
}
const SHEET = {
  depth: 0.8,
  spread: 0.07, // metres the shade shows past the paper's edge
  drop: 0.004, // metres behind its own sheet, so it falls on the one below (1 cm down)
  pull: 0,
  room: 128,
}
const ANIMAL = {
  depth: 0.75,
  // Metres from the middle to where the shade is gone, across the bird and along it, and
  // the share of `depth`: one that sits is on the ground, one that stands is above it.
  sitting: [0.3, 0.46, 1],
  standing: [0.32, 0.44, 0.7],
  lift: 0.015, // metres above what it stands on
  pull: 0.004,
  room: 64,
}

// How dark a point is, from `at`, metres from the middle, and `size`, per instance.
// Full against a trunk of radius size.x, pooling outward to nothing at REACH radii.
const TRUNK_SHADE = `
  float r = length(at) / size.x;
  float shade = pow(1.0 - smoothstep(0.6, REACH, r), 2.0);`
// Distance outside a box of half-size size.xy with corners rounded by size.z.
const SHEET_SHADE = `
  vec2 q = abs(at) - size.xy + size.z;
  float outside = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - size.z;
  float shade = 1.0 - smoothstep(-SPREAD, SPREAD, outside);`
// An oval, fading from the middle; size.z is its share of the depth.
const ANIMAL_SHADE = `
  float shade = size.z * pow(1.0 - smoothstep(0.15, 1.0, length(at / size.xy)), 1.3);`

function shades(scene, { depth, pull, room }, defines, shade) {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    // Fogged like the ground beneath, so a far shade fades with it.
    fog: true,
    uniforms: UniformsUtils.clone(UniformsLib.fog),
    defines: { DEPTH: depth.toFixed(3), PULL: pull.toFixed(3), ...defines },
    vertexShader: `attribute vec3 size; varying vec3 vSize; varying vec2 vAt;
      #include <fog_pars_vertex>
      void main() {
        vSize = size;
        vAt = position.xz * vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz));
        #include <begin_vertex>
        #include <project_vertex>
        vec4 near = projectionMatrix * vec4(mvPosition.xyz * (1.0 - PULL), 1.0);
        gl_Position.z = near.z / near.w * gl_Position.w;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vSize; varying vec2 vAt;
      #include <fog_pars_fragment>
      void main() {
        vec3 size = vSize; vec2 at = vAt;
        ${shade}
        gl_FragColor = vec4(0.0, 0.0, 0.0, shade * DEPTH);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  const geometry = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  geometry.setAttribute('size', new InstancedBufferAttribute(new Float32Array(room * 3), 3))
  const mesh = new InstancedMesh(geometry, material, room)
  mesh.count = 0
  mesh.frustumCulled = false
  scene.add(mesh)
  return {
    /** Replaces every shade; `list(add)` calls `add(matrix, x, y, z)` with matrix and size. */
    fill(list) {
      mesh.count = 0
      list((matrix, ...size) => {
        if (mesh.count === room) return
        geometry.attributes.size.setXYZ(mesh.count, ...size)
        mesh.setMatrixAt(mesh.count++, matrix)
      })
      mesh.instanceMatrix.needsUpdate = geometry.attributes.size.needsUpdate = true
    },
  }
}

const UP = new Vector3(0, 1, 0)

/** The turn that lays a flat thing along the slope of the ground at a point. */
function slope(x, z) {
  const dx = heightAt(x + 0.5, z) - heightAt(x - 0.5, z)
  const dz = heightAt(x, z + 0.5) - heightAt(x, z - 0.5)
  return new Quaternion().setFromUnitVectors(UP, new Vector3(-dx, 1, -dz).normalize())
}

export class Umbra {
  /** `kinds` is what Census takes: `kinds[name].shapes`, each with its `trunk` radius. */
  constructor(scene, kinds) {
    this.kinds = kinds
    this.feet = shades(scene, TREE, { REACH: TREE.reach.toFixed(1) }, TRUNK_SHADE)
    this.under = shades(scene, SHEET, { SPREAD: SHEET.spread.toFixed(3) }, SHEET_SHADE)
    this.beneath = shades(scene, ANIMAL, {}, ANIMAL_SHADE)
    this.laid = ''
  }

  /** Shades the foot of every tree near the eye; call when the census has counted again. */
  root(eye) {
    const scale = new Vector3()
    this.feet.fill((add) =>
      treesNear(eye.x, eye.z, BANDS[1], ({ x, z, kind, height, lot }) => {
        if (!this.kinds[kind]) return
        const { shapes } = this.kinds[kind]
        // The same pick as census.js, so the shade fits the trunk that stands there.
        const radius = shapes[Math.floor(lot * shapes.length)].trunk * height
        const across = 2 * TREE.reach * radius
        const at = new Vector3(x, heightAt(x, z) + TREE.lift, z)
        add(new Matrix4().compose(at, slope(x, z), scale.set(across, 1, across)), radius, 0, 0)
      }),
    )
  }

  /** Shades what is under each animal, where habitat.js puts it; one afloat has none. */
  stand(places) {
    this.beneath.fill((add) => {
      for (const { x, y, z, turn, calm, afloat } of places) {
        if (afloat) continue
        const [across, along, share] = calm ? ANIMAL.sitting : ANIMAL.standing
        // The planks of the tree house are level, whatever the ground below them does.
        const lie = Math.abs(y - heightAt(x, z)) < 0.3 ? slope(x, z) : new Quaternion()
        lie.multiply(new Quaternion().setFromAxisAngle(UP, turn))
        const size = new Vector3(2 * across, 1, 2 * along)
        add(new Matrix4().compose(new Vector3(x, y + ANIMAL.lift, z), lie, size), across, along, share)
      }
    })
  }

  /**
   * Shades what lies on the ground (grove/piles.js); true when it changed. Pictures take
   * their true proportions as they load, so this is asked every frame and acts on a change.
   */
  lay(piles) {
    // Only what lies flat. Bark curves away behind an upright page, so a painted shade would
    // hang in the air past the trunk; occlusion.js shades the bark itself.
    const things = piles.children.filter(({ userData }) => userData.kind && !userData.upright)
    // A print's paper mount is its outline; anything else is its own.
    const outline = (thing) => thing.children[1] ?? thing.children[0]
    const seen = things.filter((thing) => outline(thing).material.visible)
    const laid = seen.map((thing) => outline(thing).scale.toArray()).join()
    if (laid === this.laid) return false
    this.laid = laid
    const post = new Object3D()
    this.under.fill((add) => {
      for (const thing of seen) {
        const { scale, position } = outline(thing)
        const [x, z] = [scale.x / 2, scale.z / 2]
        // Behind the sheet by its own facing, since it may be tilted.
        post.position.set(position.x, -SHEET.drop, position.z)
        post.position.applyQuaternion(thing.quaternion).add(thing.position)
        post.quaternion.copy(thing.quaternion)
        post.scale.set(scale.x + 2 * SHEET.spread, 1, scale.z + 2 * SHEET.spread)
        post.updateMatrix()
        // Cut-outs have ragged outlines, so theirs is rounded off and drawn in a little.
        const inset = thing.userData.kind === 'object' ? 0.8 : 1
        add(post.matrix, x * inset, z * inset, inset < 1 ? Math.min(x, z) * inset : 0)
      }
    })
    return true
  }
}
