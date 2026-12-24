// A pile hung from a tree's branches: each thing on a thread of its own, at
// staggered heights around the eye, swaying a little. Pure arithmetic; the
// branches are asked of the forest.
import { heightAt } from "./relief.js";
import { widthOf } from "./heap.js";

// Metres above the pile's start height, in turn, so neighbours do not line up.
const STAGGER = [0, 0.5, 0.2, 0.75, 0.35, 0.9, 0.1, 0.6, 0.25, 0.8];
const APART = 0.5; // metres between threads, seen from above
const CLEAR = 0.4; // metres of thread at the least, so a thing hangs below its branch

// Without the loaded models (tests under Node) the branches are a ring of
// points round the tree, climbing as they go.
const ring = tree => Array.from({ length: 14 }, (_, i) => {
  const angle = i * 2.4;
  const out = 1.2 + (i % 3) * 0.5;
  const [x, z] = [tree.x + out * Math.sin(angle), tree.z + out * Math.cos(angle)];
  return { x, z, y: heightAt(x, z) + 3.6 + i * 0.25 };
});

// Hung things are seen from further off than pinned ones, and against leaves.
const LARGER = 1.5;
const FRONT = 0.75; // metres either side of the trunk's middle kept clear in front: half a page, half a thing, and its sway

// The branch points nearest the trunk that are far enough apart and high
// enough for the thing that will hang there, so the pile stays gathered round
// its tree; if the tree has too few, the spacing is halved.
function choose(boughs, tree, tops, apart) {
  const taken = [];
  const free = [...boughs].sort((a, b) => Math.hypot(a.x - tree.x, a.z - tree.z) - Math.hypot(b.x - tree.x, b.z - tree.z));
  for (const top of tops) {
    const at = free.findIndex(b => b.y - heightAt(b.x, b.z) >= top + CLEAR && taken.every(t => Math.hypot(t.x - b.x, t.z - b.z) >= apart));
    if (at < 0) return apart > 0.1 ? choose(boughs, tree, tops, apart / 2) : taken;
    taken.push(free.splice(at, 1)[0]);
  }
  return taken;
}

/** Poses for a hanging pile's things; those the tree has no branch for are left out. */
export function hang(pile, tree, { scale = 0.02, boughsOf, trunk = { x: tree.x, z: tree.z, radius: 0 } } = {}) {
  const found = boughsOf && !tree.missing ? boughsOf(tree) : [];
  const widths = pile.things.map(item => widthOf(item, scale) * LARGER);
  const heights = widths.map((width, i) => pile.start.y + STAGGER[i % STAGGER.length] + width / 2);
  // Nothing hangs in front of the trunk on the side the pile faces, where a
  // page may be pinned and the visitor stands to read it, nor against the bark.
  // Measured from the trunk at the page's height, since a tree may lean.
  const facing = (pile.facing * Math.PI) / 180;
  const beside = (found.length ? found : ring(tree)).filter(b => {
    const [dx, dz] = [b.x - trunk.x, b.z - trunk.z];
    const ahead = dx * Math.sin(facing) + dz * Math.cos(facing);
    const aside = Math.abs(dx * Math.cos(facing) - dz * Math.sin(facing));
    return Math.hypot(dx, dz) > trunk.radius + 0.2 && (ahead < 0 || aside > FRONT);
  });
  const boughs = choose(beside, tree, heights.map((height, i) => height + widths[i] / 2), APART);
  return boughs.map((bough, i) => ({
    item: pile.things[i], width: widths[i], cell: { width: widths[i], height: widths[i] },
    upright: true, hanging: true, bough, phase: i * 2.4,
    x: bough.x, y: heightAt(bough.x, bough.z) + heights[i], z: bough.z,
    pitch: Math.PI / 2, yaw: (pile.facing * Math.PI) / 180, roll: 0,
  }));
}

/** Where a hanging thing is at a moment: it swings a few degrees on its thread and turns slowly. */
export function sway(pose, seconds) {
  const thread = pose.bough.y - pose.y;
  const [east, south] = [0.035 * Math.sin(seconds * 0.9 + pose.phase), 0.025 * Math.sin(seconds * 0.63 + pose.phase * 1.7)];
  return {
    x: pose.bough.x + thread * east,
    y: pose.bough.y - thread * (1 - (east * east + south * south) / 2),
    z: pose.bough.z + thread * south,
    yaw: pose.yaw + 0.3 * Math.sin(seconds * 0.4 + pose.phase),
  };
}
