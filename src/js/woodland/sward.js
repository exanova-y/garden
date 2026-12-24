// What lies and grows on the floor near the eye: fallen leaves, grass, dandelions, ferns,
// black-eyed Susans, stumps, logs and mossy rocks from understory.glb. Grass is solid blades
// close by, and turf, seed heads and tall clumps on cards further off. Like the trees it is a function of position: most of it sown thick in glades and thin
// under closed canopy, ferns and deadwood the same in shade as in the open.
import { Color, InstancedMesh, Object3D, Quaternion, Vector3 } from 'three'
import { heightAt } from '../grove/relief.js'
import { dissolving } from './dissolve.js'
import { leafTint, litter } from './litter.js'
import { canopy, draw, drift } from './stand.js'
import { ripe, tint } from './tint.js'

// Per setting: plants a square metre in an open glade; metres they are drawn out to
// (short for the many-triangled, which are small anyway); how many times life size the
// scan is drawn (dandelions and ferns were scanned small); `random`, how much smaller one may be;
// `shade`, the share that also grows under closed canopy; `sunk`, the share of its
// height set into the ground (the stump comes with its soil); `bright`, how much its colour
// is lifted, since small plants in the trees' shade are lost against the dirt; `tinted`,
// what gives each plant its colour, if its texture is near grey; `cover`, the share of a
// place it fills, where that is not a matter of canopy; `flat`, whether it lies along the slope; `bend`, how far a gust
// carries its tip, as a share of its height (wind.js); `solid`, whether it casts a shadow.
const SETTINGS = {
  // Raised by a share of its height, clear of the floor; lies right up to the landing.
  leaves: {
    ...{ density: 2.4, reach: 40, size: 1, random: 0.2, sunk: -0.15, clear: 0, salt: 33 },
    ...{ cover: (x, z) => litter(x, z).cover, flat: true, tinted: leafTint },
  },
  grass: { density: 9, reach: 13, bend: 0.45, size: 1, random: 0.5, shade: 0.6, tinted: tint, salt: 31 },
  // Crossed cards (GPU Gems, chapter 7), sunk so that their star of feet does not show.
  turf: {
    ...{ density: 2.8, reach: 55, bend: 0.45, size: 1.05, random: 0.55, shade: 0.4, sunk: 0.12, tinted: tint, salt: 32 },
  },
  tussock: { density: 0.45, reach: 22, bend: 0.3, size: 1.2, random: 0.4, shade: 0.4, bright: 1.4, salt: 40 },
  // Waist high, in stands where the canopy is open.
  tall: {
    ...{ density: 1, reach: 35, bend: 0.35, size: 1.25, random: 0.35, sunk: 0.06, tinted: ripe, salt: 41 },
    ...{ cover: (x, z) => (1.02 - canopy(x, z)) * Math.max(0.03, 2.4 * drift(x, z, 11, 62) - 1) },
  },
  // Seed heads on their stems, among those stands and seen from further off.
  panicle: {
    ...{ density: 0.5, reach: 40, bend: 0.3, size: 0.9, random: 0.35, bright: 1.5, tinted: ripe, salt: 42 },
    ...{ cover: (x, z) => (1.02 - canopy(x, z)) * Math.max(0.05, 2.2 * drift(x, z, 11, 62) - 0.8) },
  },
  rudbeckia: { density: 0.05, reach: 30, bend: 0.2, size: 1, random: 0.2, shade: 0.1, salt: 35 },
  dandelion: { density: 2, reach: 15, bend: 0.25, size: 2.6, random: 0.3, shade: 0.6, bright: 1.3, salt: 36 },
  fern: { density: 0.12, reach: 24, bend: 0.2, size: 1.5, random: 0.3, shade: 1, salt: 37 },
  debris: { density: 0.004, reach: 60, size: 1, random: 0.2, shade: 1, sunk: 0.3, solid: true, salt: 38 },
  // Gathered in patches, as a glacier's till comes to the surface. Below the knee, since a
  // walker passes through them.
  rock: {
    ...{ density: 0.14, reach: 60, size: 0.45, random: 0.75, sunk: 0.2, bright: 1.7, solid: true, salt: 39 },
    ...{ cover: (x, z) => 0.04 + 1.8 * Math.max(0, drift(x, z, 13, 61) - 0.5), flat: true },
  },
}
/** Metres the eye moves before a setting is due to be sown again. */
const stride = ({ reach }) => reach / 25
/** Metres past its vanishing distance a plant is sown, so it is dissolved whenever it comes or goes. */
const margin = (setting) => 2 * stride(setting)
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
const FRAME = 0.6 // metres the eye may move in a frame: a run (walk.js), with some to spare

