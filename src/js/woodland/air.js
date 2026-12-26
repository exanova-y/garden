// What drifts in the air: dust that shows where it catches the sun, and leaves (flutter.js).
// Drawn on a clear sheet over the picture, so the panorama and the live forest share one air,
// and the forest, millions of triangles, is not drawn again because a leaf moved. Nothing
// hides them, so all are near, before most of what stands in the forest.
import { focal } from './cube.js'
import { between, dot, Flutter } from './flutter.js'
import { blow, ease, gale, TOWARD } from './gale.js'
import { SUNWARD } from './sun.js'

const DUST = { count: 700, reach: 2, size: 0.001, sink: 0.005, colour: '255, 232, 184' } // metres, m/s
const STIR = { calm: 0.015, wind: 0.14, wander: 0.012 } // m/s at which dust is carried, and strays from that
const NEAREST = 0.4 // metres: closer, a speck would streak across the view
// Forward scattering, as of haze (GPU Gems 2, chapter 16, 16.2.2: 0.75 to 0.999 for Mie).
const FORWARD = 0.76

/** Light a speck sends to the eye, by the cosine between the gaze and the sun; mean 1 all round. */
export function phase(cos, g = FORWARD) {
  const square = g * g
  const lobe = (1 + cos * cos) / (1 + square - 2 * g * cos) ** 1.5
  return ((3 * (1 - square)) / (2 * (2 + square))) * lobe
}

/** A gaze as unit vectors `{ right, up, ahead }`; angles as in vantage.js. */
export function axes({ yaw, pitch }) {
  const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)]
  return { right: [cy, 0, -sy], up: [sy * sp, cp, cy * sp], ahead: [-sy * cp, sp, -cy * cp] }
}

/** `value` brought within `reach` of 0, as if the air repeated itself. */
export const wrap = (value, reach) => value - 2 * reach * Math.round(value / (2 * reach))

const dust = Array.from({ length: DUST.count }, () => ({
  at: [0, 0, 0].map(() => between([-DUST.reach, DUST.reach])),
  beat: between([0, 100]),
}))

function drift(seconds, strength, moved) {
  const carried = STIR.calm + (STIR.wind - STIR.calm) * strength
  for (const speck of dust) {
    const beat = (speck.beat += seconds)
    const step = [
      carried * TOWARD[0] + STIR.wander * Math.sin(beat * 0.35),
      STIR.wander * Math.sin(beat * 0.45 + 2) - DUST.sink,
      carried * TOWARD[1] + STIR.wander * Math.cos(beat * 0.3),
    ]
    speck.at = speck.at.map((v, i) => wrap(v + step[i] * seconds - moved[i], DUST.reach))
  }
}

function sprinkle(pen, see, ratio) {
  for (const speck of dust) {
    const seen = see(speck.at)
    if (!seen) continue
    const far = Math.hypot(...speck.at)
    // A flake flashes as it turns; away from the sun hardly any light comes back at all.
    const flash = 0.45 + 0.55 * Math.sin(speck.beat * 0.9) ** 2
    const near = Math.min(1, Math.max(0, 2 * (far - NEAREST)))
    const bright = 0.5 * near * phase(dot(speck.at, SUNWARD) / far) * flash * Math.max(0, 1 - far / DUST.reach)
    if (bright < 0.02) continue
    const radius = 2 * ratio * Math.min(1.6, Math.max(0.8, (DUST.size * seen.scale) / ratio))
    const [x, y] = seen.place
    const soft = pen.createRadialGradient(x, y, 0, x, y, radius)
    soft.addColorStop(0, `rgba(${DUST.colour}, ${Math.min(0.85, bright)})`)
    soft.addColorStop(1, `rgba(${DUST.colour}, 0)`)
    pen.fillStyle = soft
    pen.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
  }
}

let pose = null
/**
 * Fills the air before the picture. `source()` gives the eye, `{ x, y, z, yaw, pitch }`;
 * called again, the same air goes on round another eye. Still for whoever asks for less motion.
 */
export function breathe(source) {
  const started = pose
  pose = source
  if (started || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const sheet = document.createElement('canvas')
  sheet.className = 'woodland-air'
  sheet.setAttribute('aria-hidden', 'true')
  document.body.append(sheet)
  const pen = sheet.getContext('2d')
  const flutter = new Flutter()
  flutter.load()
  blow()
  let [last, strength, eye, from] = [0, 0, null, null]

  let frame = 0, due = 0
  function sync() {
    cancelAnimationFrame(frame)
    last = due = 0
    if (!document.hidden && !document.querySelector('dialog[open]')) frame = requestAnimationFrame(draw)
  }
  document.addEventListener('visibilitychange', sync)
  document.addEventListener('toggle', sync, true)
  document.addEventListener('close', sync, true)
  sync()

  function draw(now) {
    frame = requestAnimationFrame(draw)
    // The translucent overlay can otherwise repaint a whole Retina display at 120 Hz.
    if (now < due - 1) return
    due = Math.max(due, now - 12) + 1000 / 30
    const seconds = Math.min(0.1, (now - last) / 1000)
    last = now
    const { clientWidth, clientHeight } = sheet
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(1200000 / (clientWidth * clientHeight)))
    const [width, height] = [clientWidth, clientHeight].map((n) => Math.round(n * ratio))
    if (!width || !height) return
    if (sheet.width !== width || sheet.height !== height) Object.assign(sheet, { width, height })
    const { x, y, z, ...angles } = pose()
    // Handed to another eye, the air stays where it is instead of leaping.
    const moved = eye && from === pose ? [x - eye[0], y - eye[1], z - eye[2]] : [0, 0, 0]
    ;[eye, from] = [[x, y, z], pose]
    const [gaze, lens] = [axes(angles), focal(height)]
    const see = (at) => {
      const depth = dot(at, gaze.ahead)
      if (depth < 0.2) return null
      const scale = lens / depth
      const place = [width / 2 + scale * dot(at, gaze.right), height / 2 - scale * dot(at, gaze.up)]
      const seen = place.every((v, i) => Math.abs(v / [width, height][i] - 0.5) < 0.75)
      return seen ? { place, scale } : null
    }

    strength = ease(strength, gale.up, seconds)
    drift(seconds, strength, moved)
    flutter.update(seconds, strength, gaze, [width / 2 / lens, height / 2 / lens], moved)
    pen.setTransform(1, 0, 0, 1, 0, 0)
    pen.clearRect(0, 0, width, height)
    sprinkle(pen, see, ratio)
    flutter.draw(pen, see, gaze)
  }
}
