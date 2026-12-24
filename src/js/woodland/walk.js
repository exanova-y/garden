// Getting about without a word of instruction, as in the Shenzhen walking simulator
// (its scene/walker.ts and physics/motion.ts, less flight, climbing and ziplines):
// W/S walk, A/D sidestep, arrow keys or a drag turn the head, Shift or a double-tapped
// W runs, Space jumps. A tap on the ground walks there, for screens without keys.
import { Plane, Raycaster, Vector2, Vector3 } from 'three'
import { heightAt } from '../grove/relief.js'
import { clear } from './stand.js'

const EYE = 1.7 // metres above the feet
const WALK = 6 // m/s; brisk, since the forest is large
const RUN = 4 // times faster
const TURN = 1.6 // rad/s with the arrow keys
const DRAG = 0.004 // radians a pixel dragged
const MAX_PITCH = Math.PI / 2 - 0.05
const G = 9.81 // m/s²
const JUMP = 4.2 // m/s; √(2·G·0.9), so a jump peaks near 0.9 m
const DOUBLE_TAP = 300 // milliseconds between two presses of W that mean "run"
const TAP = 6 // pixels a pointer may move and still be a tap
const FAR = 60 // metres: taps past this (the sky, the far floor) are not walked to
const USED = /^(Key[WASD]|Arrow|Space|Shift)/

/**
 * The physical key, as event.code names it. Some input methods and remote keyboards
 * leave code empty, which would drop the key, so it is rebuilt from the character.
 */
function physical(event) {
  if (event.code && event.code !== 'Unidentified') return event.code
  if (/^[a-z]$/i.test(event.key)) return `Key${event.key.toUpperCase()}`
  return event.key === ' ' ? 'Space' : event.key
}

/**
 * Lets the visitor steer `camera` from `canvas`. `start(aspect)` gives `{ x, z, yaw, pitch }`
 * (radians; yaw 0 faces -z and grows to the left, negative pitch looks down).
 * `linkAt(raycaster)` may name a link under the pointer (a URL, or null): a tap on
 * one opens it instead of walking there. Returns `step(seconds)`, true when the view
 * changed.
 */
export function walker(camera, canvas, start, linkAt = () => null, wake = () => {}) {
  let aspect = camera.aspect
  const view = start(aspect)
  let atStart = true
  const held = new Set()
  const axis = (positive, negative) => Number(held.has(positive)) - Number(held.has(negative))
  const body = { height: 0, velocity: 0 }
  let [sprint, lastW, goal, drag, stale] = [false, -Infinity, null, null, true]
  const floor = new Plane(new Vector3(0, 1, 0), 0)
  const ray = new Raycaster()

  canvas.addEventListener('pointerdown', (event) => {
    // Leave a two-finger pinch to the browser without turning or walking.
    if (!event.isPrimary) {
      drag = null
      return
    }
    canvas.setPointerCapture(event.pointerId)
    drag = { x: event.clientX, y: event.clientY, moved: 0 }
  })
  /** The ray from the eye through a pointer event's place on the canvas. */
  const aim = (event) => {
    const box = canvas.getBoundingClientRect()
    const point = new Vector2(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    )
    ray.setFromCamera(point, camera)
    return ray
  }
  canvas.addEventListener('pointermove', (event) => {
    // A hand over a link, as on a page; otherwise the stylesheet's grab cursor.
    if (!drag) canvas.style.cursor = linkAt(aim(event)) ? 'pointer' : ''
    if (!drag) return
    const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y]
    if (dx || dy) atStart = false
    Object.assign(drag, { x: event.clientX, y: event.clientY, moved: drag.moved + Math.hypot(dx, dy) })
    // The head follows the pointer, as in a first-person game: drag right to look right.
    view.yaw -= dx * DRAG
    view.pitch -= dy * DRAG
    stale = true
    wake()
  })
  const release = (event) => {
    if (drag && drag.moved < TAP && event.type === 'pointerup') {
      const url = linkAt(aim(event))
      const hit = ray.ray.intersectPlane(floor, new Vector3())
      if (url) open(url, '_blank', 'noopener')
      else if (hit && hit.distanceTo(camera.position) < FAR) {
        goal = hit
        wake()
      }
    }
    drag = null
  }
  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('pointercancel', release)
  addEventListener('keydown', (event) => {
    const code = physical(event)
    if (!USED.test(code) || event.metaKey || event.ctrlKey) return
    // Arrow keys and Space would otherwise scroll the page.
    event.preventDefault()
    held.add(code)
    wake()
    if (event.repeat) return
    if (code === 'KeyW') {
      sprint = event.timeStamp - lastW < DOUBLE_TAP
      lastW = sprint ? -Infinity : event.timeStamp
    }
    if (code === 'Space' && body.height <= 0) body.velocity = JUMP
  })
  addEventListener('keyup', (event) => {
    const code = physical(event)
    held.delete(code)
    if (code === 'KeyW') sprint = false
  })
  // A key released while the window is unfocused never sends keyup.
  addEventListener('blur', () => {
    held.clear()
    sprint = false
  })

  return function step(seconds) {
    // A phone rotation can crop the pages. Reframe only until the visitor takes control.
    if (atStart && aspect !== camera.aspect) {
      aspect = camera.aspect
      Object.assign(view, start(aspect))
      stale = true
    }
    const turn = [axis('ArrowLeft', 'ArrowRight'), axis('ArrowUp', 'ArrowDown')]
    view.yaw += turn[0] * TURN * seconds
    view.pitch += turn[1] * TURN * seconds
    view.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, view.pitch))
    const [ahead, right] = [axis('KeyW', 'KeyS'), axis('KeyD', 'KeyA')]
    const running = sprint || held.has('ShiftLeft') || held.has('ShiftRight')
    const reach = WALK * (running ? RUN : 1) * seconds
    let [dx, dz] = [0, 0]
    if (ahead || right) {
      goal = null
      const [sin, cos] = [Math.sin(view.yaw), Math.cos(view.yaw)]
      dx = (-sin * ahead + cos * right) * reach
      dz = (-cos * ahead - sin * right) * reach
    } else if (goal) {
      const [gx, gz] = [goal.x - view.x, goal.z - view.z]
      const left = Math.hypot(gx, gz)
      const stride = Math.min(left, WALK * seconds)
      if (left < 0.05) goal = null
      else [dx, dz] = [(gx / left) * stride, (gz / left) * stride]
    }
    if (dx || dz) [view.x, view.z] = clear(view.x + dx, view.z + dz)
    if (dx || dz || turn[0] || turn[1]) atStart = false
    // Semi-implicit Euler under gravity; the feet stop at the ground.
    const airborne = body.height > 0 || body.velocity > 0
    if (airborne) {
      body.velocity -= G * seconds
      body.height = Math.max(0, body.height + body.velocity * seconds)
      if (body.height === 0) body.velocity = 0
    }
    if (!(stale || dx || dz || airborne || turn[0] || turn[1])) return false
    camera.position.set(view.x, heightAt(view.x, view.z) + EYE + body.height, view.z)
    camera.rotation.set(view.pitch, view.yaw, 0, 'YXZ')
    stale = false
    return true
  }
}
