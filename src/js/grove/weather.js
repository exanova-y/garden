import { prng } from "./heap.js";

// What a season outdoors does to a page's shape: edges worn uneven, corners
// curled off the bark. (Its fibres and creases are paper.js.) Drawn from the
// page's name, so each is worn its own way and the same way on every visit.
export const seedOf = name => [...(name || "")].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);

const BOW = 0.11; // metres a sheet falls back toward the trunk, times its half-width squared
const CURL = { lift: 0.12, reach: 0.36 }; // of the sheet's width a corner rises at most; how far in it starts

/** How far behind its middle a sheet is at `x`, from -0.5 to 0.5 across it. */
export const bow = x => -BOW * x * x;

/**
 * Takes a point of a unit sheet `width` metres wide, `x` across it and `off` metres
 * proud, round a trunk of radius `bend`: `[x, y]`, still in widths across and metres out.
 */
function wrap(x, off, width, bend) {
  const angle = (x * width) / bend;
  return [((bend + off) * Math.sin(angle)) / width, (bend + off) * Math.cos(angle) - bend];
}

/** A plain unit sheet wrapped round a trunk, for pictures. */
export function wrapped(THREE, width, bend) {
  const sheet = new THREE.PlaneGeometry(1, 1, 24, 1).rotateX(-Math.PI / 2);
  const p = sheet.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXY(i, ...wrap(p.getX(i), 0, width, bend));
  sheet.computeVertexNormals();
  return sheet;
}

/**
 * A sheet that bows round its trunk, with corners curling toward the visitor:
 * the lower ones more, as they hang free; the upper right not at all where a
 * feather lies on it. Printed coordinates are kept, so a ray through a curled
 * corner still reaches the correct word. With `bend` it is wrapped round a trunk
 * of that radius rather than bowed.
 */
export function wornSheet(THREE, { name, bookmark } = {}, width = 0.6, bend = 0) {
  const random = prng(seedOf(name));
  const between = (low, high) => low + (high - low) * random();
  const corners = [
    [1, 1, between(0.55, 1)],
    [-1, 1, between(0.4, 0.9)],
    [-1, -1, between(0.05, 0.35)],
    [1, -1, bookmark ? 0 : between(0.05, 0.35)],
  ];
  const [phase, ripple] = [random() * 6.3, between(0.002, 0.004)];
  const sheet = new THREE.PlaneGeometry(1, 1, 14, 18).rotateX(-Math.PI / 2);
  const p = sheet.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    // The free side edges buckle a little; the middle lies still.
    let [px, y, pz] = [x, (bend ? 0 : bow(x)) + ripple * Math.abs(2 * x) ** 3 * Math.sin(9 * z + phase), z];
    for (const [sx, sz, much] of corners) {
      const curl = Math.max(0, (sx * x + sz * z - (1 - CURL.reach)) / CURL.reach) ** 2 * much;
      px -= sx * 0.015 * curl;
      pz -= sz * 0.02 * curl;
      y += CURL.lift * (bend ? 0.5 : 1) * width * curl; // wrapped, a full curl would stick out past the trunk
    }
    if (bend) [px, y] = wrap(px, y, width, bend);
    p.setXYZ(i, px, y, pz);
  }
  sheet.computeVertexNormals();
  return sheet;
}

// The worn outline, clockwise from the top left: the straight edge set in by a
// slow wander and a fine tremble, with a few short tears.
function outline({ width, height }, name) {
  const random = prng(seedOf(name) + 2);
  const points = [];
  const sides = [[0, 0, 1, 0, width], [width, 0, 0, 1, height], [width, height, -1, 0, width], [0, height, 0, -1, height]];
  for (const [x0, y0, dx, dy, long] of sides) {
    const [a, b, tear] = [random() * 6.3, random() * 6.3, (0.2 + random() * 0.6) * long];
    const deep = random() < 0.4 ? 6 + random() * 10 : 0;
    for (let s = 6; s < long - 4; s += 5 + random() * 5) {
      const notch = Math.max(0, 1 - Math.abs(s - tear) / 7) * deep;
      const inset = 5 + 2.6 * Math.sin(s / 53 + a) + 1.2 * Math.sin(s / 19 + b) + random() * 1.4 + notch;
      // Inward is a quarter turn right of the way round.
      points.push([x0 + dx * s - dy * inset, y0 + dy * s + dx * inset]);
    }
  }
  return points;
}

/** Wears a sheet's edges away; call last, over the writing. */
export function wearEdges(pen, name) {
  pen.save();
  pen.beginPath();
  outline(pen.canvas, name).forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
  pen.closePath();
  pen.globalCompositeOperation = "destination-in";
  pen.fillStyle = "#000";
  pen.fill();
  pen.restore();
}

/** Leaves the back of a sheet blank, where its writing would show through mirrored. */
export function blankBack(material) {
  const shared = Object.getPrototypeOf(material).onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    shared.call(material, shader, renderer); // what every lit material reads (woodland/occlusion.js)
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      "#include <map_fragment>\n  if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.72, 0.62, 0.42);",
    );
  };
  material.customProgramCacheKey = () => "blank-back";
}
