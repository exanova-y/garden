// The shaders of occlusion.js: how much of the sky each point can see, from a depth picture.

export const FULLSCREEN = `varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`

/**
 * Ground-truth ambient occlusion (Jimenez et al. 2016): along a few slices through the
 * line of sight, finds how high the surroundings rise on each side, and integrates the
 * open sky left between. Writes visibility and depth in metres.
 */
export const GATHER = `varying vec2 vUv;
  uniform sampler2D depth; uniform vec2 texel; uniform vec2 lens; uniform vec2 clip;
  uniform vec2 spread; uniform float strength; uniform vec2 fade;
  const float PI = 3.14159265;

  vec3 place(vec2 uv) {
    float z = clip.x * clip.y / (clip.y - texture2D(depth, uv).r * (clip.y - clip.x));
    return vec3((uv * 2.0 - 1.0) * lens * z, -z);
  }
  // From whichever neighbour is nearer in depth, so an edge does not bend the surface.
  vec3 along(vec3 p, vec2 step) {
    vec3 a = place(vUv + step) - p; vec3 b = p - place(vUv - step);
    return abs(a.z) < abs(b.z) ? a : b;
  }
  float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

  void main() {
    vec3 p = place(vUv);
    if (-p.z > fade.y) { gl_FragColor = vec4(1.0, -p.z, 0.0, 1.0); return; }
    vec3 normal = normalize(cross(along(p, vec2(texel.x, 0.0)), along(p, vec2(0.0, texel.y))));
    vec3 view = normalize(-p);
    float radius = spread.x - spread.y * p.z;
    // The radius on screen; capped, or things at arm's length would sample all over it.
    vec2 reach = min(radius / (2.0 * -p.z), 0.12) / lens;
    float turn = noise(gl_FragCoord.xy); float start = noise(gl_FragCoord.yx + 17.0);
    float open = 0.0;
    for (int s = 0; s < SLICES; s++) {
      float angle = (float(s) + turn) * PI / float(SLICES);
      vec3 across = vec3(cos(angle), sin(angle), 0.0);
      vec3 flat_ = across - dot(across, view) * view;
      vec3 axis = normalize(cross(flat_, view));
      vec3 lean = normal - axis * dot(normal, axis);
      float size = max(length(lean), 1e-4);
      float cosLean = clamp(dot(lean, view) / size, 0.0, 1.0);
      float n = sign(dot(flat_, lean)) * acos(cosLean);
      vec2 floor_ = vec2(cos(n + PI / 2.0), cos(n - PI / 2.0));
      vec2 rise = floor_;
      for (int i = 0; i < STEPS; i++) {
        float t = (float(i) + start) / float(STEPS);
        vec2 move = across.xy * reach * t * t + sign(across.xy) * texel;
        vec3 a = place(vUv + move) - p; vec3 b = place(vUv - move) - p;
        float da = length(a); float db = length(b);
        rise.x = max(rise.x, mix(floor_.x, dot(a / da, view), clamp(1.0 - da * da / (radius * radius), 0.0, 1.0)));
        rise.y = max(rise.y, mix(floor_.y, dot(b / db, view), clamp(1.0 - db * db / (radius * radius), 0.0, 1.0)));
      }
      float h0 = -acos(clamp(rise.y, -1.0, 1.0)); float h1 = acos(clamp(rise.x, -1.0, 1.0));
      open += size * 0.25 * (2.0 * cosLean + 2.0 * (h0 + h1) * sin(n) - cos(2.0 * h0 - n) - cos(2.0 * h1 - n));
    }
    open = pow(clamp(open / float(SLICES), 0.0, 1.0), strength);
    gl_FragColor = vec4(mix(open, 1.0, smoothstep(fade.x, fade.y, -p.z)), -p.z, 0.0, 1.0);
  }`

/** Averages out the noise of GATHER among neighbours at the same depth. */
export const SMOOTH = `varying vec2 vUv;
  uniform sampler2D rough; uniform vec2 texel;
  void main() {
    vec2 here = texture2D(rough, vUv).rg;
    vec2 sum = vec2(0.0);
    for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) {
      vec2 there = texture2D(rough, vUv + vec2(x, y) * texel).rg;
      float same = max(0.001, 1.0 - abs(there.g - here.g) / (0.05 + 0.02 * here.g));
      sum += vec2(there.r, 1.0) * same;
    }
    gl_FragColor = vec4(sum.x / sum.y, here.g, 0.0, 1.0);
  }`

export const DECLARE = `
  #ifdef STANDARD
  uniform sampler2D horizonMap; uniform float horizonOn;
  #endif`

/**
 * Darkens the fill light of a lit material, never its sunlight. Of the four texels round a
 * pixel, those at its own depth count, so a leaf does not take the shade of what is behind.
 */
export const APPLY = `
  #ifdef STANDARD
  if ( horizonOn > 0.5 ) {
    vec2 size = vec2( textureSize( horizonMap, 0 ) );
    vec2 at = gl_FragCoord.xy * 0.5 - 0.5; vec2 part = fract( at );
    float sum = 0.0; float weight = 0.0;
    for ( int i = 0; i < 4; i ++ ) {
      vec2 corner = vec2( i & 1, i >> 1 );
      vec2 there = texture2D( horizonMap, ( floor( at ) + corner + 0.5 ) / size ).rg;
      vec2 near = mix( 1.0 - part, part, corner );
      float same = near.x * near.y / ( 0.02 + abs( there.g - vViewPosition.z ) ) + 1e-5;
      sum += there.r * same; weight += same;
    }
    float open = sum / weight;
    // Light bounces within a bright crease, so pale and orange things darken less.
    vec3 albedo = diffuseColor.rgb;
    vec3 bounced = ( ( open * ( 2.0404 * albedo - 0.3324 ) + 0.6417 - 4.7951 * albedo ) * open + 2.7552 * albedo + 0.6903 ) * open;
    reflectedLight.indirectDiffuse *= max( vec3( open ), bounced );
  }
  #endif`
