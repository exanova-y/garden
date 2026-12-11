const { readFileSync } = require("node:fs");

// The edition of the desk the site shows. data/positions.json keeps every
// edition's layout by name; change this line to switch between them.
const ACTIVE_EDITION = "end-of-2026";

// An edition may set "background", a picture path from src/, to replace the
// frosted desk and the map; it is drawn through the paper shader
// (src/js/backdrop-shader.js). "backgroundTitle" names it in a plaque, placed
// as the graphic "plaque". "ground" is a picture for the foot of the page,
// below the background. "clouds": true drifts clouds over the seam (editions.css).
// Every other key in an edition is a graphic.
// Read on every build rather than required, so `pnpm start` picks up an edit
// to positions.json without a restart. A graphic the active edition leaves out
// is hidden by index.html, so deleting its entry takes it off the desk.
module.exports = function () {
  const editions = JSON.parse(readFileSync("data/positions.json", "utf8"));
  if (!editions[ACTIVE_EDITION]) throw new Error(`data/desk.js: no edition "${ACTIVE_EDITION}" in data/positions.json`);
  const graphics = ({ background, backgroundTitle, ground, clouds, ...rest }) => rest;
  const { background, backgroundTitle, ground, clouds } = editions[ACTIVE_EDITION];
  const items = graphics(editions[ACTIVE_EDITION]);
  return { edition: ACTIVE_EDITION, items, backdrop: background, backgroundTitle, ground, clouds };
};
