// Cranes, and now and then a pair of herons, cross the desk in flocks, in place of the drifting leaves. Each
// flies from one side to the other, from any height on the page to any other,
// climbing or sinking along a sine wave, and is
// mirrored where needed so it faces the way it flies.
// `faces` is the way the bird looks in its picture; `width` is a range in em.
const CRANES = [
  { name: "crane", faces: "left", width: [13, 18] },
  { name: "crane-sandhill-1", faces: "right", width: [7, 10] },
  { name: "crane-sandhill-2", faces: "right", width: [7, 10] },
  // Two herons painted as one overlapping pair, so they fly as one.
  { name: "herons-flying", faces: "left", width: [13, 17] },
];
const MEAN_GAP = 14; // seconds between flocks
const GAP_SPREAD = 2; // standard deviation of that gap, in seconds
const LEAST_PER_FLOCK = 5;
const MOST_PER_FLOCK = 9;
const STAGGER = 6; // seconds over which a flock sets off, so it trails out
const SCATTER = 14; // percent of window height a flock spreads over at the start
const SPEED = [7, 11]; // percent of desk width per second
const SWELL = [4, 9]; // amplitude of the wave, percent of window height
const WAVES = [1.5, 3]; // full waves in one crossing
const BANK = 0.6; // how much of the path's slope the bird tilts by
const STEPS = 48; // keyframes per crossing; enough for the wave to look smooth

const between = (low, high) => low + Math.random() * (high - low);

// Box–Muller transform: two uniform samples make one normal sample.
function gaussian(mean, deviation) {
  const radius = Math.sqrt(-2 * Math.log(1 - Math.random()));
  return mean + deviation * radius * Math.cos(2 * Math.PI * Math.random());
}

// Like a drifting leaf, a crane's shadow is a blackened copy of its picture
// at a fixed offset to the lower left (`.drifter .shade` in garden.css), so it
// stays put while the bird banks.
function craneImages(crane, heading) {
  return ["shade", "leaf"].map(name => {
    const image = new Image();
    image.src = `assets/desk/${crane.name}.webp`;
    image.alt = "";
    image.className = name;
    if (crane.faces !== heading) image.style.scale = "-1 1";
    return image;
  });
}

// `drop` is the height lost over the crossing, in pixels; negative climbs.
// The path is x across at a steady pace and y = drop + swell·sin, sampled into
// keyframes; the tilt at each one follows the slope of the path there.
function flightPath(width, height, heading, drop) {
  const sign = heading === "right" ? 1 : -1;
  const across = sign * 1.4 * width; // from 20% off one side to 20% off the other
  const swell = (between(...SWELL) / 100) * height;
  const waves = between(...WAVES);
  const start = between(0, 2 * Math.PI);
  const y = t => drop * t + swell * (Math.sin(start + 2 * Math.PI * waves * t) - Math.sin(start));
  const translate = [];
  const rotate = [];
  for (let step = 0; step <= STEPS; step++) {
    const t = step / STEPS;
    const slope = Math.atan2((y(t + 0.001) - y(t)) / 0.001, Math.abs(across));
    translate.push(`${across * t}px ${y(t)}px`);
    rotate.push(`${sign * BANK * slope}rad`);
  }
  return { translate, rotate };
}

function releaseCrane(table, heading, from, to) {
  const crane = CRANES[Math.floor(Math.random() * CRANES.length)];
  const drifter = document.createElement("div");
  drifter.className = "drifter crane-flight";
  drifter.style.left = heading === "right" ? "-20%" : "100%";
  const top = from + between(-SCATTER, SCATTER);
  const end = to + between(-SCATTER, SCATTER);
  drifter.style.top = `${top}%`;
  drifter.style.width = `${between(...crane.width)}em`;
  const images = craneImages(crane, heading);
  drifter.append(...images);
  table.append(drifter);

  const path = flightPath(table.clientWidth, table.clientHeight, heading, ((end - top) / 100) * table.clientHeight);
  const timing = { duration: (140 / between(...SPEED)) * 1000, delay: between(0, STAGGER * 1000) };
  const flight = drifter.animate({ translate: path.translate }, timing);
  for (const image of images) image.animate({ rotate: path.rotate }, timing);
  flight.finished.then(() => drifter.remove());
}

export function flyCranes(table) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const flock = () => {
    // A hidden tab pauses nothing by itself, so cranes would pile up unseen.
    const spread = MOST_PER_FLOCK - LEAST_PER_FLOCK + 1;
    const count = document.hidden ? 0 : LEAST_PER_FLOCK + Math.floor(Math.random() * spread);
    // A flock shares a heading, and the heights it enters and leaves at, each
    // anywhere down the page (in percent of window height).
    const heading = Math.random() < 0.5 ? "right" : "left";
    const pageHeights = document.documentElement.scrollHeight / table.clientHeight;
    const anyHeight = () => between(-5, Math.max(20, pageHeights * 100 - 25));
    const [from, to] = [anyHeight(), anyHeight()];
    for (let released = 0; released < count; released++) releaseCrane(table, heading, from, to);
    setTimeout(flock, Math.max(2, gaussian(MEAN_GAP, GAP_SPREAD)) * 1000);
  };
  setTimeout(flock, 3000);
}
