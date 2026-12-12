const { execFileSync } = require("node:child_process");
const { existsSync, statSync } = require("node:fs");

// A positions.json entry with "image": "<file in originals/>" is a picture
// placed straight from its original. The web copy, src/assets/desk/<name>.webp,
// is made here on every build when it is missing or older than the original,
// so dropping a file into originals/ and naming it in positions.json is all
// it takes. The WebP is committed: Cloudflare's build has no ImageMagick, and
// there the committed copy is used as is.
function webCopy(name, image) {
  const original = `originals/${image}`;
  const webp = `src/assets/desk/${name}.webp`;
  if (!existsSync(original)) throw new Error(`data/positions.json: "${name}" names ${original}, which does not exist`);
  const stale = !existsSync(webp) || statSync(original).mtimeMs > statSync(webp).mtimeMs;
  if (stale) {
    try {
      // 1100px matches the widest prints already on the desk; ">" only shrinks.
      execFileSync("magick", [original, "-resize", "1100x1100>", "-quality", "82", webp]);
      console.log(`[desk] wrote ${webp} from ${original}`);
    } catch (error) {
      if (!existsSync(webp)) throw new Error(`[desk] cannot make ${webp} (is ImageMagick installed?): ${error.message}`);
    }
  }
  return `assets/desk/${name}.webp`;
}

// Fills in "src" for every entry that names an "image".
module.exports = function placeImages(items) {
  for (const [name, at] of Object.entries(items)) {
    if (at.image) at.src = webCopy(name, at.image);
  }
  return items;
};
