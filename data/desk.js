const { readFileSync } = require("node:fs");
const placeImages = require("../lib/desk-images");
const waveOf = require("../lib/desk-wave");

// The edition of the desk the site shows. data/positions.json keeps every
// edition's layout by name; change this line to switch between them.
const ACTIVE_EDITION = "end-of-2026";

// An edition may set "background", a picture path from src/, to replace the
// frosted desk and the map; it is drawn through the paper shader
// (src/js/backdrop-shader.js). "backgroundTitle" names it in a plaque, placed
// as the graphic "plaque". "ground" is a picture for the foot of the page,
// below the background. "clouds": true drifts clouds over the seam (editions.css).
// Every other key in an edition is a graphic.
// A graphic's "z" sets its layer (z-index), overriding garden.css; higher is in
// front. The ladder it slots into: objects without z 0 (back), prints 1,
// clouds 2, sheets 2–5, instruments and feathers 6–8, kites 10, friends 11.
// Read on every build rather than required, so `pnpm start` picks up an edit
// to positions.json without a restart. A graphic the active edition leaves out
// is hidden by index.html, so deleting its entry takes it off the desk.
module.exports = function () {
  const editions = JSON.parse(readFileSync("data/positions.json", "utf8"));
  if (!editions[ACTIVE_EDITION]) throw new Error(`data/desk.js: no edition "${ACTIVE_EDITION}" in data/positions.json`);
  const graphics = ({ background, backgroundTitle, ground, clouds, wave, ...rest }) => rest;
  const { background, backgroundTitle, ground, clouds } = editions[ACTIVE_EDITION];
  const items = placeImages(graphics(editions[ACTIVE_EDITION]));
  const wave = waveOf(editions[ACTIVE_EDITION].wave, items);
  return { edition: ACTIVE_EDITION, items, wave, backdrop: background, backgroundTitle, ground, clouds };
};