export class Sward {
  /** `kit` is models.js loadProps: props by setting. */
  constructor(scene, kit) {
    this.at = {} // where the eye was when each setting was last sown
    this.kit = {}
    for (const [setting, props] of Object.entries(kit)) {
      if (!SETTINGS[setting]) continue
      this.kit[setting] = props.map((prop) => ({
        height: prop.height,
        meshes: prop.parts.map(({ geometry, material }) => {
          // Lower than a leaf's cut-out: thin blades thin further in the small copies far off.
          if (material.alphaTest) material.alphaTest = 0.3
          material.color.setScalar(SETTINGS[setting].bright ?? 1)
          const mesh = new InstancedMesh(geometry, material, room(SETTINGS[setting], props.length))
          mesh.frustumCulled = false
          mesh.receiveShadow = true
          mesh.castShadow = Boolean(SETTINGS[setting].solid)
          mesh.userData.vanish = dissolving(mesh, SETTINGS[setting].bend)
          scene.add(mesh)
          return mesh
        }),
      }))
    }
  }

  /**
   * Sows again what is due around the eye; true when it did. One setting a call, the most
   * overdue, so that no frame waits for them all; more only where the eye has jumped.
   */
  update(eye) {
    const due = Object.keys(this.kit)
      .map((name) => {
        const at = this.at[name]
        const moved = at ? Math.hypot(eye.x - at.x, eye.z - at.z) : Infinity
        return { name, late: moved / stride(SETTINGS[name]), left: margin(SETTINGS[name]) - moved }
      })
      .filter(({ late }) => late >= 1)
      .sort((a, b) => b.late - a.late)
    // Past its margin a setting would show plants popping, so one that close cannot wait.
    due.filter(({ left }, i) => i === 0 || left < FRAME).forEach(({ name }) => this.sow(name, eye))
    return due.length > 0
  }

  sow(setting, eye) {
    this.at[setting] = { x: eye.x, z: eye.z }
    const props = this.kit[setting]
    const post = new Object3D()
    const colour = new Color()
    const edge = margin(SETTINGS[setting])
    const { density, reach, size, random, shade, sunk = 0, tinted, cover, flat, clear = CLEAR, salt } = SETTINGS[setting]
    const meshes = props.flatMap((prop) => prop.meshes)
    for (const mesh of meshes) mesh.count = 0
    // One candidate a cell; cells are sized so a glade's density fills every one.
    const cell = 1 / Math.sqrt(density)
    const [x0, z0] = [eye.x, eye.z].map((at) => Math.floor((at - reach - edge) / cell))
    const span = Math.ceil((2 * (reach + edge)) / cell)
    for (let ix = x0; ix <= x0 + span; ix++)
      for (let iz = z0; iz <= z0 + span; iz++) {
        const x = (ix + draw(ix, iz, salt)) * cell
        const z = (iz + draw(ix, iz, salt + 10)) * cell
        const distance = Math.hypot(x - eye.x, z - eye.z)
        const luck = draw(ix, iz, salt + 20)
        // Even in the open it would be gone by here: most candidates end at this line.
        if (distance > reach * (1 - 0.4 * luck) + edge || Math.hypot(x, z) < clear) continue
        const open = cover ? cover(x, z) : 1 - (1 - shade) * canopy(x, z)
        const lot = luck / open
        if (lot > 1) continue
        // Each plant vanishes at a distance of its own, so the layer thins out with no rim.
        const vanish = reach * (1 - 0.4 * lot)
        if (distance > vanish + edge) continue
        const prop = props[Math.floor(draw(ix, iz, salt + 30) * props.length)]
        const tall = prop.height * size * (1 - random * draw(ix, iz, salt + 50))
        post.position.set(x, heightAt(x, z) - sunk * tall, z)
        post.rotation.set(0, draw(ix, iz, salt + 40) * Math.PI * 2, 0)
        if (flat) post.quaternion.premultiply(slope(x, z))
        post.scale.setScalar(tall)
        post.updateMatrix()
        if (tinted)
          colour.setRGB(...tinted(x, z, draw(ix, iz, salt + 60), draw(ix, iz, salt + 70)))
        for (const mesh of prop.meshes) {
          if (mesh.count === mesh.instanceMatrix.count) continue
          if (tinted) mesh.setColorAt(mesh.count, colour)
          mesh.userData.vanish.setX(mesh.count, vanish)
          mesh.setMatrixAt(mesh.count++, post.matrix)
        }
      }
    for (const mesh of meshes) {
      mesh.instanceMatrix.needsUpdate = mesh.userData.vanish.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
}
