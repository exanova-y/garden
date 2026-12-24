import { ShaderMount } from "../vendor/paper-shaders/shader-mount.js";
import { getShaderNoiseTexture } from "../vendor/paper-shaders/get-shader-noise-texture.js";
import { creaseFragmentShader } from "../crease-shader.js";
import { texture } from "../sheet-shader.js";

// The desk's paper in the forest: every written sheet goes through the Paper
// paper-texture shader, as the desk's sheets do (src/js/sheet-shader.js), so
// its fibres and creases run through the writing. Each is drawn once, at load,
// by one shader canvas in turn: the forest has a WebGL scene of its own to pay
// for, and a dozen live ones beside it would not be worth their fibres.
const forest = {
  ...texture,
  u_scale: 1, u_clip: false,
  // Creases bend the writing half as much as on the desk: it is read smaller here.
  u_distortion: 0.5,
  // Below 1 the ink stays dark; the scene's sun and leaf shade wash it enough.
  u_blending: 0.45,
  // Stronger than on the desk, where a sheet fills more of the window.
  u_roughness: 0.4, u_roughnessSize: 0.4,
  u_fiber: 1, u_fiberSize: 0.7,
  u_folds: 1, u_wrinkles: 0.6, u_wrinkleSize: 0.7,
  u_colorPaper: [1, 1, 1, 1], // whiter than on the desk, so the sheet keeps its cream
};
const PLAIN = "#e6d9b8"; // --sheet in src/css/garden.css

/**
 * Resolves to `{ press(canvas, seed), blank, dispose() }`: `press` turns what is
 * drawn on a canvas into the same on shaded paper, and `blank` is an empty
 * sheet of it. Null where it cannot be made (no WebGL2): sheets stay flat.
 */
export async function shadePaper() {
  const host = document.createElement("div");
  let mount;
  try {
    const noise = getShaderNoiseTexture();
    await noise.decode();
    // The drawing buffer is kept so each finished sheet can be copied out of it.
    mount = new ShaderMount(host, creaseFragmentShader, { ...forest, u_seed: 0, u_noiseTexture: noise }, { preserveDrawingBuffer: true }, 0, 0, 1);
    const { canvasElement: plate, gl } = mount;
    // The mount looks up only what it is given at first, and there is no sheet yet.
    for (const name of ["u_image", "u_imageAspectRatio"]) mount.uniformLocations[name] = gl.getUniformLocation(mount.program, name);
    // The mount is made to follow an element's size over several frames; here
    // it is sized and drawn at once, so sheets come out finished, in order.
    const press = (canvas, seed) => {
      const { width, height } = canvas;
      Object.assign(plate, { width, height });
      gl.viewport(0, 0, width, height);
      Object.assign(mount, { renderScale: 1, resolutionChanged: true });
      mount.setTextureUniform("u_image", Object.assign(canvas, { complete: true, naturalWidth: width, naturalHeight: height }));
      mount.setUniformValues({ u_seed: 613 + (seed % 97) * 61 });
      mount.render(0);
      const pen = canvas.getContext("2d");
      pen.clearRect(0, 0, width, height);
      pen.drawImage(plate, 0, 0);
    };
    const blank = document.createElement("canvas");
    blank.width = blank.height = 768;
    const pen = blank.getContext("2d");
    pen.fillStyle = PLAIN;
    pen.fillRect(0, 0, 768, 768);
    press(blank, 0);
    if (pen.getImageData(384, 384, 1, 1).data[3] < 200) throw new Error("the shader drew nothing");
    return { press, blank, dispose: () => mount.dispose() };
  } catch (error) {
    console.error("Paper shader unavailable in the grove; keeping flat sheets", error);
    mount?.dispose();
    return null;
  }
}
