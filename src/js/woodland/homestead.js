// Where the tree house stands: plain numbers, so stand.js can ask in Node. The spot was
// searched for: the nearest to the landing (14 m to its edge) that keeps off the clearing, out
// of the sun's way to the notes, and 6 m from every tree that carries things (home.js).
export const HOUSE = { x: 21, z: -3.5, turn: (195 * Math.PI) / 180 }
/** Metres from the model's origin down to the foot of its ladder. */
export const LIFT = 7.2
/** The trunks that carry it, in its own frame. */
export const TRUNKS = [
  { x: 0, z: -1.1 }, { x: 4.8, z: 12.8 }, { x: 0.9, z: 10.7 }, { x: 5.3, z: 19 },
  { x: -0.1, z: 22.3 }, { x: 1.1, z: 23.1 }, { x: 6.8, z: 6.8 }, { x: 11.2, z: 12.4 },
]
/** The ladder: where it stands, the climber beside it, the deck's height, and where one steps off. */
export const LADDER = {
  x: 6.57,
  z: 12.61,
  top: -0.1,
  climber: { x: 6.57, z: 13 },
  off: { x: 5.9, z: 14 },
  foot: { x: 6.57, z: 13.8 },
}
const GIRTH = 0.85 // metres: a trunk's radius and a walker's shoulder
// The decks, cabins and bridges in the house's frame, and a margin for the forest's crowns.
const PLOT = { x: [-10, 18], z: [-8, 34] }

const [cos, sin] = [Math.cos(HOUSE.turn), Math.sin(HOUSE.turn)]
/** A place in the house's frame, in the world's. */
export const placed = ({ x, z }) => ({ x: HOUSE.x + cos * x + sin * z, z: HOUSE.z - sin * x + cos * z })
/** And back. */
export const inside = ({ x, z }) => {
  const [dx, dz] = [x - HOUSE.x, z - HOUSE.z]
  return { x: cos * dx - sin * dz, z: sin * dx + cos * dz }
}
const POSTS = TRUNKS.map(placed)

/** Whether the forest leaves this spot to the house. */
export function cleared(x, z) {
  const { x: u, z: v } = inside({ x, z })
  return u > PLOT.x[0] && u < PLOT.x[1] && v > PLOT.z[0] && v < PLOT.z[1]
}

/** A point moved out of any of the house's trunks. */
export function aside(x, z) {
  for (const post of POSTS) {
    const away = Math.hypot(x - post.x, z - post.z)
    if (away >= GIRTH) continue
    const push = GIRTH / Math.max(away, 1e-3)
    return [post.x + (x - post.x) * push, post.z + (z - post.z) * push]
  }
  return [x, z]
}
