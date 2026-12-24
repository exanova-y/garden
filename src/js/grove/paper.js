import { ShaderMount } from "../vendor/paper-shaders/shader-mount.js";
import { paperTextureFragmentShader } from "../vendor/paper-shaders/shaders/paper-texture.js";
import { getShaderColorFromString } from "../vendor/paper-shaders/get-shader-color-from-string.js";
import { getShaderNoiseTexture } from "../vendor/paper-shaders/get-shader-noise-texture.js";

// The desk's paper, for the sheets in the forest: the same Paper paper-texture
// shader the home page lays under its sheets (src/js/sheet-shader.js), drawn
// once to a picture that every sheet then writes on. Once, because the forest
// already has a WebGL scene to pay for: forty live shader canvases would not
// be worth their fibres. No image is fed in; the text is written on top
// afterwards, so it stays sharp and its links stay where a tap expects them.
const texture = {
  u_fit: 1, u_scale: 1, u_rotation: 0, u_offsetX: 0, u_offsetY: 0, u_originX: 0.5, u_originY: 0.5,
  u_worldWidth: 0, u_worldHeight: 0,
  u_isImage: false,
  u_colorBack: getShaderColorFromString("#e6d9b8"), // --sheet in src/css/garden.css
  u_colorPaper: getShaderColorFromString("#efe4c6"),
  // Lighter than the desk's creases: the scene's own sun and leaf shade already darken the sheet.
  u_colorShadow: getShaderColorFromString("#a8946a"),
  u_blending: 1, u_distortion: 0, u_clip: false, u_angle: 236,
  // Stronger than on the desk, where the sheet fills the window: here it is a
  // few hundred pixels across and finer grain would not survive.
  u_roughness: 0.45, u_roughnessSize: 0.45, u_roughnessRows: 0,
  u_fiber: 0.7, u_fiberSize: 0.6,
  u_folds: 0.55, u_foldSizeX: 1, u_foldSizeY: 0.8, u_foldOffsetX: 0.4, u_foldOffsetY: 0,
  u_wrinkles: 0.25, u_wrinkleSize: 0.8, u_crumples: 0, u_crumpleCount: 9, u_drops: 0,
  u_seed: 613,
};
const SIDE = 768; // pixels: a little more than a sheet's 640, so each can take its own corner of it

const frame = () => new Promise(resolve => requestAnimationFrame(resolve));

/**
 * A canvas of shaded paper, or null where it cannot be made (no WebGL2, or
 * the shader draws nothing): the sheets then keep their flat colour.
 */
export async function shadePaper() {
  const host = document.createElement("div");
  // In the window so the shader does not pause itself, but unseen and untouchable.
  host.style.cssText = `position:fixed;left:0;top:0;width:${SIDE}px;height:${SIDE}px;opacity:0;pointer-events:none;z-index:-1`;
  let mount;
  try {
    const noise = getShaderNoiseTexture();
    await noise.decode();
    document.body.append(host);
    // The drawing buffer is kept so the finished frame can be copied out of it.
    mount = new ShaderMount(host, paperTextureFragmentShader, { ...texture, u_noiseTexture: noise }, { preserveDrawingBuffer: true }, 0, 0, 1);
    const paper = document.createElement("canvas");
    paper.width = paper.height = SIDE;
    const pen = paper.getContext("2d", { willReadFrequently: true });
    // The mount sizes and draws itself over the next frames; wait until something is there.
    for (let tries = 0; tries < 30; tries++) {
      await frame();
      pen.drawImage(mount.canvasElement, 0, 0, SIDE, SIDE);
      if (pen.getImageData(SIDE / 2, SIDE / 2, 1, 1).data[3] > 200) return paper;
    }
    return null;
  } catch (error) {
    console.error("Paper shader unavailable in the grove; keeping flat sheets", error);
    return null;
  } finally {
    mount?.dispose();
    host.remove();
  }
}

/** Lays shaded paper over a sheet's canvas: each sheet takes its own corner, some mirrored. */
export function layPaper(pen, paper, seed) {
  const { width, height } = pen.canvas;
  const [x, y] = [(seed * 37) % (SIDE - width + 1), (seed * 53) % Math.max(1, SIDE - height + 1)];
  pen.save();
  if (seed % 2) pen.setTransform(-1, 0, 0, 1, width, 0);
  // A sheet taller than the picture stretches it rather than leaving a bare strip.
  pen.drawImage(paper, x, y, width, Math.min(height, SIDE - y), 0, 0, width, height);
  pen.restore();
}
