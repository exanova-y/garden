export const fragment = `#version 300 es
precision highp float;
uniform mediump vec2 u_resolution;
uniform float u_time;
uniform sampler2D u_field;
uniform sampler2D u_light;
uniform float u_fieldAspectRatio;
uniform float u_lightAspectRatio;
out vec4 fragColor;

vec2 cover(vec2 p, float ratio) {
  float scale = u_resolution.x / (u_resolution.y * ratio);
  return p * min(vec2(scale, 1.0 / scale), vec2(1.0));
}

float grain(vec2 pixel) {
  vec3 p = fract(pixel.xyx * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z) - 0.5;
}

// Smooth out the square footprint of the coarse mip levels.
vec3 focus(vec2 p, float blur) {
  float level = 4.6 * blur;
  vec2 r = (exp2(level) - 1.0) / vec2(textureSize(u_field, 0));
  vec2 a = r * vec2(0.92, 0.38);
  vec2 b = r * vec2(-0.38, 0.92);
  vec3 c = textureLod(u_field, p, level).rgb * 2.0;
  c += textureLod(u_field, p + a, level).rgb + textureLod(u_field, p - a, level).rgb;
  c += textureLod(u_field, p + b, level).rgb + textureLod(u_field, p - b, level).rgb;
  return c / 6.0;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution - 0.5;
  uv.y *= -1.0;
  float t = u_time * 6.2831853 / 36.0;
  float field = 0.5 - 0.5 * cos(t);

  // On a phone, frame the moon to the left of the tallest reed.
  float portrait = 1.0 - smoothstep(0.55, 1.15, u_resolution.x / u_resolution.y);
  vec2 p = 0.5 + cover(uv, u_fieldAspectRatio) * (0.926 + 0.026 * field);
  p.x += portrait * min(0.105, 0.19 * u_resolution.x / u_resolution.y);
  p += vec2(0.012 * sin(t), 0.006 * cos(2.0 * t));
  // Broad gusts pass along the seed heads. The ground and moon stay still.
  float tips = smoothstep(0.45, 0.52, p.y) * (1.0 - smoothstep(0.53, 0.86, p.y));
  float wind = sin(13.0 * p.x - 9.0 * t) + 0.38 * sin(26.0 * p.x - 16.0 * t);
  p += tips * vec2(0.005, -0.002) * wind;

  vec2 q = 0.5 + cover(uv, u_lightAspectRatio) * 0.84;
  q.x += 0.055 * portrait;
  q += vec2(0.056 * sin(t + uv.y), 0.038 * cos(2.0 * t + uv.x));
  vec3 light = texture(u_light, q).rgb;
  float glow = dot(light, vec3(0.30, 0.59, 0.11));

  // Let the moon appear through the darker parts of the light first.
  float veil = smoothstep(0.0, 1.0, field - (glow - 0.5) * field * (1.0 - field) * 1.8);
  float blur = 1.0 - smoothstep(0.04, 0.61, veil + 0.14 * tips);
  vec3 sky = focus(p, blur);
  float silhouettes = (1.0 - smoothstep(0.08, 0.46, sky.g)) * smoothstep(0.44, 0.51, p.y);
  float reveal = mix(veil, smoothstep(0.06, 0.57, field), silhouettes);

  // Mix exposures in approximate linear light, with a warm flare in the overlap.
  vec3 color = sqrt(mix(light * light, sky * sky, reveal));
  color += light * light * vec3(0.38, 0.24, 0.14) * reveal * (1.0 - reveal);
  color *= 1.0 - 0.22 * dot(uv, uv);
  float noise = grain(gl_FragCoord.xy + mod(floor(u_time * 12.0), 432.0));
  fragColor = vec4(color + 0.036 * noise, 1.0);
}`;
