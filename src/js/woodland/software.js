// Share the original camera and walker with WebGL. A failed probe can already
// own the old canvas, so the CPU renderer gets a fresh 2D drawing surface.
import { PerspectiveCamera } from 'three'
import { Footing } from './footing.js'
import { hear } from './honk.js'
import { landscape } from './landscape.js'
import { objects, papers } from './objects.js'
import { raster } from './raster.js'
import { startingView } from './vantage.js'
import { walker } from './walk.js'

export const camera = new PerspectiveCamera(60, 1, 0.08, 200)

export async function software(original) {
  const canvas = original.cloneNode(false)
  const surface = raster(canvas)
  const footing = new Footing()
  const [paint, pages] = await Promise.all([landscape(surface), papers().catch(() => null)])
  const sheets = pages && objects(pages, surface)
  const lake = Number(new URLSearchParams(location.search).get('lake'))
  const step = walker(camera, canvas, startingView({ lake }), {
    footing, things: pages ?? undefined, wake, rooted: false,
  })
  let house, pending, last, stale = true

  function wake() {
    if (!pending && !canvas.inert && !document.hidden) pending = requestAnimationFrame(frame)
  }
  function redraw() {
    stale = true
    wake()
  }
  function frame(now) {
    pending = null
    const moving = step(last ? Math.min(0.1, (now - last) / 1000) : 1 / 60)
    // Resolve the print once at rest, without spending that cost on every step.
    if (Boolean(last) !== moving) {
      resize(moving)
      stale = true
    }
    last = moving ? now : 0
    if (!moving && !stale) return
    stale = false
    if (moving) hear(camera.position)
    surface.begin(camera)
    paint(camera)
    sheets?.(camera)
    house?.(camera)
    surface.end()
    if (moving) wake()
  }

  function resize(moving) {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    const scale = Math.min(1, Math.sqrt((moving ? 280000 : 850000) / (w * h)))
    canvas.width = Math.round(w * scale)
    canvas.height = Math.round(h * scale)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  const size = new ResizeObserver(() => {
    resize(Boolean(last))
    redraw()
  })
  original.replaceWith(canvas)
  size.observe(canvas)
  document.addEventListener('visibilitychange', redraw)
  import('./treehouse.js').then(module => module.treehouse(footing)).then(group => {
    house = objects(group, surface)
    redraw()
  }).catch(error => console.warn('Tree house unavailable', error))
  return { step, camera, canvas }
}
