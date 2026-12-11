import { paperTextureFragmentShader } from "./vendor/paper-shaders/shaders/paper-texture.js";

// The vendored paper texture folds a sheet both ways and lights it from one
// corner, which reads as a glow. This variant keeps only the horizontal fold
// and lights the sheet evenly. It is derived from the vendored source, not a
// copy, so an update to paper-shaders carries over; if an update moves the
// lines patched here, it fails loudly instead of quietly drawing the glow.
function patch(source, from, to) {
  if (!source.includes(from)) throw new Error(`crease-shader: vendored paper texture changed near "${from}"`);
  return source.replace(from, to);
}

const fold = "getFolds(uv, foldOffset, foldCount, foldNoise, baseFwidth, slope, dark, lift);";
// x is the fold running down the sheet: flattened, so only the crease across remains.
const horizontalOnly = `${fold}\n    slope.x = 0.; dark.x = 1.; lift.x = 0.;`;
const falloff = "float lightPower = mix(.5, 1., lightFalloff);";
const evenLight = "float lightPower = .75;";

export const creaseFragmentShader = patch(patch(paperTextureFragmentShader, fold, horizontalOnly), falloff, evenLight);
