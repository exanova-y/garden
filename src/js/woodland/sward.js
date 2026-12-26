// What lies and grows on the floor near the eye: fallen leaves, grass, dandelions, ferns,
// black-eyed Susans, stumps, logs and mossy rocks from understory.glb. Grass is solid blades
// close by, and turf, seed heads and tall clumps on cards further off. Like the trees it is a function of position: most of it sown thick in glades and thin
// under closed canopy, ferns and deadwood the same in shade as in the open.
import { Color, InstancedMesh, Object3D, Quaternion, Vector3 } from 'three'
import { heightAt } from '../grove/relief.js'
import { roadDistance, VERGE, WATER } from '../grove/shore.js'
import { dissolving } from './dissolve.js'
import { leafTint, litter } from './litter.js'
import { outcrops } from './outcrops.js'
import { PlacementCache } from './placement.js'
import { cattail, reed } from './reeds.js'
import { canopy, draw, drift, treesNear } from './stand.js'
import { ripe, tint } from './tint.js'

function meadow(x, z) {
  const patch = 0.62 * drift(x, z, 3.4, 143) + 0.38 * drift(x, z, 1.25, 145)
  return Math.min(1, Math.max(0.18, 3.3 * (patch - 0.17)))
}

function foxtails(x, z) {
  const patch = drift(x, z, 2.4, 1917) - 0.62
  if (patch <= 0) return 0
  let cover = (1 - canopy(x, z)) * Math.min(1, 3.5 * patch)
  // Leave room around the trunks for the lowest sheets.
  treesNear(x, z, 1.25, () => { cover = 0 })
  return cover
}

// Per setting: plants a square metre in an open glade; metres they are drawn out to
// (short for the many-triangled, which are small anyway); how many times life size the
// scan is drawn (dandelions and ferns were scanned small); `random`, how much smaller one may be;
// `shade`, the share that also grows under closed canopy; `sunk`, the share of its
// height set into the ground (the stump comes with its soil); `bright`, how much its colour
// is lifted, since small plants in the trees' shade are lost against the dirt; `tinted`,
// what gives each plant its colour, if its texture is near grey; `cover`, the share of a
// place it fills, where that is not a matter of canopy; `flat`, whether it lies along the slope; `bend`, how far a gust
// carries its tip, as a share of its height (wind.js); `solid`, whether it casts a shadow;
// `backlit`, how strongly it glows gold against the sun, as the foxtails' hairs do (foliage.js).
const SETTINGS = {
  cattail, reed,
  // Raised by a share of its height, clear of the floor; lies right up to the landing.
  leaves: { density: 4.8, reach: 31, size: 1.02, random: 0.2, sunk: -0.15, clear: 0, salt: 33,
    cover: (x, z) => litter(x, z).cover, flat: true, tinted: leafTint },
  grass: {
    density: 18, reach: 9, bend: 0.45, size: 0.87, spread: 2, random: 0.48, sunk: 0.06, bright: 1.35,
    cover: (x, z) => meadow(x, z) * (1 - 0.36 * canopy(x, z)), tinted: tint, salt: 31,
  },
  // Crossed cards (GPU Gems, chapter 7), sunk so that their star of feet does not show.
  turf: {
    density: 3.1, reach: 51, fadeIn: [4, 7], bend: 0.45, size: 1, random: 0.55, sunk: 0.23, bright: 0.8,
    cover: (x, z) => meadow(x, z) * (1 - 0.68 * canopy(x, z)), tinted: tint, salt: 32,
  },
  tussock: { density: 0.31, reach: 22, bend: 0.3, size: 1.14, random: 0.4, shade: 0.4, bright: 1.15, salt: 40 },
  foxtail: {
    density: 2.25, reach: 16, bend: 0.42, size: 1, random: 0.37, cover: foxtails, salt: 43,
    tinted: (x, z, lot) => [0.26 + 0.32 * lot, 0.24 + 0.28 * lot, 0.19 + 0.22 * lot],
  },
  // Waist high, in stands where the canopy is open.
  tall: {
    ...{ density: 0.65, reach: 35, bend: 0.35, size: 1.08, random: 0.35, sunk: 0.06, tinted: ripe, salt: 41 },
    ...{ bright: 1.25, backlit: 1.1 },
    ...{ cover: (x, z) => (1.02 - canopy(x, z)) * Math.max(0.03, 2.4 * drift(x, z, 11, 62) - 1) },
  },
  // Seed heads on their stems, among those stands and seen from further off.
  panicle: {
    ...{ density: 0.24, reach: 40, bend: 0.3, size: 0.9, random: 0.35, bright: 1.2, tinted: ripe, salt: 42 },
    backlit: 1.1,
    ...{ cover: (x, z) => (1.02 - canopy(x, z)) * Math.max(0.05, 2.2 * drift(x, z, 11, 62) - 0.8) },
  },
  rudbeckia: { density: 0.05, reach: 30, bend: 0.2, size: 1, random: 0.2, shade: 0.1, salt: 35 },
  dandelion: { density: 0.28, reach: 15, bend: 0.25, size: 1.8, random: 0.3, shade: 0.6, salt: 36 },
  fern: { density: 0.36, reach: 24, bend: 0.2, size: 1.6, random: 0.5, cover: meadow, salt: 37 },
  debris: { density: 0.004, reach: 60, size: 1, random: 0.2, shade: 1, sunk: 0.3, solid: true, salt: 38 },
  // Gathered in patches, as a glacier's till comes to the surface. Below the knee, since a
  // walker passes through them.
  rock: {
    ...{ density: 0.14, reach: 60, size: 0.45, random: 0.75, sunk: 0.2, bright: 1.7, solid: true, salt: 39 },
    ...{ cover: (x, z) => 0.01 + 0.45 * Math.max(0, drift(x, z, 13, 61) - 0.6), flat: true },
  },
}
// A winding tread between the aspen and the clearing. Thin both levels of grass
// along it so the path stays open as the viewer walks away.
function verge(x, z) {
  const growth = meadow(x, z) * (1 - 0.54 * canopy(x, z))
  if (z < -13 || z > 0) return growth
  const across = Math.abs(x - 0.76 * z - 0.36 * Math.sin(1.3 * z))
  return growth * Math.min(1, 0.04 + across ** 2 + Math.max(0, -12 - z))
}
const fresh = (x, z, lot, shade) => tint(x, z, lot, shade, -0.14)
const LUSH = {
  ...SETTINGS,
  grass: {
    ...SETTINGS.grass, density: 27, cover: verge, size: (cover) => 0.85 + 0.82 * cover,
    spread: 1.34, random: 0.42, tinted: fresh,
  },
  turf: { ...SETTINGS.turf, density: 4.5, cover: verge, size: (cover) => 1 + 0.45 * cover, tinted: fresh },
  tussock: { ...SETTINGS.tussock, density: 0.46, size: 1.38 },
  tall: { ...SETTINGS.tall, density: 0.9, size: 1.26 },
  foxtail: { ...SETTINGS.foxtail, size: 1.2 },
}

