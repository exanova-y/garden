// The woodland at /: an endless fall forest of the Waterloo Region's sugar
// maples and white pines over dirt, grass and dandelions. No text is drawn.
import * as THREE from 'three'
import { HANDHELD } from './bands.js'
import { Resolution, tier } from './graphics.js'
import './grade.js'
import { cattails } from './cattails.js'
import { Fauna } from './fauna.js'
import { Footing } from './footing.js'
import { blow, gale } from './gale.js'
import { hear, hiss } from './honk.js'
import { lay } from './ground.js'
import { landing } from './loading.js'
import { loadProps } from './models.js'
import { Glow } from './glow.js'
import { Occlusion } from './occlusion.js'
import { Panorama, release } from './panorama.js'
import { Sward } from './sward.js'
import { treehouse } from './treehouse.js'
import { record, startingView } from './vantage.js'
import { walker } from './walk.js'
import { wind, windTime } from './wind.js'

const canvas = document.querySelector('canvas')
// Opaque, or the page would show through the edges of leaves (foliage.js).
const context = canvas.getContext('webgl2', { alpha: false, antialias: true, stencil: false })
const renderer = new THREE.WebGLRenderer({ canvas, context })
const resolution = new Resolution(tier, canvas.inert)
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.shadowMap.enabled = true
const occlusion = new Occlusion(renderer)
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1200)

// The offline panorama baker photographs this same view and measures its sheets.
export { camera, contents, residents, piles, renderer, step, sheets }

// For framing pictures of the forest: /?x=12&z=-40&yaw=1.2&pitch=0
const asked = Object.fromEntries(
  [...new URLSearchParams(location.search)].map(([key, value]) => [key, Number(value)]),
)
// /?glow=0 shows the picture without it, for comparison.
const glow = new Glow(renderer, occlusion.depth.depthTexture, asked.glow)
const start = startingView(asked)
// The home page's things, another module's (grove/); the forest stands without them.
let piles = null
let fauna = null // the animals (fauna.js), once the tree house they stand on is there
let ready = false
let pending = null
let last = null
let stale = true
let panorama = null // a phone's
// How hard it blows (/?wind=0 is still). Whoever asks for less motion gets none of it,
// nor does a phone: a frame is millions of triangles, so there it is drawn once and kept.
const STILL = HANDHELD || matchMedia('(prefers-reduced-motion: reduce)').matches
const BLOW = STILL ? 0 : (asked.wind ?? 1)
const EASY = 1000 / 30 - 4 // milliseconds between frames while nothing but the wind moves
let drawn = 0

function wake() {
  if (ready && pending === null && !canvas.inert && !document.hidden && !context.isContextLost())
    pending = requestAnimationFrame(frame)
}

function redraw() {
  stale = true
  wake()
}

/** The forest itself has changed. */
function invalidate() {
  panorama?.expose(camera.position)
  redraw()
}

// What the home page's things do with the pointer (grove/): a tap on a page opens it.
const pages = {
  tapAt(ray) {
    if (piles?.tapAt) return piles.tapAt(ray)
    // Until grove/ takes taps itself, a link on a sheet still opens.
    const url = piles?.linkAt?.(ray)
    if (url) open(url, '_blank', 'noopener')
    return Boolean(url)
  },
  hoverAt: (ray) => piles?.hoverAt?.(ray) ?? Boolean(piles?.linkAt?.(ray)),
  reading: () => piles?.reading?.() ?? false,
}
const footing = new Footing()
const step = walker(camera, canvas, start, { footing, things: pages, wake, rooted: HANDHELD })
const world = lay(scene, renderer, invalidate)

function fit() {
  const [width, height] = [canvas.clientWidth, canvas.clientHeight]
  if (!width || !height) return
  renderer.setDrawingBufferSize(width, height, resolution.ratio(width, height, devicePixelRatio))
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  redraw()
}
new ResizeObserver(fit).observe(canvas)

