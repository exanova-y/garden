import { readFileSync } from "node:fs";

// Rhizomes under the reed bed, drawn from data/reeds.json so they always run
// between plants that are there. Units are vw: x across the page (0-100), y
// down from the top of the soil (0-24). Only plants have roots; the heron does not.
const reeds = JSON.parse(readFileSync(new URL("./reeds.json", import.meta.url), "utf8"));

// Three layers, drawn back to front. Each root keeps one width along its whole
// length; nearer layers are wider and lighter, so the back ones sink into the soil.
const LAYERS = [
  { name: "back", count: 12, width: 0.35, depth: [6, 22], colours: ["west-coast", "sage-green-grey"] },
  { name: "middle", count: 9, width: 0.6, depth: [3, 19], colours: ["favourite-ale", "sage-green-grey", "herbalist"] },
  { name: "front", count: 6, width: 0.9, depth: [1.5, 16], colours: ["honey-haven", "herbalist"] },
];
const SPAN = [15, 60];
// Without plants a root has no base to surface at, so its ends reach up out of
// the soil band into the fade above it (negative y), each by its own amount;
// the soil's mask (editions.css) thins them out there with the soil itself, so
// the roots dissolve into the frosted picture instead of stopping in a row of
// tips along y = 0.
const RISE = [2, 9];

// A fixed hash in place of randomness, so every build draws the same roots.
const hash = n => ((Math.sin(n * 12.9898 + 4.1414) * 43758.5453) % 1 + 1) % 1;
const between = (n, [lo, hi]) => lo + hash(n) * (hi - lo);
const round = n => Math.round(n * 100) / 100;

// Catmull-Rom through the points, written as cubic Béziers, so the root passes
// through every point with no corners.
function smooth(points) {
  const at = i => points[Math.max(0, Math.min(points.length - 1, i))];
  let d = `M${round(points[0][0])} ${round(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${round(c1[0])} ${round(c1[1])} ${round(c2[0])} ${round(c2[1])} ${round(p2[0])} ${round(p2[1])}`;
  }
  return d;
}

// A root leaves one plant's base, dives to a depth of its own within its layer,
// and runs mostly sideways, drifting a few vw up or down at each turn, as roots
// in soil do; then it either surfaces at a plant 15-60vw away or trails off in
// the soil. Its waypoints may step back a little, so roots cross and loop.
function root(xs, layer, seed, rise) {
  const from = xs[Math.floor(hash(seed) * xs.length)];
  const reach = between(seed + 1, SPAN) * (hash(seed + 2) < 0.5 ? -1 : 1);
  const far = xs.filter(x => Math.abs(x - from) >= SPAN[0] && Math.abs(x - from) <= SPAN[1] && Math.sign(x - from) === Math.sign(reach));
  const to = far.length ? far.reduce((best, x) => (Math.abs(x - from - reach) < Math.abs(best - from - reach) ? x : best)) : from + reach;
  const surfaces = far.length > 0 && hash(seed + 3) < 0.75;
  const turns = 2 + Math.floor(Math.abs(to - from) / 12);
  const [top, bottom] = layer.depth;
  let y = between(seed + 30, layer.depth);
  const surface = n => (rise ? -between(seed + n, RISE) : 0);
  const points = [[from, surface(50)]];
  // A rising end leans sideways on its way up, so it curls out of the soil
  // rather than shooting straight up from its first turn.
  const lean = (n, x, toward) => [x + Math.sign(toward - x) * between(seed + n, [2, 6]), between(seed + n + 1, [0.5, 3])];
  if (rise) points.push(lean(60, from, to));
  for (let t = 1; t <= turns; t++) {
    const x = from + ((to - from) * t) / (turns + 1) + (hash(seed + 10 + t) - 0.5) * (Math.abs(to - from) / turns) * 0.9;
    points.push([x, y]);
    y = Math.min(bottom, Math.max(top, y + (hash(seed + 40 + t) - 0.5) * 7));
  }
  if (surfaces && rise) points.push(lean(62, to, from));
  points.push(surfaces ? [to, surface(51)] : [to, y]);
  return smooth(points);
}

// An edition with a soil band but no reed bed (an empty list in reeds.json)
// still gets roots: they run between points spread evenly across the page.
const SPREAD = Array.from({ length: 13 }, (_, i) => 2 + i * 8);

function rhizomes(plants) {
  const planted = plants.filter(plant => plant.plant !== "heron").map(plant => plant.x);
  const xs = planted.length ? planted : SPREAD;
  return LAYERS.map((layer, l) => ({
    name: layer.name,
    width: layer.width,
    roots: Array.from({ length: layer.count }, (_, k) => {
      const seed = l * 1000 + k * 97;
      return { d: root(xs, layer, seed, !planted.length), colour: layer.colours[k % layer.colours.length] };
    }),
  }));
}

export default Object.fromEntries(Object.entries(reeds).map(([edition, plants]) => [edition, rhizomes(plants)]));
