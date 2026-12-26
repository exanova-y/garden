// Getting about without a word of instruction, as in the Shenzhen walking simulator
// (its scene/walker.ts and physics/motion.ts, less flight, climbing and ziplines):
// W/S walk, A/D sidestep, arrow keys or a drag turn the head, Shift or a double-tapped
// W runs, Space jumps. A tap on the ground walks there, for screens without keys.
import { Plane, Raycaster, Vector2, Vector3 } from 'three'
import { TURN, DRAG, PAN, MAX_PITCH, TAP, FAR, USED, physical } from './controls.js'

const EYE = 1.7 // metres above the feet
const WALK = 6 // m/s; brisk, since the forest is large
const RUN = 4 // times faster
const CAREFUL = { walk: 3, run: 2 } // the same up in the tree house, where rooms are small
const CLIMB = 2.2 // m/s on the ladder
const LEDGE = 0.6 // metres above the floor at which the feet have left it
const SETTLE = 14 // 1/s: how fast the eye follows the feet up a stair
const G = 9.81 // m/s²
const JUMP = 4.2 // m/s; √(2·G·0.9), so a jump peaks near 0.9 m
const DOUBLE_TAP = 300 // milliseconds between two presses of W that mean "run"
/**
 * Lets the visitor steer `camera` from `canvas`. `start(aspect)` gives `{ x, z, yaw, pitch }`
 * (radians; yaw 0 faces -z and grows to the left, negative pitch looks down).
 * `things` speaks for whatever in the scene answers the pointer itself: `tapAt(raycaster)`
 * is true when it has taken a tap (nothing is walked to then), `hoverAt(raycaster)`
 * when the pointer is over something that would, and `reading()` while it holds the
 * keyboard. `footing` is what the feet meet (footing.js); walking into its ladder climbs it.
 * Where `rooted`, the visitor stays at `start`, and a drag only turns the head.
 * Returns `step(seconds)`, true when the view changed.
 */
