// Where each thing lies: pure arithmetic, no three.js, so it runs under
// `node --test` (tests/grove.test.mjs). Units are metres, Y is up.
//
// A thing's place is { x, z, turn }: metres right of and behind (negative z)
// the centre of the clearing, and degrees turned from upright as the visitor
// first sees it. Places come from data/positions-3d.js; a thing with none
// there yet is given one by arrange() below.

import { heightAt } from "./relief.js";

// Seeded so the ground is the same on every visit, like papers left where they fell.
export function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Sheets lie this far apart where they overlap. A sheet's tilt is capped by
// its width so its raised edge stays under the next one and they never slice.
const GAP = 0.01;
const TILT = 0.03;
// Past this turn a page can no longer be read without tilting the head.
const TURN = 45;
// Desk sizes are too small on the ground for text to be read from standing
// height, and cut-outs would be lost among the leaves.
const SIZE = { paper: 1.5, print: 1, object: 1.6 };
// Pictures and cut-outs are heaped around these spots; the pages are spread
// over the middle, nearest the eye, so each can be read.
const HEAPS = { print: [[-1.25, -1.6], [1.25, -1.6]], object: [[-1.9, -0.7], [1.9, -0.7], [0, -2.3]] };
const PAGES = { halfWidth: 1.45, halfDepth: 0.95 };

export const widthOf = (item, scale) => item.width * scale * SIZE[item.kind];
// A thing covers roughly a disc of this radius around its middle.
const reach = width => width * 0.55;

// Gives a place to every item that has none.
export function arrange(items, { scale = 0.02, seed = 2026 } = {}) {
  const random = prng(seed);
  const swing = amount => (random() * 2 - 1) * amount;
  const pages = items.filter(item => item.kind === "paper" && item.at).map(item => ({ ...item.at, r: reach(widthOf(item, scale)) }));
  const counts = { print: 0, object: 0 };
  return items.map(item => {
    if (item.at) return item;
    const width = widthOf(item, scale);
    let at;
    if (item.kind === "paper") {
      // Of many random spots, take the one that hides the least of the pages already down.
      let least = Infinity;
      for (let i = 0; i < 60; i++) {
        const spot = { x: swing(PAGES.halfWidth), z: swing(PAGES.halfDepth), r: reach(width) };
        const hidden = pages.reduce((sum, p) => sum + Math.max(0, p.r + spot.r - Math.hypot(p.x - spot.x, p.z - spot.z)), 0);
        if (hidden < least) [least, at] = [hidden, spot];
      }
      pages.push(at);
    } else {
      const [x, z] = HEAPS[item.kind][counts[item.kind]++ % HEAPS[item.kind].length];
      const drift = 0.05 + random() * 0.5 * width;
      const bearing = random() * Math.PI * 2;
      at = { x: x + drift * Math.cos(bearing), z: z + drift * Math.sin(bearing) };
    }
    const round = n => Math.round(n * 100) / 100;
    return { ...item, at: { x: round(at.x), z: round(at.z), turn: Math.round(swing(TURN)) } };
  });
}

// Turns places into poses: where things overlap, the smaller lies on the larger.
export function heap(items, { centre = [0, 0], scale = 0.02, seed = 2026 } = {}) {
  const random = prng(seed + 7);
  const swing = amount => (random() * 2 - 1) * amount;
  const placed = arrange(items, { scale, seed }).sort((a, b) => widthOf(b, scale) - widthOf(a, scale));
  const poses = [];
  for (const item of placed) {
    const width = widthOf(item, scale);
    const x = centre[0] + item.at.x;
    const z = centre[1] + item.at.z;
    const under = poses.filter(p => Math.hypot(p.x - x, p.z - z) < reach(p.width) + reach(width));
    const level = 1 + Math.max(0, ...under.map(p => p.level));
    const tilt = Math.min(TILT, (GAP * 0.7) / width);
    poses.push({
      item, width, level, x, z, y: heightAt(x, z) + GAP * (level + 0.2),
      yaw: (item.at.turn * Math.PI) / 180, pitch: swing(tilt), roll: swing(tilt),
    });
  }
  return poses;
}

// The height of whatever lies at a point, for a leaf landing there; -Infinity
// over bare ground.
export function topAt(poses, x, z) {
  return Math.max(-Infinity, ...poses.filter(p => Math.hypot(p.x - x, p.z - z) < reach(p.width) * 1.25).map(p => p.y));
}
