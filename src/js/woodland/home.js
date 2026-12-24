// The trees around the landing, written down. Elsewhere the forest is computed from
// position (stand.js), so retuning its density or its mix of kinds changes which
// trees stand where. These do not change: the home page's sheets and cut-outs are
// hung on them (grove/), and must find the same trunks and boughs every visit.
// Keyed by cell "ix,iz"; a cell of the square that is absent here is bare. `holds`
// marks a tree the home page's things hang on (data/positions-3d.js): while its kind
// is hidden (species.js) it is drawn as another kind, which their layout suits.
//
// Felled for light, when the sun stood behind the visitor's left shoulder: the trees
// of cells -4,-2, -4,0 and -3,-2, whose cells are bare now. The sun has since moved
// behind the right shoulder (sunlight.js, azimuth 150): keep the ground toward +x, +z
// of the tree faced open, or the landing falls into shade.

import { HIDDEN, STAND_IN } from './species.js'

/** Cells each way from the origin that are fixed: a square 64 m on a side. */
export const HOME_CELLS = 4

const WRITTEN = {
  // One of the ten young green maples; the rest stand below, at 8-14 m, the size that
  // suits their model.
  '-3,-1': { x: -21, z: -6, kind: 'maple', height: 11, turn: 0.9, lot: 0.4 },
  // Cell 2,-2 is bare for the tree house (homestead.js); its maple carried nothing.
  // Slender trees set by hand in bare cells, for the look of the landing's view:
  // aspens behind and to the left of the tree faced.
  '-3,-3': { x: -17, z: -22, kind: 'aspen', height: 18, turn: 1.2, lot: 0.1 },
  // A young spruce, thin, seen whole from the landing between the tree faced and the
  // maple with the hexagons, 18 m off. (An aspen stood in this cell, hidden by the pine.)
  '-2,-4': { x: -14.1, z: -27.5, kind: 'spruce', height: 12, turn: 3.3, lot: 0.2 },
  // For sheets read from the landing (scene.js), under the pine's boughs looking
  // toward the sun: 2.5 m ahead and 18° right of the gaze, near enough to read, and
  // clear of the sun's path to the pine's trunk. (Another aspen stood in this cell,
  // a step from the visitor's shoulder.)
  '-2,-2': { x: -8.27, z: -9.04, kind: 'aspen', height: 18, turn: 2.1, lot: 0.5 },
  '-3,-4': { x: -22.77, z: -25.84, kind: 'maple', height: 12.4, turn: 5.396, lot: 0.107 },
  // Cut down from 23.5 m when it stood between the old sun and the tree faced.
  // It carries a pile, so it stays.
  '-3,0': { x: -19.7, z: 2.35, kind: 'maple', height: 13, turn: 1.412, lot: 0.326, holds: 'pages' },
  '-3,1': { x: -18.87, z: 10.59, kind: 'maple', height: 14.9, turn: 1.31, lot: 0.567, holds: 'pages' },
  // Moved by hand from cell -2,-2: from the landing (scene.js) it stands back and to
  // the left of the tree faced, about 12 m off, where the hexagons hang in view.
  '-2,-3': { x: -11.5, z: -20.5, kind: 'maple', height: 15.9, turn: 0.079, lot: 0.995, holds: 'hexagons' },
  '-2,1': { x: -13.2, z: 9.44, kind: 'maple', height: 19.4, turn: 3.878, lot: 0.793, holds: 'pages' },
  '-2,2': { x: -12.82, z: 18.41, kind: 'maple', height: 10.3, turn: 1.771, lot: 0.79 },
  '-1,-4': { x: -3.77, z: -25.63, kind: 'maple', height: 8.5, turn: 6.086, lot: 0.734 },
  // Moved by hand from (-2.52, -17.99) in cell -1,-3: there it stood 3.7 m behind the
  // pine faced and grew up through its crown. Here it is clear of it, to the right.
  '0,-4': { x: 1.1, z: -25, kind: 'maple', height: 23.4, turn: 5.255, lot: 0.281, holds: 'pages' },
  // The tree the visitor lands facing (scene.js), a pine by choice: its straight
  // trunk carries the links note and the main pages. Its turn was found by trying
  // twelve: at this one a gap between its own boughs faces the sun (sunlight.js,
  // azimuth 150, elevation 34), which then falls on the trunk and the pages. If the
  // sun or the pine model changes, try the turns again.
  '-1,-2': { x: -3.8, z: -14.48, kind: 'pine', height: 22.8, turn: 0.52, lot: 0.081 },
  '0,1': { x: 3.12, z: 14.2, kind: 'maple', height: 17.4, turn: 2.337, lot: 0.002, holds: 'pages' },
  '1,3': { x: 13.48, z: 30.01, kind: 'maple', height: 14, turn: 5.255, lot: 0.281 },
  '2,1': { x: 22.36, z: 13.19, kind: 'maple', height: 13, turn: 5.966, lot: 0.127 },
  '2,2': { x: 18.38, z: 17.97, kind: 'maple', height: 9.5, turn: 0.079, lot: 0.995 },
  '2,3': { x: 18.63, z: 27.64, kind: 'maple', height: 13.8, turn: 0.978, lot: 0.968 },
  '3,1': { x: 29.84, z: 14.54, kind: 'maple', height: 9.5, turn: 4.699, lot: 0.46 },
  '3,2': { x: 26.06, z: 22.46, kind: 'maple', height: 10.6, turn: 4.545, lot: 0.527 },
}

/**
 * The trees as they stand now, by cell. While a kind is hidden (species.js) one that
 * holds the home page's things is drawn as the stand-in kind; the others stay as
 * written, so a few of a hidden kind can still be planted by hand.
 */
export const HOME_TREES = Object.fromEntries(
  Object.entries(WRITTEN).map(([cell, tree]) => [
    cell,
    tree.holds && HIDDEN.includes(tree.kind) ? { ...tree, kind: STAND_IN } : tree,
  ]),
)
