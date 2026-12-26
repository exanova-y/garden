// The lie of the land: the forest floor rises from a basin. Heights come from a height map (originals/heightmap.png,
// encoded in heightmap.js) that repeats every SIDE pixels, so the ground has no
// edge, and everything that stands on it can ask it the same question.
import { COURSE } from "./columbia.js";
import { GREY, SIDE } from "./heightmap.js";
import { survey } from "./roads.js";

/** Metres between the ground's points where it is finest (level 0 of woodland/terrain.js). */
export const CELL = 1;
/** Height of the lake's surface, in metres. */
export const WATER = -3.65;
const BANK = 0.25; // metres a way stands above the water where it runs along the edge
const PIXEL = 3; // metres between the height map's own points
const DETAIL = 1.5; // metres from level (128) to the map's white
// Unevenness finer than the map: [metres between bumps, their height in metres]. The
// spacings divide the map's period, so it still meets itself.
const ROUGH = [[6, 0.022], [3, 0.008]];

// The front page's sheets lie on a level patch so they stay flat and readable
// (grove/piles.js); the relief fades in between these distances from its middle.
// Level reaches a cell's diagonal past the 3 m of pages, so every triangle of
// the floor that touches them is level too.
export const CLEARING = { x: 0, z: -1.5, level: 3 + CELL * Math.SQRT2, full: 40 };

/** Points on a side of the ground before it repeats. */
export const PERIOD = (SIDE * PIXEL) / CELL;

const smooth = t => t * t * (3 - 2 * t);
const wrap = (i, n) => ((i % n) + n) % n;

/** A repeatable number in [-1, 1) for a bump. */
function lot(ix, iz, salt) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(salt, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 31 - 1;
}

function bumps(x, z, apart, salt) {
  const n = (SIDE * PIXEL) / apart;
  const [ix, iz] = [Math.floor(x / apart), Math.floor(z / apart)];
  const [u, v] = [smooth(x / apart - ix), smooth(z / apart - iz)];
  const at = (i, j) => lot(wrap(ix + i, n), wrap(iz + j, n), salt);
  return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
}

/** Weights of the four pixels round a point: the smooth interpolant GPU Gems 2 (2.4.1) refines with. */
const cubic = t => [
  (-t + 2 * t * t - t * t * t) / 2,
  (2 - 5 * t * t + 3 * t * t * t) / 2,
  (t + 4 * t * t - 3 * t * t * t) / 2,
  (-t * t + t * t * t) / 2,
];

function sample(grid, side, x, z) {
  const [ix, iz] = [Math.floor(x), Math.floor(z)];
  const [across, down] = [cubic(x - ix), cubic(z - iz)];
  let h = 0;
  for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) {
    h += down[j] * across[k] * grid[wrap(iz + j - 1, side) * side + wrap(ix + k - 1, side)];
  }
  return h;
}

function triangle(corner, x, z) {
  const [ix, iz] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [x - ix, z - iz];
  if (u === 0 && v === 0) return corner(ix, iz);
  const [east, south] = [corner(ix + 1, iz), corner(ix, iz + 1)];
  if (u + v <= 1) {
    const here = corner(ix, iz);
    return here + (east - here) * u + (south - here) * v;
  }
  const far = corner(ix + 1, iz + 1);
  return far + (south - far) * (1 - u) + (east - far) * (1 - v);
}

// Bend the ridge lines before sampling (GPU Gems 3, ch. 1). The outer skirt
// returns to a common elevation so the east bank joins the western lowlands.
const SPACING = 4; // metres, aligned with the coarsest clipmap
const N = (PERIOD * CELL) / SPACING;
const hills = Float32Array.from({ length: N * N }, (_, i) => {
  const x = (wrap(i % N + N / 2, N) - N / 2) * SPACING;
  const z = (wrap(Math.floor(i / N) + N / 2, N) - N / 2) * SPACING;
  const edge = (at) => smooth(Math.min(1, (N / 2 * SPACING - Math.abs(at)) / 72));
  const u = x + 8 * bumps(x, z, 48, 11);
  const v = z + 9 * bumps(x, z, 48, 12);
  const bank = sample(COURSE, 16, 8 + u / 24, 8 + v / 24);
  // A low saddle separates the smaller pond at the far end of the lake.
  const saddle = 1.35 * Math.exp(-(((x + 44) / 23) ** 2 + ((z + 86) / 9) ** 2));
  return 3 + (bank - 3) * edge(x) * edge(z) + saddle;
});
const hill = (x, z) => hills[wrap(z, N) * N + wrap(x, N)];

/** The original small undulations also tint the distant meadow. */
export const SOIL = Float32Array.from({ length: PERIOD * PERIOD }, (_, i) => {
  const [x, z] = [(i % PERIOD) * CELL, Math.floor(i / PERIOD) * CELL];
  const h = (sample(GREY, SIDE, x / PIXEL, z / PIXEL) - 128) * DETAIL / 127;
  return ROUGH.reduce((sum, [apart, tall], n) => sum + tall * bumps(x, z, apart, n + 1), h);
});

/** Distance to the gravel ways, a byte a point (roads.js). */
export const ROAD = survey(PERIOD, CELL);

// The real ways beside the lake run on raised banks. Raised here, on the points every level of
// the drawn ground shares, or a bank would sink under the water in the distance.
hills.forEach((h, i) => {
  const point = (Math.floor(i / N) * PERIOD + (i % N)) * SPACING / CELL;
  if (ROAD[point] < 255) hills[i] = Math.max(h, WATER + BANK - SOIL[point]);
});

// Carry each coarse triangle into the finer grids so distant trees meet the same ground.
export const LAND = SOIL.map((h, i) =>
  h + triangle(hill, (i % PERIOD) * CELL / SPACING, Math.floor(i / PERIOD) * CELL / SPACING)
);
export const TALL = LAND.reduce((max, h) => Math.max(max, Math.abs(h)), 0);

/** Height at a corner of the grid, counted in cells. */
function corner(ix, iz) {
  const away = Math.hypot(ix * CELL - CLEARING.x, iz * CELL - CLEARING.z);
  if (away <= CLEARING.level) return 0;
  const fade = smooth(Math.min(1, (away - CLEARING.level) / (CLEARING.full - CLEARING.level)));
  return LAND[wrap(iz, PERIOD) * PERIOD + wrap(ix, PERIOD)] * fade;
}

/**
 * Height of the ground in metres at (x, z). Zero across the clearing. Between
 * corners it follows the same two triangles as the floor mesh (woodland/terrain.js),
 * so nothing floats above the drawn floor or sinks into it.
 */
export function heightAt(x, z) {
  return triangle(corner, x / CELL, z / CELL);
}