const FRAME = 0.6 // metres the eye may move in a frame: a run (walk.js), with some to spare
/** Metres the eye moves before a setting is due to be sown again. */
const stride = ({ reach }) => Math.max(FRAME, reach / 25)
/** Metres past its vanishing distance a plant is sown, so it is dissolved whenever it comes or goes. */
const margin = (setting) => 2 * stride(setting)
const side = (spec) => Math.ceil(2 * (spec.reach + margin(spec)) * Math.sqrt(spec.density)) + 1
const UP = new Vector3(0, 1, 0)
const CLEAR = 4.2 // metres around the origin left to what grove/ lays on the ground

/** Instances a prop needs: its share of the layer (thinned to 0.65 toward the edge), and a margin. */
const room = (setting, props) =>
  Math.ceil((0.85 * Math.PI * (setting.reach + margin(setting)) ** 2 * setting.density) / props + 25)

/** The turn that lays a flat thing along the slope of the ground. */
function slope(x, z) {
  const rise = [heightAt(x - 0.5, z) - heightAt(x + 0.5, z), heightAt(x, z - 0.5) - heightAt(x, z + 0.5)]
  return new Quaternion().setFromUnitVectors(UP, new Vector3(rise[0], 1, rise[1]).normalize())
}
export class Sward {
  /** `kit` is models.js loadProps: props by setting. */
  constructor(scene, kit, { lush = true, cache = true } = {}) {
    this.settings = lush ? LUSH : SETTINGS
    this.at = {} // where the eye was when each setting was last sown
    this.kit = {}
    this.rocks = []
    this.cache = {}
    for (const [setting, props] of Object.entries(kit)) {
      const spec = this.settings[setting]
      if (!spec) continue
      if (cache && (setting === 'turf' || setting === 'leaves'))
        this.cache[setting] = new PlacementCache(side(spec))
      this.kit[setting] = props.map((prop) => ({
        height: prop.height,
        meshes: prop.parts.map(({ geometry, material }) => {
          // Lower than a leaf's cut-out: thin blades thin further in the small copies far off.
          if (material.alphaTest) material.alphaTest = 0.3
          material.color.setScalar(spec.bright ?? 1)
          if (setting === 'grass') material.defines.BLADE = 1
          if (setting === 'foxtail') material.defines.FOXTAIL = 1
          if (spec.backlit) material.defines.BACKLIT = spec.backlit.toFixed(2)
          const mesh = new InstancedMesh(geometry, material, room(spec, props.length))
          mesh.frustumCulled = false
          mesh.receiveShadow = true
          mesh.castShadow = Boolean(spec.solid)
          mesh.userData.vanish = dissolving(mesh, spec.bend, spec.fadeIn)
          scene.add(mesh)
          return mesh
        }),
      }))
    }
  }

