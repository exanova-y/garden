import { ShaderMount } from "./vendor/paper-shaders/shader-mount.js";
import { paperTextureFragmentShader } from "./vendor/paper-shaders/shaders/paper-texture.js";
import { getShaderColorFromString } from "./vendor/paper-shaders/get-shader-color-from-string.js";
import { getShaderNoiseTexture } from "./vendor/paper-shaders/get-shader-noise-texture.js";

// The same Paper paper-texture shader as the sheets, but on an edition's
// background photo, so the photo reads as a large print on paper. It has no
// folds: creases across the whole window cut through the painting.
export const texture = {
  u_fit: 2, // cover
  u_scale: 1,
  u_rotation: 0,
  u_offsetX: 0,
  u_offsetY: 0,
  u_originX: 0.5,
  u_originY: 0.5,
  u_worldWidth: 0,
  u_worldHeight: 0,
  u_isImage: true,
  u_colorBack: getShaderColorFromString("#d9c9a6"),
  u_colorPaper: getShaderColorFromString("#f4ead2a0"),
  u_colorShadow: getShaderColorFromString("#5a4a32"),
  u_blending: 1,
  u_distortion: 0.6,
  u_clip: false,
  u_angle: 236,
  u_roughness: 0.35,
  u_roughnessSize: 0.3,
  u_roughnessRows: 0,
  u_fiber: 0.6,
  u_fiberSize: 0.35,
  u_folds: 0,
  u_foldSizeX: 0.6,
  u_foldSizeY: 0.5,
  u_foldOffsetX: 0.2,
  u_foldOffsetY: 0.1,
  u_wrinkles: 0.15,
  u_wrinkleSize: 0.9,
  u_crumples: 0,
  u_crumpleCount: 9,
  u_drops: 0,
  u_seed: 1027,
};

// The backdrop names its photo in data-paper and also shows it as a plain CSS
// background, which stays if WebGL is missing, so errors are only logged.
export async function shadeBackdrop(backdrop) {
  const src = backdrop?.dataset.paper;
  if (!src) return;
  try {
    const image = new Image();
    image.src = src;
    const noise = getShaderNoiseTexture();
    await Promise.all([image.decode(), noise.decode()]);
    backdrop.style.aspectRatio = `${image.naturalWidth} / ${image.naturalHeight}`;
    const host = document.createElement("div");
    host.className = "backdrop-shader";
    backdrop.append(host);
    // A pixel ratio of 1 is plenty for a photo this size, and keeps a canvas
    // as large as the window cheap to draw.
    new ShaderMount(host, paperTextureFragmentShader, { ...texture, u_image: image, u_noiseTexture: noise }, undefined, 0, 0, 1);
  } catch (error) {
    console.error("Paper shader unavailable; keeping the flat background", error);
  }
}
