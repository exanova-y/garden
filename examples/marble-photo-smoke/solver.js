import * as shaders from "./shaders.js";

const GRID = [256, 119];
const MAP = [512, 238];
const PRESSURE_STEPS = 20;
// Each displacement map runs this long before it starts again from the photo.
const CYCLE = 24;

function program(gl, fragment) {
  const id = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, shaders.vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(id, shader);
  }
  gl.linkProgram(id);
  if (!gl.getProgramParameter(id, gl.LINK_STATUS)) {
    const logs = gl.getAttachedShaders(id).map((s) => gl.getShaderInfoLog(s));
    throw new Error([gl.getProgramInfoLog(id), ...logs].join("\n"));
  }
  return id;
}

function texture(gl, wrap, filter) {
  const id = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, id);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  return id;
}

function field(gl, size) {
  const id = texture(gl, gl.CLAMP_TO_EDGE, gl.LINEAR);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, ...size);
  const target = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, id, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    throw new Error("Cannot render to half-float textures");
  }
  gl.clear(gl.COLOR_BUFFER_BIT);
  return { id, target, size };
}

// Incompressible flow in a flat sheet, which carries the photographed smoke with it.
// The photo holds only gas. The cube, probe and lamp reflection lie over it,
// and a light map holds the shadows and the lamp's falloff.
export function createSmoke(canvas, photo, ...layers) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) throw new Error("WebGL2 is unavailable");
  if (!gl.getExtension("EXT_color_buffer_float")) gl.getExtension("EXT_color_buffer_half_float");
  gl.clearColor(0, 0, 0, 0);

  const passes = {};
  for (const name of ["stir", "divergence", "pressure", "project", "displace", "show"]) {
    const id = program(gl, shaders[name]);
    const uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); i++) {
      const { name: key, type } = gl.getActiveUniform(id, i);
      uniforms[key.slice(2)] = { at: gl.getUniformLocation(id, key), type };
    }
    passes[name] = { id, uniforms };
  }

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const [gas, objects, light] = [photo, ...layers].map((image) => {
    const id = texture(gl, gl.MIRRORED_REPEAT, gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    return { id };
  });
  // Each field is a [current, next] pair, since a pass cannot read its target.
  const pair = (size) => [field(gl, size), field(gl, size)];
  const velocity = pair(GRID), pressure = pair(GRID), displacement = pair(MAP);
  const divergence = field(gl, GRID);
  const aspect = photo.naturalWidth / photo.naturalHeight;
  const constants = { cell: GRID.map((n) => 1 / n), aspect };
  gl.bindVertexArray(gl.createVertexArray());

  function run(name, output, values) {
    const { id, uniforms } = passes[name];
    gl.useProgram(id);
    gl.bindFramebuffer(gl.FRAMEBUFFER, output?.target ?? null);
    gl.viewport(0, 0, ...(output?.size ?? [canvas.width, canvas.height]));
    let unit = 0;
    for (const [key, value] of Object.entries({ ...constants, ...values })) {
      const uniform = uniforms[key];
      if (!uniform) continue;
      if (uniform.type === gl.SAMPLER_2D) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, value.id);
        gl.uniform1i(uniform.at, unit++);
      } else gl[`uniform${value.length ?? 1}fv`](uniform.at, value.length ? value : [value]);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function update(name, fields, values) {
    run(name, fields[1], values);
    fields.reverse();
  }

  let time = 0;
  return {
    step(dt, convection, pointer) {
      const before = time / CYCLE;
      time += dt;
      const after = time / CYCLE;
      update("stir", velocity, { velocity: velocity[0], photo: gas, dt, time, convection, pointer });
      run("divergence", divergence, { velocity: velocity[0] });
      for (let i = 0; i < PRESSURE_STEPS; i++) {
        update("pressure", pressure, { pressure: pressure[0], divergence });
      }
      update("project", velocity, { velocity: velocity[0], pressure: pressure[0] });
      const keep = [0, .5].map((offset) => +(Math.floor(before + offset) === Math.floor(after + offset)));
      update("displace", displacement, { velocity: velocity[0], displacement: displacement[0], dt, keep });
    },
    show(focus) {
      const ratio = canvas.width / canvas.height / aspect;
      const span = [Math.min(1, ratio), Math.min(1, 1 / ratio)];
      const phase = (time / CYCLE) % 1;
      const blend = .5 - .5 * Math.cos(2 * Math.PI * phase);
      run("show", null, { smoke: gas, objects, light, displacement: displacement[0], span, focus, blend });
    },
  };
}