const { census, umbra, pages: sheets, rest } = await landing(scene, renderer, world, invalidate, occlusion.depth.depthTexture)
const { distant } = census
let sward = null
const plants = new THREE.Group()
async function understory() {
  const files = ['understory', 'reed'].map((name) => loadProps(`/assets/woodland/${name}.glb`))
  const kit = Object.assign({}, ...(await Promise.all(files)))
  kit.cattail = cattails()
  sward = new Sward(plants, kit, { lush: asked.lush ?? (tier === 'full'), cache: !HANDHELD })
  footing.rocks = sward.rocks
  // A phone's visitor never walks, so theirs is sown once, before the panorama is drawn.
  if (HANDHELD) sward.update(start(1))
  scene.add(plants)
  world.sunlight.include(plants, distant)
  world.sunlight.recast(camera.position)
  invalidate()
}

async function pinPages() {
  piles = await sheets
  if (!piles) return
  scene.add(piles)
  world.sunlight.include(piles)
  invalidate()
  await rest
  if (!piles.finish) return
  piles.finish()
  world.sunlight.include(piles)
  invalidate()
}

const contents = Promise.all([
  rest,
  pinPages().catch((error) => console.warn('Missing grove pages', error)),
  understory().catch((error) => console.warn('Missing understory', error)),
])

// Off to the left on landing, so the first picture does not wait for it.
const residents = treehouse(footing)
  .then((house) => {
    scene.add(house)
    world.sunlight.include(house, new Set())
    world.sunlight.recast(camera.position)
    invalidate()
    // The geese stand on its decks, so they wait for its planks to be known.
    return Fauna.load(scene, STILL, (x, z, near) => footing.floorAt(x, z, near), hiss)
  })
  .then((animals) => {
    fauna = animals
    umbra.stand(fauna.animals.map(({ place }) => place))
    world.sunlight.include(fauna.group, new Set())
    world.sunlight.recast(camera.position)
    invalidate()
  })
  .catch(() => {})

export function draw(eye) {
  occlusion.render(scene, eye, distant)
  glow.render(eye)
}
// What follows a new count of the trees, one a frame: together they would miss a refresh.
let chores = []
function frame(now) {
  pending = null
  const seconds = last === null ? 1 / 60 : Math.min(0.1, (now - last) / 1000)
  const moved = step(seconds)
  if (resolution.update(now, moved)) fit()
  if (moved) {
    if ('debug' in asked) record(camera)
    world.follow(camera.position)
    hear(camera.position)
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
  const planted = Boolean(sward?.update(camera.position))
  if (stale && piles) umbra.lay(piles)
  const blowing = wind(seconds, BLOW * gale.up)
  const elapsed = windTime.value
  const motion = blowing > 0 && piles?.update(elapsed, camera)
  const alive = Boolean(fauna?.update(seconds, camera))
  if (alive && fauna.strayed) umbra.stand(fauna.animals.map(({ place }) => place))
  // Not the wind's clock: it stands still in a calm, and the geese do not.
  if (motion?.sway || (alive && fauna.stirring)) world.sunlight.swing(now / 1000)
  const busy = moved || planted || chores.length > 0 || Boolean(alive && fauna.quick)
  const active = busy || blowing > 0 || alive
  if (active) wake()
  last = active ? now : null
  // Still views cost nothing: a frame is drawn only when something changed.
  if (!active && !stale) return
  if (!busy && !stale && now - drawn < EASY) return
  drawn = now
  if (panorama?.whole) panorama.render(camera)
  else draw(camera)
  stale = false
  document.documentElement.dataset.woodland = 'drawn'
}

function suspend() {
  if (pending !== null) cancelAnimationFrame(pending)
  pending = last = null
}
document.addEventListener('visibilitychange', () => (document.hidden ? suspend() : redraw()))
canvas.addEventListener('webglcontextlost', suspend)
canvas.addEventListener('webglcontextrestored', () => {
  world.sunlight.recast(camera.position)
  invalidate()
})
ready = true
invalidate()
// In a calm (gale.js) a still view costs nothing.
if (BLOW > 0) blow(wake)
wake()

// Do not photograph a partial forest and then discard its GPU buffers.
if (HANDHELD) {
  await Promise.all([contents, residents])
  panorama = new Panorama(renderer, {
    gaze: start(0.5),
    draw(eye, target) {
      // Millions of triangles, so not sent for a plate that looks over them.
      plants.visible = eye.rotation.x < (eye.fov / 2) * (Math.PI / 180)
      occlusion.render(scene, eye, distant, target)
      plants.visible = true
    },
    done() {
      release(scene)
      redraw()
    },
  })
  invalidate()
}
