// Desktop only. Looking and reading stay in the panorama. Track keys through
// the download so the walker inherits the keys still held, even after a turn.
import { breathe } from './air.js'
import { physical, TURN, USED } from './controls.js'

export function exploration(canvas, viewport, { look, turn, busy, dispose }) {
  const events = new AbortController()
  const { signal } = events
  const held = new Set()
  let last = 0
  let frame = 0
  let intent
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
    if (!walker || signal.aborted || busy() || document.hidden || document.querySelector('dialog[open]')) return
    events.abort()
    cancelAnimationFrame(frame)
    status.remove()
    canvas.inert = false
    walker.enter(look(), held, intent)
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
    if (intent) {
      intent = next
      return
    }
    intent = next
    status.textContent = 'Loading forest…'
    try {
      // Start the two foreground models alongside the JavaScript module graph.
      for (const kind of ['pine', 'aspen']) {
        const link = document.createElement('link')
        Object.assign(link, { rel: 'preload', as: 'fetch', crossOrigin: '', href: '/assets/woodland/' + kind + '.glb' })
        document.head.append(link)
      }
      const scene = await import('./scene.js')
      await scene.sheets
      ;({ step: walker, camera } = scene)
      enter()
    } catch (error) {
      console.warn('Cannot start the walk', error)
      status.textContent = 'Walking unavailable. You can still look around.'
    }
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
  return { enter, walk: (ray) => request({ ray }) }
}
