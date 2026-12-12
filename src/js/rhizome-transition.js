import { ShaderMount } from "./vendor/paper-shaders/shader-mount.js";

const fragmentShader = `#version 300 es
precision highp float;

uniform float u_time;
uniform mediump vec2 u_resolution;
out vec4 fragColor;

float grain(vec2 pixel) {
  vec3 p = fract(vec3(pixel.xyx) * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z) - 0.5;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float t = u_time;
  float fleck = grain(floor(gl_FragCoord.xy * 0.85));

  // The two soft ellipses overlap so their contours flow as one blob.
  vec2 left = (uv - vec2(0.28 + 0.07 * sin(t), 0.64)) / vec2(0.44, 0.39);
  vec2 right = (uv - vec2(0.73 + 0.06 * cos(t), 0.53)) / vec2(0.47, 0.41);
  float blob = exp(-dot(left, left)) + exp(-dot(right, right));
  float flow = sin(uv.x * 12.0 + uv.y * 4.0 - t) * 0.10;
  float density = blob + flow + fleck * 0.22;
  float alpha = smoothstep(0.28, 0.88, density);
  alpha *= 1.0 - smoothstep(0.75, 1.0, uv.y);

  vec3 clay = vec3(0.72, 0.48, 0.28);
  vec3 umber = vec3(0.42, 0.30, 0.19);
  vec3 soil = mix(umber, clay, smoothstep(0.35, 1.35, density));
  soil += fleck * 0.19;
  fragColor = vec4(soil * alpha, alpha);
}`;

export function shadeRhizomeTransition(host) {
  if (!host) return;

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    try {
      const speed = () => reducedMotion.matches ? 0 : 0.38;
      const shader = new ShaderMount(host, fragmentShader, {}, undefined, speed(), 0, 1, 450_000);
      reducedMotion.addEventListener("change", () => shader.setSpeed(speed()));
    } catch {
      host.replaceChildren();
    }
  });
  observer.observe(host);
}