const NOTHING = { tapAt: () => false, hoverAt: () => false, reading: () => false }
export function walker(camera, canvas, start, { footing, things = NOTHING, wake = () => {}, rooted = false }) {
  let aspect = camera.aspect
  const view = start(aspect)
  let atStart = true
  const held = new Set()
  let impulse = null
  const down = (key) => held.has(key) || impulse === key
  const axis = (positive, negative) => Number(down(positive)) - Number(down(negative))
  const body = { x: view.x, y: 0, z: view.z, velocity: 0, rung: 0 } // the feet; rung: 1 climbing, -1 descending
  body.y = footing.floorAt(view.x, view.z, 0)
  let lag = 0 // metres the eye is still behind the feet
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
    if (!drag) canvas.style.cursor = things.hoverAt(aim(event)) ? 'pointer' : ''
    if (!drag) return
    const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y]
    Object.assign(drag, { x: event.clientX, y: event.clientY, moved: drag.moved + Math.hypot(dx, dy) })
    if (dx || dy) atStart = false
    // The head follows the pointer, as in a first-person game: drag right to look right.
    const turn = rooted || event.pointerType === 'touch' ? PAN : DRAG
    view.yaw -= dx * turn
    view.pitch -= dy * turn
    stale = true
    wake()
  })
  const release = (event) => {
    const tap = drag && drag.moved < TAP && event.type === 'pointerup'
    drag = null
    if (tap) {
      const taken = things.tapAt(aim(event))
      if (rooted || taken) return
      floor.constant = -body.y
      const hit = footing.aloft(body) ? ray.ray.intersectPlane(floor, new Vector3()) : footing.ground(ray.ray, FAR)
      if (hit && hit.distanceTo(camera.position) < FAR) {
        goal = hit
        wake()
      }
    }
  }
  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('pointercancel', release)
  addEventListener('keydown', (event) => {
    const code = physical(event)
    if (rooted || canvas.inert || !USED.test(code) || event.metaKey || event.ctrlKey || things.reading()) return
    // Arrow keys and Space would otherwise scroll the page.
    event.preventDefault()
    held.add(code)
    wake()
    if (event.repeat) return
    if (code === 'KeyW') {
      sprint = event.timeStamp - lastW < DOUBLE_TAP
      lastW = sprint ? -Infinity : event.timeStamp
    }
    if (code === 'Space' && !body.velocity && !body.rung) body.velocity = JUMP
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

  // The view can turn while models load. Start from its final pose, and give a
  // released movement key one step without replaying the entire loading delay.
  step.enter = ({ yaw, pitch }, keys, { code, ray: target }) => {
    Object.assign(view, { yaw, pitch })
    atStart = false
    for (const key of keys) held.add(key)
    if (code === 'Space') body.velocity = JUMP
    else if (code && ![...keys].some((key) => key.startsWith('Key'))) impulse = code
    if (target) {
      ray.ray.origin.set(body.x, body.y + EYE, body.z)
      ray.ray.direction.set(...target).normalize()
      goal = footing.ground(ray.ray, FAR)
    }
    stale = true
    wake()
  }
  return step

  function step(seconds) {
    // A phone rotation can crop the pages. Reframe only until the visitor takes control.
    if (atStart && aspect !== camera.aspect) {
      aspect = camera.aspect
      Object.assign(view, start(aspect))
      Object.assign(body, { x: view.x, z: view.z, y: footing.floorAt(view.x, view.z, 0) })
      stale = true
    }
    const turn = [axis('ArrowLeft', 'ArrowRight'), axis('ArrowUp', 'ArrowDown')]
    view.yaw += turn[0] * TURN * seconds
    view.pitch += turn[1] * TURN * seconds
    view.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, view.pitch))
    const [ahead, right] = [axis('KeyW', 'KeyS'), axis('KeyD', 'KeyA')]
    impulse = null
    const running = sprint || held.has('ShiftLeft') || held.has('ShiftRight')
    const aloft = footing.aloft(body)
    const pace = aloft ? CAREFUL.walk : WALK
    const reach = pace * (running ? (aloft ? CAREFUL.run : RUN) : 1) * seconds
    let [dx, dz] = [0, 0]
    if (ahead || right) {
      goal = null
      const [sin, cos] = [Math.sin(view.yaw), Math.cos(view.yaw)]
      dx = (-sin * ahead + cos * right) * reach
      dz = (-cos * ahead - sin * right) * reach
    } else if (goal && !body.rung) {
      const [gx, gz] = [goal.x - body.x, goal.z - body.z]
      const left = Math.hypot(gx, gz)
      const stride = Math.min(left, pace * seconds)
      if (left < 0.05) goal = null
      else [dx, dz] = [(gx / left) * stride, (gz / left) * stride]
    }
    const moving = Boolean(dx || dz || (goal && body.rung))
    if (moving || turn[0] || turn[1]) atStart = false
    let falling = false
    const from = body.y
    if (body.rung || (moving && !body.velocity && (body.rung = footing.grab(body, dx, dz)))) {
      // On the ladder: ahead goes on the way it was taken, back returns.
      const way = goal ? 1 : ahead
      if (way && !footing.climb(body, way * body.rung * CLIMB * seconds)) [body.rung, goal] = [0, null]
    } else {
      if (moving && !footing.walk(body, dx, dz)) goal = null
      const ground = footing.floorAt(body.x, body.z, body.y)
      falling = body.velocity !== 0 || body.y - ground > LEDGE
      if (falling) {
        // Semi-implicit Euler under gravity; the feet stop at the ground.
        body.velocity -= G * seconds
        body.y = Math.max(ground, body.y + body.velocity * seconds)
        if (body.y === ground) body.velocity = 0
      } else {
        body.velocity = 0
        body.y = ground
      }
    }
    // Up a stair the feet jump and the eye glides after them; on open ground they go together.
    lag = aloft && !body.rung && !falling ? (lag + from - body.y) * Math.max(0, 1 - SETTLE * seconds) : 0
    if (Math.abs(lag) < 0.005) lag = 0
    if (!(stale || moving || falling || lag || turn[0] || turn[1])) return false
    camera.position.set(body.x, body.y + EYE + lag, body.z)
    camera.rotation.set(view.pitch, view.yaw, 0, 'YXZ')
    stale = false
    return true
  }
}
