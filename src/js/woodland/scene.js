// The woodland at /garden/: an endless fall forest of the Waterloo Region's sugar
// maples and white pines over dirt, grass and dandelions. No text is drawn.
import * as THREE from 'three'
import { Census } from './census.js'
import { cards } from './detail.js'
import './grade.js'
import { lay } from './ground.js'
import { loadProps, loadTrees } from './models.js'
import { Occlusion } from './occlusion.js'
import { SPECIES } from './species.js'
import { boughsOf, trunkAt } from './stem.js'
import { Sward } from './sward.js'
import { Umbra } from './umbra.js'
import { record } from './vantage.js'
import { walker } from './walk.js'
import { hold, wind } from './wind.js'

// The visitor lands under the western boughs of the pine at (-3.80, -14.48), looking
// toward the sun and up through its needles at the aspen at (-8.27, -9.04) (home.js),
// which carries sheets. The view was chosen by walking in debug mode (vantage.js).
const LANDING = { x: -8.76, z: -11.49, yaw: 3.652, pitch: 0.537 }
const PILES = { centre: [0, -1.5], radius: 4 }

const canvas = document.querySelector('canvas')
// Opaque, or the page would show through the edges of leaves (foliage.js).
const context = canvas.getContext('webgl2', { alpha: false, antialias: true, stencil: false })
const renderer = new THREE.WebGLRenderer({ canvas, context })
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.shadowMap.enabled = true
const occlusion = new Occlusion(renderer)
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1200)

// For framing pictures of the forest: /garden/?x=12&z=-40&yaw=1.2&pitch=0
const asked = Object.fromEntries(
  [...new URLSearchParams(location.search)].map(([key, value]) => [key, Number(value)]),
)
// The home page's things, another module's (grove/); the forest stands without them.
let piles = null
let ready = false
let pending = null
let last = null
let stale = true
// How hard it blows (/garden/?wind=0 is still). Whoever asks for less motion gets none of it.
const BLOW = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : (asked.wind ?? 1)
// Seconds a wind lasts and the calm after it, each drawn anew between these; in a calm a
// still view costs nothing.
const SPELL = { wind: [25, 45], calm: [10, 20] }
const EASY = 1000 / 30 - 4 // milliseconds between frames while nothing but the wind moves
let gale = 0
let drawn = 0
let elapsed = 0 // seconds of grove motion, which slows and stops with the wind

function wake() {
  if (ready && pending === null && !document.hidden && !context.isContextLost())
    pending = requestAnimationFrame(frame)
}

function invalidate() {
  stale = true
  wake()
}

// The aspen stands 18° right of the gaze; on an upright screen, which is narrow,
// the gaze turns onto it.
const start = (aspect) => ({ ...LANDING, yaw: LANDING.yaw - (aspect < 1 ? 0.3 : 0), ...asked })
const step = walker(camera, canvas, start, (ray) => piles?.linkAt?.(ray) ?? null, wake)
const world = lay(scene, renderer, invalidate)

function fit() {
  const [width, height] = [canvas.clientWidth, canvas.clientHeight]
  if (!width || !height) return
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  invalidate()
}
new ResizeObserver(fit).observe(canvas)

const kinds = {}
await Promise.all(
  Object.entries(SPECIES).map(async ([name, { file }]) => {
    const shapes = await loadTrees(file)
    kinds[name] = { shapes, cards: cards(renderer, shapes, world.lights) }
  }),
)
const census = new Census(scene, kinds)
const umbra = new Umbra(scene, kinds)
const distant = new Set(census.distant)
const sward = new Sward(scene, await loadProps('/assets/woodland/understory.glb'))

world.sunlight.include(scene, distant)

// The piles are another module's; the forest stands without them.
import('../grove/piles.js')
  .then(({ layGround }) =>
    layGround(THREE, {
      ...PILES,
      changed(casts) {
        if (casts) world.sunlight.near.shadow.needsUpdate = true
        invalidate()
      },
      // Where a tree's bark is, for sheets pinned to trunks: (tree, metres up) → { x, y, z, radius }.
      trunkAt: (tree, y) => trunkAt(kinds[tree.kind].shapes, tree, y),
      // Points on a tree's boughs to hang things from, lowest first: tree → [{ x, y, z }].
      boughsOf(tree) {
        hold(tree)
        return boughsOf(kinds[tree.kind].shapes, tree)
      },
    }),
  )
  .then((ground) => {
    scene.add((piles = ground))
    world.sunlight.include(piles)
    invalidate()
  })
  .catch(() => {})

// What follows a new count of the trees, one a frame: together they would miss a refresh.
let chores = []
function frame(now) {
  pending = null
  const seconds = last === null ? 1 / 60 : Math.min(0.1, (now - last) / 1000)
  const moved = step(seconds)
  if (moved) {
    if ('debug' in asked) record(camera)
    world.follow(camera.position)
  }
  if (census.update(camera.position)) {
    const eye = camera.position.clone()
    chores = [() => umbra.root(eye), () => world.sunlight.recast(eye)]
    // Nothing is on screen yet the first time, so there is no frame to hold up.
    if (last === null) while (chores.length) chores.shift()()
    stale = true
  } else if (chores.length) {
    chores.shift()()
    stale = true
  }
  const planted = sward.update(camera.position)
  if (stale && piles) umbra.lay(piles)
  const blowing = wind(seconds, gale)
  elapsed += seconds * Math.min(1, blowing)
  const motion = blowing > 0 && piles?.update(elapsed, camera)
  if (motion?.sway) world.sunlight.swing(elapsed)
  const busy = moved || planted || chores.length > 0
  const active = busy || blowing > 0
  if (active) wake()
  last = active ? now : null
  // Still views cost nothing: a frame is drawn only when something changed.
  if (!active && !stale) return
  if (!busy && !stale && now - drawn < EASY) return
  drawn = now
  occlusion.render(scene, camera, distant)
  stale = false
  document.documentElement.dataset.woodland = 'drawn'
}

function suspend() {
  if (pending !== null) cancelAnimationFrame(pending)
  pending = last = null
}
document.addEventListener('visibilitychange', () => (document.hidden ? suspend() : invalidate()))
canvas.addEventListener('webglcontextlost', suspend)
canvas.addEventListener('webglcontextrestored', () => {
  world.sunlight.recast(camera.position)
  invalidate()
})
ready = true
/** From calm to wind or back, and again when that is over. */
function shift() {
  gale = gale ? 0 : BLOW
  const [least, most] = gale ? SPELL.wind : SPELL.calm
  setTimeout(shift, 1000 * (least + (most - least) * Math.random()))
  wake()
}
if (BLOW > 0) shift()
wake()
