// Where the animals are, written down like the trees round the landing (home.js):
// each has its own spot and keeps it. No three.js: tests/fauna.test.mjs reads this.
import { heightAt } from '../grove/relief.js'
import { WATER } from '../grove/shore.js'
import { HOUSE, placed } from './homestead.js'

// Geese on the tree house, in the house's own frame so they move with it
// (homestead.js): `deck` is x and z there, `y` the height of the planks under the
// feet in the scene, `turn` the way the bird faces, from the house's own heading.
// `clip` is the loop it plays (goose.glb) and `from` the seconds into it at which
// it starts, so birds side by side do not move as one. A `calm` one does not look up
// when a visitor comes close (fauna.js): it would have to get to its feet to do so.
const GEESE = [
  // The porch, the side toward the landing: three together.
  { deck: [9.6, 13.6], y: 9.85, turn: 1.63, clip: 'Goose_Idle_01', from: 0 },
  { deck: [9, 14.6], y: 9.85, turn: 1.11, clip: 'Goose_Idle_Eat_02', from: 6 },
  { deck: [8.2, 15.6], y: 9.88, turn: 0.38, clip: 'Goose_Sit_Idle', from: 2, calm: true },
  // The tent platform and the lower deck by the rope bridge, open above.
  { deck: [7.8, 5.6], y: 6.27, turn: 2.77, clip: 'Goose_Idle_02', from: 4 },
  { deck: [-1, 8.6], y: 7.15, turn: -1.64, clip: 'Goose_Idle_03', from: 1 },
]

// Geese at the lake, placed from the water's edge so that they keep to it if the basin is
// reshaped: `bearing` is the way from the middle of the lake to the bird, in degrees from
// east toward south; `ashore` is metres up the bank from the waterline, or out on the water
// if negative; `facing` is the way it looks, from straight inland. The pack has no swimming
// loop: one afloat plays a sitting one, legs under it, and is `calm` so it never stands up.
// One that stands on the bank defends it (territory.js); a `bold` one also charges.
/** The middle of the lake. */
export const MIDDLE = { x: -95, z: -25 }
const FLOAT = 0.1 // metres of a sitting bird under the surface
const FLOCK = [
  // Where the path from the landing first meets the water.
  { bearing: 16.5, ashore: 1.1, facing: 2.6, clip: 'Goose_Idle_02', from: 3, bold: true },
  { bearing: 18.2, ashore: 2.4, facing: 0.5, clip: 'Goose_Bird_Feeding', from: 0 },
  { bearing: 19.4, ashore: 0.9, facing: -2.2, clip: 'Goose_Idle_Eat_02', from: 5 },
  { bearing: 20.8, ashore: 3.2, facing: 1.9, clip: 'Goose_Sit_Forward_Idle_02', from: 2, calm: true },
  { bearing: 22.3, ashore: 1.6, facing: -0.7, clip: 'Goose_Bed_Sleep_Idle', from: 7, calm: true },
  { bearing: 17.4, ashore: -3.5, facing: 1.2, clip: 'Goose_Sit_Idle', from: 1 },
  { bearing: 20.1, ashore: -6, facing: -1.9, clip: 'Goose_Sit_Forward_Idle_02', from: 4 },
  { bearing: 21.6, ashore: -4.2, facing: -2.6, clip: 'Goose_Sit_Idle', from: 8 },
  // The south bank, seen across the water from there.
  { bearing: 68, ashore: 1.4, facing: 3, clip: 'Goose_Idle_03', from: 2, bold: true },
  { bearing: 70.5, ashore: 0.8, facing: -1, clip: 'Goose_Idle_Eat_02', from: 9 },
  { bearing: 66, ashore: -5, facing: 0.4, clip: 'Goose_Sit_Idle', from: 6 },
]

function lakeside({ bearing, ashore, facing, clip, from, calm = false, bold = false }) {
  const [dx, dz] = [Math.cos((bearing * Math.PI) / 180), Math.sin((bearing * Math.PI) / 180)]
  let out = 0
  while (heightAt(MIDDLE.x + out * dx, MIDDLE.z + out * dz) < WATER && out < 400) out += 0.1
  const [x, z] = [MIDDLE.x + (out + ashore) * dx, MIDDLE.z + (out + ashore) * dz]
  const afloat = ashore < 0
  const y = afloat ? WATER - FLOAT : heightAt(x, z)
  const guards = !calm && !afloat
  return { kind: 'goose', x, y, z, turn: Math.atan2(dx, dz) + facing, clip, from, calm: !guards, afloat, guards, bold }
}

/**
 * Every animal as `{ kind, x, y, z, turn, clip, from, calm, afloat, guards, bold }` in the scene:
 * metres, radians about the vertical. One `afloat` sits at its own `y`, not on what is beneath it.
 */
export const HABITAT = GEESE.map(({ deck, y, turn, clip, from, calm = false }) => ({
  kind: 'goose',
  ...placed({ x: deck[0], z: deck[1] }),
  y,
  turn: turn + HOUSE.turn,
  clip,
  from,
  calm,
  afloat: false,
})).concat(FLOCK.map(lakeside))
