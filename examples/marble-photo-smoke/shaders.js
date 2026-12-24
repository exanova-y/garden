// Texture coordinates follow the photograph: (0, 0) is its top left corner.
// Velocities and displacements are measured in photograph heights.
const head = `#version 300 es
precision highp float;
uniform vec2 u_cell;
uniform float u_aspect;
uniform float u_dt;
in vec2 uv;
`;

export const vertex = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0;
  gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0);
}`;

// Carry the velocity along itself, then stir it.
export const stir = `${head}
uniform sampler2D u_velocity;
uniform sampler2D u_photo;
uniform float u_time;
uniform float u_convection;
uniform vec4 u_pointer;
out vec4 result;

float smoke(vec2 p) {
  return min(0.75, dot(textureLod(u_photo, p, 6.0).rgb, vec3(0.3, 0.5, 0.2)));
}

vec2 eddy(vec2 p, vec2 centre, float radius) {
  vec2 d = (p - centre) / radius;
  return vec2(-d.y, d.x) * exp(-dot(d, d));
}

void main() {
  vec2 scale = vec2(u_aspect, 1.0);
  vec2 p = uv * scale;
  vec2 v = texture(u_velocity, uv - u_dt * texture(u_velocity, uv).xy / scale).xy;

  // Viscosity spreads momentum into the neighbouring gas: small curls fade in
  // under a second and room-sized ones coast. Stable below 5e-4 on this grid.
  vec2 x = vec2(u_cell.x, 0.0), y = vec2(0.0, u_cell.y);
  vec2 around = texture(u_velocity, uv + x).xy + texture(u_velocity, uv - x).xy
    + texture(u_velocity, uv + y).xy + texture(u_velocity, uv - y).xy;
  v += u_dt * 4e-4 / (u_cell.y * u_cell.y) * (around - 4.0 * texture(u_velocity, uv).xy);

  // Smoke in a flat sheet lies along its streamlines, so the photographed
  // filaments suggest their own current: brightness acts as a stream function.
  vec2 r = 1.0 / vec2(textureSize(u_photo, 6));
  vec2 g = vec2(smoke(uv + vec2(r.x, 0)) - smoke(uv - vec2(r.x, 0)),
    smoke(uv + vec2(0, r.y)) - smoke(uv - vec2(0, r.y)));
  vec2 current = 0.18 * vec2(-g.y, g.x);
  float t = u_time * 0.04;
  current += 0.096 * u_convection * eddy(p, vec2(1.45 + 0.12 * sin(t), 0.4), 0.42);
  current -= 0.072 * u_convection * eddy(p, vec2(0.75, 0.75 + 0.08 * cos(t)), 0.34);
  current += 0.060 * eddy(p, vec2(0.45 + 0.1 * cos(1.3 * t), 0.45), 0.3);
  v += (1.0 - exp(-0.25 * u_dt)) * (current - v);

  vec2 d = (p - u_pointer.xy * scale) / 0.16;
  v += u_pointer.zw * exp(-dot(d, d));
  // Gas slides along the walls, and slows behind the glare of the lamp.
  vec2 edge = smoothstep(vec2(0.0), vec2(0.04), min(uv, 1.0 - uv) * scale);
  float lamp = length((uv * vec2(1280, 595) - vec2(482, 135)) / vec2(100, 100));
  edge *= smoothstep(0.5, 1.3, lamp);
  result = vec4(v * edge, 0.0, 1.0);
}`;

export const divergence = `${head}
uniform sampler2D u_velocity;
out vec4 result;
void main() {
  vec2 x = vec2(u_cell.x, 0.0), y = vec2(0.0, u_cell.y);
  result = vec4(0.5 * (texture(u_velocity, uv + x).x - texture(u_velocity, uv - x).x
    + texture(u_velocity, uv + y).y - texture(u_velocity, uv - y).y));
}`;

export const pressure = `${head}
uniform sampler2D u_pressure;
uniform sampler2D u_divergence;
out vec4 result;
void main() {
  vec2 x = vec2(u_cell.x, 0.0), y = vec2(0.0, u_cell.y);
  result = vec4(0.25 * (texture(u_pressure, uv + x).x + texture(u_pressure, uv - x).x
    + texture(u_pressure, uv + y).x + texture(u_pressure, uv - y).x
    - texture(u_divergence, uv).x));
}`;

export const project = `${head}
uniform sampler2D u_velocity;
uniform sampler2D u_pressure;
out vec4 result;
void main() {
  vec2 x = vec2(u_cell.x, 0.0), y = vec2(0.0, u_cell.y);
  vec2 slope = vec2(texture(u_pressure, uv + x).x - texture(u_pressure, uv - x).x,
    texture(u_pressure, uv + y).x - texture(u_pressure, uv - y).x);
  result = vec4(texture(u_velocity, uv).xy - 0.5 * slope, 0.0, 1.0);
}`;

// Two displacement maps, in xy and zw. u_keep clears one while it is unseen.
export const displace = `${head}
uniform sampler2D u_velocity;
uniform sampler2D u_displacement;
uniform vec2 u_keep;
out vec4 result;
void main() {
  vec2 move = u_dt * texture(u_velocity, uv).xy;
  vec4 carried = texture(u_displacement, uv - move / vec2(u_aspect, 1.0));
  result = (carried + move.xyxy) * u_keep.xxyy;
}`;

export const show = `${head}
uniform sampler2D u_objects;
uniform sampler2D u_light;
uniform sampler2D u_smoke;
uniform sampler2D u_displacement;
uniform vec2 u_span;
uniform vec2 u_focus;
uniform float u_blend;
out vec4 result;

float segment(vec2 p, vec2 a, vec2 b) {
  vec2 d = b - a;
  return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0));
}

// The cube's beam runs to the lamp, in pixels of the 1280 x 595 photograph.
// Only smoke makes it visible, so it brightens where the gas is dense.
float beam(vec2 q, vec3 gas) {
  vec2 p = q * vec2(1280.0, 595.0);
  float d = segment(p, vec2(220, 155.5), vec2(440, 119.5));
  float density = smoothstep(0.15, 0.75, dot(gas, vec3(0.3, 0.5, 0.2)));
  float core = 1.0 - smoothstep(2.2, 5.0, d);
  return core * (0.72 + 0.28 * density) + 0.3 * density * exp(-d * d / 160.0);
}

vec3 carried(vec2 q, vec2 d) {
  return texture(u_smoke, q - d / vec2(u_aspect, 1.0)).rgb;
}

void main() {
  vec2 q = u_focus * (1.0 - u_span) + u_span * vec2(uv.x, 1.0 - uv.y);
  vec4 d = texture(u_displacement, q);
  vec3 gas = mix(carried(q, d.zw), carried(q, d.xy), u_blend);
  // Shadows and lamplight stay in the room while the gas drifts through them.
  gas *= texture(u_light, q).rgb;
  gas = 1.0 - (1.0 - gas) * (1.0 - min(1.0, beam(q, gas)) * vec3(1.0, 0.97, 1.0));
  vec4 object = texture(u_objects, q);
  // A little noise keeps the gradient from showing bands.
  float grain = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) - 0.5;
  result = vec4(gas * (1.0 - object.a) + object.rgb + grain / 255.0, 1.0);
}`;
