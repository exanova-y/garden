// Piles on trees: each pile has one tree and runs up its trunk, every sheet
// wrapped round the bark (or, marked `hang`, hung from its branches: hang.js),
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
// Radians of trunk a sheet may cover. Under a quarter turn, so its sides never
// leave the bark, its writing is not lost round the edge, and sheets on
// neighbouring flanks do not meet.
const WRAP = 1.5;
const BENDS = [0.8, 0.9, 1, 1.15, 1.35]; // of the trunk's radius: how tightly a sheet may bend to lie closest
const OFF = 0.012; // metres a wrapped sheet lies off the furthest bark behind it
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

// A thing wrapped round the bark, its middle `up` metres above the foot (or, with
// `foot`, its lower edge there) and at an angle round the trunk. It is made no
// wider than the trunk can carry, leans as the trunk leans, and is bent to
// the radius `bend` (weather.js).
function against(tree, trunkAt, item, scale, { up, foot }, degrees) {
  const angle = (degrees * Math.PI) / 180;
  const [ahead, aside] = [[Math.sin(angle), Math.cos(angle)], [Math.cos(angle), -Math.sin(angle)]];
  const cell = { item, ...cellOf(item, scale) };
  const fit = Math.min(1, (WRAP * stem(tree, trunkAt, up ?? foot + cell.height / 2).radius) / cell.width);
  cell.width *= fit;
  cell.height *= fit;
  const middle = up ?? foot + cell.height / 2;
  const slices = [0, 0.25, 0.5, 0.75, 1].map(t => ({ t, ...stem(tree, trunkAt, middle + (t - 0.5) * cell.height) }));
  const [low, high] = [slices[0], slices.at(-1)];
  const along = ([x, z]) => (high.x - low.x) * x + (high.z - low.z) * z;
  // The bark behind the sheet, as metres aside of its middle line and ahead of the
  // trunk's: no trunk is round or quite straight.
  const behind = slices.flatMap(({ t, x, z, radius, reach = () => radius }) => [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6].map(turn => {
    const [far, wander] = [reach(angle + turn), [x - low.x, z - low.z]];
    const drift = way => wander[0] * way[0] + wander[1] * way[1] - along(way) * t;
    return [far * Math.sin(turn) + drift(aside), far * Math.cos(turn) + drift(ahead)];
  }));
  // Of the bends allowed, the one that brings the sheet's middle and sides closest.
  const girth = slices[2].radius;
  const { bend, out } = BENDS.map(tight => {
    const bend = tight * girth;
    const needs = behind.map(([side, front]) => front + bend - Math.sqrt(Math.max(0, bend ** 2 - side ** 2)));
    const out = OFF + Math.max(...needs);
    return { bend, out, gap: needs.reduce((sum, need) => sum + out - need, 0) };
  }).reduce((best, next) => (next.gap < best.gap ? next : best));
  return {
    item, width: cell.width, cell, bend, upright: true,
    x: (low.x + high.x) / 2 + out * ahead[0], y: (low.y + high.y) / 2, z: (low.z + high.z) / 2 + out * ahead[1],
    pitch: Math.PI / 2 + Math.atan(along(ahead) / cell.height), yaw: angle, roll: -Math.atan(along(aside) / cell.height),
  };
}

function around(things, pile, tree, { scale, trunkAt }, base = pile.start.y) {
  const slots = SLOTS[trunkAt(tree, base + 1).radius < SLENDER ? "slender" : "stout"];
  return things.slice(0, slots.length).map((item, i) => {
    const [turn, up] = slots[i];
    return against(tree, trunkAt, item, scale, { up: base + up }, pile.facing + turn);
  });
}

// One thing above another up the trunk; those past the height limit start again
// on its far side.
function climb(pile, tree, { scale, trunkAt }) {
  let [turn, foot] = [0, 0];
  return pile.things.map(item => {
    const hung = () => against(tree, trunkAt, item, scale, { foot: pile.start.y + foot }, pile.facing + turn);
    let pose = hung();
    if (foot && foot + pose.cell.height > TALLEST) {
      [turn, foot] = [turn + 180, 0];
      pose = hung();
    }
    foot += pose.cell.height + GAP;
    return pose;
  });
}

// Flat sheets one above another, at their full width though the trunk is
// narrower, like notices on a board nailed to the tree.
function board(pile, tree, { scale, trunkAt }) {
  const column = pile.things.map(item => ({ item, ...cellOf(item, scale) }));
  const angle = (pile.facing * Math.PI) / 180;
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
  return column.map(cell => {
    const t = (foot + cell.height / 2) / tall;
    foot += cell.height + GAP;
    return {
      item: cell.item, width: cell.width, cell, upright: true,
      x: low.x + (high.x - low.x) * t + out * Math.sin(angle),
      y: low.y + (high.y - low.y) * t,
      z: low.z + (high.z - low.z) * t + out * Math.cos(angle),
      pitch: Math.PI / 2, yaw: angle, roll: 0,
    };
  });
}

const cellOf = (item, scale) => {
  const width = widthOf(item, scale);
  return { width, height: item.kind === "paper" ? (width * item.height) / item.width : width };
};

/**
 * Poses for every pile's things. `piles` is [{ start: { x, y, z }, facing, things }]
 * with things as items, stacked up the trunk; `board: true` leaves them flat and full size, `hang: true` hangs a pile from branches, `around: true`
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
    poses.push(...(pile.around ? around(pile.things, pile, tree, { scale, trunkAt }) : (pile.board ? board : climb)(pile, tree, { scale, trunkAt })));
  }
  return poses;
}
