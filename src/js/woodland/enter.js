// Looking and reading stay in the panorama. Track keys through
// the download so the walker inherits the keys still held, even after a turn.
import { physical, TURN, USED } from './controls.js'
import { startTrees } from './first.js'

// Dust and leaves are optional. A failed download must leave the reader and walker usable.
export function breathe(source) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  import('./air.js').then((air) => air.breathe(source)).catch((error) => console.warn('Air unavailable', error))
}

export function exploration(canvas, viewport, { look, turn, busy, dispose }) {
  const events = new AbortController()
  const { signal } = events
  const held = new Set()
  let last = 0
  let frame = 0
  const quality = new URLSearchParams(location.search).get('quality')
  let software = matchMedia('(pointer: coarse)').matches || ['panorama', 'software'].includes(quality)
  let loading = false
  let automatic = false
  let complete = false
  let intent
  let tier
  let walker
  let camera
  const status = document.createElement('span')
  status.className = 'woodland-status'
  status.setAttribute('role', 'status')
  viewport.append(status)

  function rotate(now) {
    frame = 0
    const axis = (a, b) => Number(held.has(a)) - Number(held.has(b))
    const x = axis('ArrowLeft', 'ArrowRight')
    const y = axis('ArrowUp', 'ArrowDown')
    if ((!x && !y) || signal.aborted) return
    const radians = TURN * (last ? Math.min(0.1, (now - last) / 1000) : 1 / 60)
    turn(x * radians, y * radians)
    last = now
    frame = requestAnimationFrame(rotate)
  }

  function enter() {
    if (signal.aborted || busy() || document.hidden || document.querySelector('dialog[open]')) return
    if (automatic && !loading) return request()
    if (!walker || (!complete && !intent)) return
    events.abort()
    cancelAnimationFrame(frame)
    status.remove()
    canvas.inert = false
    walker.enter(look(), held, intent ?? {})
    document.documentElement.dataset.graphics = tier
    const { position, rotation } = camera
    breathe(() => ({ x: position.x, y: position.y, z: position.z, yaw: rotation.y, pitch: rotation.x }))
    viewport.style.pointerEvents = 'none'
    // Let the live camera submit the inherited pose before revealing the canvas.
    requestAnimationFrame(() => {
      const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220
      const fade = viewport.animate([{ opacity: 1 }, { opacity: 0 }], { duration, fill: 'forwards' })
      fade.finished.then(dispose)
    })
  }

  async function request(next) {
    if (signal.aborted) return
    if (next) {
      intent = next
      status.textContent = 'Loading forest…'
    }
    if (loading) return enter()
    automatic = false
    loading = true
    try {
      if (!software) {
        const graphics = await import('./graphics.js')
        software = !graphics.selectGraphics(canvas, quality)
        tier = graphics.tier
      }
      if (software) {
        if (!intent) {
          loading = false
          return
        }
        const module = await import('./software.js')
        ;({ step: walker, camera, canvas } = await module.software(canvas))
        tier = 'software'
        return enter()
      }
      startTrees()
      const scene = await import('./scene.js')
      await scene.sheets
      ;({ step: walker, camera } = scene)
      // A deliberate step can enter as soon as the papers work. For an automatic
      // transition, keep the baked forest until the remaining species are present.
      enter()
      await Promise.all([scene.contents, scene.residents])
      complete = true
      enter()
    } catch (error) {
      console.warn('Cannot start the walk', error)
      if (signal.aborted) return
      loading = false
      walker = null
      if (!software) {
        software = true
        if (intent) return request(intent)
      } else status.textContent = 'Could not load the forest. Press W or tap the ground to retry.'
    }
  }

  function upgrade() {
    const network = navigator.connection
    if (loading || software || network?.saveData || /2g/.test(network?.effectiveType)) return
    automatic = true
    requestAnimationFrame(enter)
  }

  addEventListener('keydown', (event) => {
    const code = physical(event)
    if (!USED.test(code) || event.metaKey || event.ctrlKey || event.altKey || document.querySelector('dialog[open]')) return
    event.preventDefault()
    held.add(code)
    if (code.startsWith('Arrow')) {
      if (!frame) {
        last = 0
        frame = requestAnimationFrame(rotate)
      }
    } else if (!event.repeat && !code.startsWith('Shift')) request({ code })
  }, { signal })
  addEventListener('keyup', (event) => held.delete(physical(event)), { signal, capture: true })
  addEventListener('blur', () => held.clear(), { signal })
  document.addEventListener('visibilitychange', enter, { signal })
  document.addEventListener('close', enter, { signal, capture: true })
  return { enter, upgrade, walk: (ray) => request({ ray }) }
}
