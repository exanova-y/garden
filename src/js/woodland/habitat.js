// Where the animals are, written down like the trees round the landing (home.js):
// each has its own spot and keeps it. No three.js: tests/fauna.test.mjs reads this.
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

/** Every animal as `{ kind, x, y, z, turn, clip, from, calm }` in the scene: metres, radians about the vertical. */
export const HABITAT = GEESE.map(({ deck, y, turn, clip, from, calm = false }) => ({
  kind: 'goose',
  ...placed({ x: deck[0], z: deck[1] }),
  y,
  turn: turn + HOUSE.turn,
  clip,
  from,
  calm,
}))
