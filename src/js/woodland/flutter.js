// Maple leaves the wind shakes loose. Few, so each is let go where the visitor is looking;
// in a calm the last ones come down and no more follow.
import { TOWARD } from './gale.js'
import { SUNWARD } from './sun.js'

const LEAF = { every: 4, size: [0.09, 0.15], fall: [0.45, 0.8], carried: 1.3, scans: [3, 7, 8] } // seconds, metres, m/s
const AWAY = [0.9, 2.4] // metres ahead at which one crosses the view
const LEAD = 1.6 // seconds before that at which it is let go, so it comes in from the side
const FLOOR = -1.6 // metres from the eye: gone by the ground
const NEAREST = 0.5 // closer, it would fill the view
const FARTHEST = 8

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const between = ([a, b]) => a + (b - a) * Math.random()
const rise = (value) => Math.min(1, Math.max(0, value))

/** Each scan as it is in the sun, and the same leaf in its own shade. */
async function pictures() {
  return Promise.all(LEAF.scans.map(async (n) => {
    const lit = new Image()
    lit.src = `/assets/woodland/leaves/${n}.webp`
    await lit.decode()
    const dim = document.createElement('canvas')
    dim.width = dim.height = lit.width
    const pen = dim.getContext('2d')
    pen.drawImage(lit, 0, 0)
    pen.globalCompositeOperation = 'source-atop'
    pen.fillStyle = 'rgba(38, 18, 6, 0.62)'
    pen.fillRect(0, 0, dim.width, dim.height)
    return { lit, dim }
  }))
}

export class Flutter {
  leaves = []
  #scans = null

  load() {
    pictures().then((made) => (this.#scans = made)).catch(() => {})
  }

  /** `half` is how far the view reaches sideways and up, a metre ahead. */
  #loose({ right, up, ahead }, half) {
    const depth = between(AWAY)
    const [x, y] = half.map((reach) => reach * depth * between([-0.7, 0.7]))
    const fall = between(LEAF.fall)
    const drift = [LEAF.carried * TOWARD[0], -fall, LEAF.carried * TOWARD[1]]
    this.leaves.push({
      at: ahead.map((a, i) => a * depth + right[i] * x + up[i] * y - drift[i] * LEAD),
      fall,
      age: 0,
      beat: between([0, 100]),
      size: between(LEAF.size),
      spin: between([0.5, 1.1]),
      scan: Math.floor(between([0, LEAF.scans.length])),
    })
  }

  /** Moves the leaves on in a wind of `strength`, 0 to 1; `moved` is how far the eye went. */
  update(seconds, strength, gaze, half, moved) {
    if (Math.random() < (seconds * strength * strength) / LEAF.every) this.#loose(gaze, half)
    for (const leaf of this.leaves) {
      leaf.age += seconds
      leaf.beat += seconds
      const carried = LEAF.carried * (0.15 + 0.85 * strength) + 0.35 * Math.sin(leaf.beat * 1.7)
      const step = [carried * TOWARD[0], -leaf.fall * (1 - 0.35 * Math.cos(leaf.beat * 3.4)), carried * TOWARD[1]]
      leaf.at = leaf.at.map((v, i) => v + step[i] * seconds - moved[i])
      leaf.far = Math.hypot(...leaf.at)
    }
    this.leaves = this.leaves.filter(({ at, far }) => at[1] > FLOOR && far < FARTHEST)
  }

  /** `see(at)` gives the place on the sheet, `[x, y]`, and how large a metre is there. */
  draw(pen, see, gaze) {
    if (!this.#scans) return
    for (const leaf of this.leaves) {
      const seen = see(leaf.at)
      // Faint when let go, by the ground, far off and against the eye, so none pops in or out.
      const alpha = rise(2 * leaf.age) * rise(2 * (leaf.at[1] - FLOOR)) *
        rise(3 * (leaf.far - NEAREST)) * rise((FARTHEST - leaf.far) / 2)
      if (seen && alpha > 0) this.#print(pen, leaf, seen, gaze, alpha)
    }
    pen.globalAlpha = 1
  }

  #print(pen, leaf, { place, scale }, gaze, alpha) {
    // It rocks from side to side as it turns, as a flat thing does falling.
    const [turn, rock] = [leaf.beat * leaf.spin, 0.9 * Math.sin(leaf.beat * 1.7)]
    const [st, ct, sr, cr] = [Math.sin(turn), Math.cos(turn), Math.sin(rock), Math.cos(rock)]
    const across = [ct * cr, sr, st * cr]
    const along = [-st, 0, ct]
    const face = [sr * ct, -cr, sr * st]
    const span = leaf.size * scale
    pen.setTransform(
      span * dot(across, gaze.right), -span * dot(across, gaze.up),
      span * dot(along, gaze.right), -span * dot(along, gaze.up),
      ...place,
    )
    // Sunlight comes off the near face, or through from the far one, a little less.
    const sun = dot(face, SUNWARD)
    const through = sun * dot(face, gaze.ahead) > 0
    const light = 0.2 + 0.8 * Math.abs(sun) * (through ? 0.85 : 1)
    const { lit, dim } = this.#scans[leaf.scan]
    pen.globalAlpha = alpha
    pen.drawImage(lit, -0.5, -0.5, 1, 1)
    pen.globalAlpha = alpha * (1 - light)
    pen.drawImage(dim, -0.5, -0.5, 1, 1)
  }
}