  /**
   * Sows again what is due around the eye; true when it did. One setting a call, the most
   * costly first and the most overdue for ties, so that no frame waits for them all;
   * also sow any that would run out of margin by the next frame.
   */
  update(eye) {
    const due = Object.keys(this.kit)
      .map((name) => {
        const at = this.at[name]
        const moved = at ? Math.hypot(eye.x - at.x, eye.z - at.z) : Infinity
        const setting = this.settings[name]
        const cost = setting.density * setting.reach ** 2
        return { name, cost, late: moved / stride(setting), left: margin(setting) - moved }
      })
      .filter(({ late }) => late >= 1)
      // Give the largest sowings separate frames before both hit their margin.
      .sort((a, b) => b.cost - a.cost || b.late - a.late)
    // Past its margin a setting would show plants popping, so one that close cannot wait.
    due.filter(({ left }, i) => i === 0 || left < FRAME).forEach(({ name }) => this.sow(name, eye))
    return due.length > 0
  }

  sow(setting, eye) {
    this.at[setting] = { x: eye.x, z: eye.z }
    const props = this.kit[setting]
    const post = new Object3D()
    const colour = new Color()
    const spec = this.settings[setting]
    const edge = margin(spec)
    const { low = WATER + 0.03, high = Infinity } = spec
    const { density, reach, size, spread = 1, random, shade, sunk = 0, tinted, cover, flat, clear = CLEAR, salt } = spec
    const meshes = props.flatMap((prop) => prop.meshes)
    for (const mesh of meshes) mesh.count = 0
    if (setting === 'rock') outcrops(eye, props, this.rocks)
    // One candidate a cell; cells are sized so a glade's density fills every one.
    const cell = 1 / Math.sqrt(density)
    const [x0, z0] = [eye.x, eye.z].map((at) => Math.floor((at - reach - edge) / cell))
    const span = side(spec)
    const cache = this.cache[setting]
    for (let ix = x0; ix < x0 + span; ix++)
      for (let iz = z0; iz < z0 + span; iz++) {
        const x = (ix + draw(ix, iz, salt)) * cell
        const z = (iz + draw(ix, iz, salt + 10)) * cell
        const distance = Math.hypot(x - eye.x, z - eye.z)
        const luck = draw(ix, iz, salt + 20)
        // Even in the open it would be gone by here: most candidates end at this line.
        if (distance > reach * (1 - 0.4 * luck) + edge || Math.hypot(x, z) < clear) continue
        let vanish = cache?.lookup(ix, iz) ?? 0
        if (vanish < 0 || (vanish && distance > vanish + edge)) continue
        const prop = props[Math.floor(draw(ix, iz, salt + 30) * props.length)]
        if (vanish) cache.restore(x, z, post.matrix, colour)
        else {
          const open = cover ? cover(x, z) : 1 - (1 - shade) * canopy(x, z)
          const lot = open > 0 ? luck / open : Infinity
          const y = lot <= 1 ? heightAt(x, z) : -Infinity
          if (y < low || y > high || roadDistance(x, z) < VERGE + 0.35 * (luck - 0.6)) {
            cache?.bare()
            continue
          }
          // Each plant vanishes at a distance of its own, so the layer thins out with no rim.
          vanish = reach * (1 - 0.4 * lot)
          if (distance > vanish + edge) continue
          const scale = typeof size === 'function' ? size(open) : size
          const tall = prop.height * scale * (1 - random * draw(ix, iz, salt + 50))
          post.position.set(x, y - sunk * tall, z)
          post.rotation.set(0, draw(ix, iz, salt + 40) * Math.PI * 2, 0)
          if (flat) post.quaternion.premultiply(slope(x, z))
          post.scale.set(tall * spread, tall, tall * spread)
          post.updateMatrix()
          if (tinted) colour.setRGB(...tinted(x, z, draw(ix, iz, salt + 60), draw(ix, iz, salt + 70)))
          cache?.save(vanish, post.matrix, colour)
        }
        for (const mesh of prop.meshes) {
          if (mesh.count === mesh.instanceMatrix.count) continue
          if (tinted) mesh.setColorAt(mesh.count, colour)
          mesh.userData.vanish.setX(mesh.count, vanish)
          mesh.setMatrixAt(mesh.count++, post.matrix)
        }
      }
    spec.planted?.(meshes, eye)
    for (const mesh of meshes) {
      mesh.instanceMatrix.needsUpdate = mesh.userData.vanish.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
}
