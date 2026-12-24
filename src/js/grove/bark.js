// Piles on trees: each pile has one tree, pinned to its trunk in tidy columns
// (or, marked `hang`, hung from its branches: hang.js),
// starting from the coordinate stored for it in data/positions-3d.js. Pure
// arithmetic, like heap.js; the trunk's surface is asked of the forest.
import { treesNear } from "../woodland/stand.js";
import { heightAt } from "./relief.js";
import { widthOf } from "./heap.js";
import { hang } from "./hang.js";

const GAP = 0.05; // metres between neighbours in a column
const TALLEST = 2.4; // metres of column above its start, so the top stays in reach of the eye
// Trunks are fluted and the models may be swapped, so sheets stand a little
// proud of the measured radius rather than tight to it.
const PROUD = { factor: 1.05, plus: 0.015 };

// Without the loaded models (tests under Node) a trunk is a plain post.
const post = (tree, y) => ({ x: tree.x, z: tree.z, y: heightAt(tree.x, tree.z) - 0.08 + y, radius: 0.045 * tree.height });

// The tree a pile's start names: the nearest within two metres, so a stored
// coordinate survives small changes to the forest; failing that, a post there.
function treeAt(start) {
  let found = null;
  treesNear(start.x, start.z, 2, (tree, distance) => {
    if (!found || distance < found.distance) found = { tree, distance };
  });
  return found ? found.tree : { x: start.x, z: start.z, height: 18, missing: true };
}

// A cell is the upright rectangle a thing is given; pictures get a square and
// are fitted inside it once their proportions are known (piles.js).
// Where the things of a pile marked `around` go: degrees round the trunk from
// the pile's facing, and metres above its start, most important first. The
// first is in front at the height of the eye with the second just above it;
// the seventh is on the far side of the trunk at the height of the eye.
// On a stout trunk the rest go on its flanks, a quarter turn from the front
// and back sheets so that none crosses another, and apart in height from each
// other. A slender trunk has no room on its sides for sheets wider than
// itself, so there they stack in two columns, front and back.
const SLOTS = {
  stout: [[0, 1.0], [0, 1.5], [90, 1.25], [-90, 0.75], [0, 0.25], [90, 0.3], [180, 1.0], [-90, 1.6]],
  slender: [[0, 1.0], [0, 1.5], [180, 1.6], [180, 0.2], [0, 0.25], [180, 2.1], [180, 1.0]],
};
const SLENDER = 0.32; // metres of trunk radius below which sheets cannot go round the sides
const BOARD = 0.9; // radians between columns beyond which they stand side by side instead
const PINNED = 0.6; // metres above the foot at which pages start on a tree whose pile hangs

// The trunk at a height, ignoring boughs: where a slice of the tree takes in
// low boughs its measured radius jumps, and a sheet set against that would
// hang in the air; such a slice is replaced by the nearest clean one below.
function stem(tree, trunkAt, y) {
  // A forking aspen thickens by half over its first three metres; boughs
  // widen a slice several times over.
  const limit = trunkAt(tree, 1).radius * 1.75;
  for (let down = 0; down < y; down += 0.1) {
    const trunk = trunkAt(tree, y - down);
    if (trunk.radius <= limit) return { ...trunk, y: trunk.y + down };
  }
  return trunkAt(tree, y);
}

// A thing flat against the bark at a height and an angle round the trunk.
function against(tree, trunkAt, y, degrees) {
  const trunk = stem(tree, trunkAt, y);
  const angle = (degrees * Math.PI) / 180;
  const out = trunk.radius * PROUD.factor + PROUD.plus;
  return { upright: true, x: trunk.x + out * Math.sin(angle), y: trunk.y, z: trunk.z + out * Math.cos(angle), pitch: Math.PI / 2, yaw: angle, roll: 0 };
}

function around(things, pile, tree, { scale, trunkAt }, base = pile.start.y) {
  const slots = SLOTS[trunkAt(tree, base + 1).radius < SLENDER ? "slender" : "stout"];
  return things.slice(0, slots.length).map((item, i) => {
    const cell = { item, ...cellOf(item, scale) };
    const [turn, up] = slots[i];
    return { item, width: cell.width, cell, ...against(tree, trunkAt, base + up, pile.facing + turn) };
  });
}

const cellOf = (item, scale) => {
  const width = widthOf(item, scale);
  return { width, height: item.kind === "paper" ? (width * item.height) / item.width : width };
};

/**
 * Poses for every pile's things. `piles` is [{ start: { x, y, z }, facing, things }]
 * with things as items; `hang: true` hangs a pile from branches, `around: true`
 * spreads it round the trunk at different heights. `trunkAt(tree, y)` gives { x, y, z, radius } at y metres above the foot.
 * Piles whose tree is still downloading are saved in `waiting` for another pass.
 */
export function pin(piles, { scale = 0.02, trunkAt = post, boughsOf, available, waiting } = {}) {
  const poses = [];
  const measured = trunkAt;
  for (const pile of piles) {
    const tree = treeAt(pile.start);
    if (!tree.missing && available && !available(tree)) {
      waiting?.push(pile);
      continue;
    }
    // The forest can only measure its own trees; a pile whose tree has gone
    // stands on a plain post at its start, and the other piles are untouched.
    trunkAt = tree.missing ? post : measured;
    if (pile.hang) {
      // Pages are for reading, so they are never hung: on a tree whose pile
      // hangs, they are pinned to its trunk.
      const pages = pile.things.filter(item => item.kind === "paper");
      const rest = pile.things.filter(item => item.kind !== "paper");
      poses.push(...hang({ ...pile, things: rest }, tree, { scale, boughsOf, trunk: stem(tree, trunkAt, PINNED + 1) }), ...around(pages, pile, tree, { scale, trunkAt }, PINNED));
      continue;
    }
    if (pile.around) {
      poses.push(...around(pile.things, pile, tree, { scale, trunkAt }));
      continue;
    }
    const cells = pile.things.map(item => ({ item, ...cellOf(item, scale) }));
    // Fill a column to the height limit, then start the next beside it.
    const columns = [[]];
    let height = 0;
    for (const cell of cells) {
      if (height + cell.height > TALLEST && columns.at(-1).length) {
        columns.push([]);
        height = 0;
      }
      columns.at(-1).push(cell);
      height += cell.height + GAP;
    }
    // Columns are spaced round the trunk just far enough that the widest
    // sheets, each flat against the bark, do not cross at their edges. On a
    // trunk too slender for that (the columns would end up on its flanks,
    // edge-on to the visitor) they stand side by side instead, all facing the
    // same way, like notices on a board nailed to the tree.
    const girth = trunkAt(tree, pile.start.y + 1).radius * PROUD.factor;
    const widest = Math.max(...cells.map(cell => cell.width));
    const step = 2 * Math.atan((widest / 2 + GAP / 2) / girth);
    const board = step > BOARD;
    const facing = (pile.facing * Math.PI) / 180;
    columns.forEach((column, i) => {
      const place = i - (columns.length - 1) / 2;
      const angle = board ? facing : facing + place * step;
      const aside = board ? place * (widest + GAP) : 0;
      // A straight line from the trunk's centre at the column's foot to its
      // centre at the top, standing off far enough to clear the trunk wherever
      // it bows out toward the visitor between: the column leans with the tree but stays a ruled line, where following
      // the bark sheet by sheet would stagger it.
      const tall = column.reduce((sum, cell) => sum + cell.height + GAP, 0);
      const slices = [0, 0.25, 0.5, 0.75, 1].map(t => ({ t, ...stem(tree, trunkAt, pile.start.y + t * tall) }));
      const [low, high] = [slices[0], slices.at(-1)];
      const out = PROUD.plus + Math.max(...slices.map(({ t, x, z, radius }) =>
        radius * PROUD.factor
          + (x - low.x - (high.x - low.x) * t) * Math.sin(angle)
          + (z - low.z - (high.z - low.z) * t) * Math.cos(angle)));
      let foot = 0;
      for (const cell of column) {
        const t = (foot + cell.height / 2) / tall;
        poses.push({
          item: cell.item, width: cell.width, cell, upright: true,
          x: low.x + (high.x - low.x) * t + out * Math.sin(angle) + aside * Math.cos(angle),
          y: low.y + (high.y - low.y) * t,
          z: low.z + (high.z - low.z) * t + out * Math.cos(angle) - aside * Math.sin(angle),
          pitch: Math.PI / 2, yaw: angle, roll: 0,
        });
        foot += cell.height + GAP;
      }
    });
  }
  return poses;
}
