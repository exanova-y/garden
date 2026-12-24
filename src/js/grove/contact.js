// Contact shadows of the sheets on the bark behind them. A shade painted on a
// flat card would hang in the air where a slender trunk curves away, so this
// one is cast: for each pixel round a sheet, the depth picture the scene takes
// first (woodland/occlusion.js) says what surface is there, and it darkens by
// how close behind the sheet that surface is. Where there is no bark, nothing.
const DEPTH = 0.72; // darkening right behind the paper's edge, 0 to 1
const SPREAD = 0.05; // metres it shows past the edge where the bark touches the sheet
const REACH = 0.3; // metres behind the sheet at which the shade is gone
const DROP = 0.012; // metres it falls below the sheet, since most light comes from above
const AROUND = SPREAD + 0.09; // metres of card round the sheet for the shade to be drawn on

const VERTEX = `uniform vec2 halves; uniform float bowed;
  varying mat4 vInside; varying vec4 vClip;
  void main() {
    vec3 at = vec3(position.x * 2.0 * (halves.x + ${AROUND}), 0.0, position.z * 2.0 * (halves.y + ${AROUND}));
    // Just behind the sheet, following its bow, so the sheet itself always covers it.
    float across = at.x / (2.0 * halves.x);
    at.y = -bowed * across * across - 0.004;
    vInside = inverse(modelViewMatrix);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
    vClip = gl_Position;
  }`;
const FRAGMENT = `uniform sampler2D depth; uniform vec2 halves; uniform float bowed; uniform mat4 projectionMatrix;
  varying mat4 vInside; varying vec4 vClip;
  void main() {
    vec2 ndc = vClip.xy / vClip.w;
    float seen = texture2D(depth, ndc * 0.5 + 0.5).r;
    if (seen >= 1.0) discard;
    // Back from the depth picture to metres before the eye, then to the sheet's own frame.
    float away = projectionMatrix[3][2] / (seen * 2.0 - 1.0 + projectionMatrix[2][2]);
    vec3 view = vec3(ndc * away / vec2(projectionMatrix[0][0], projectionMatrix[1][1]), -away);
    vec3 at = (vInside * vec4(view, 1.0)).xyz;
    float across = clamp(at.x / (2.0 * halves.x), -0.5, 0.5);
    float behind = -bowed * across * across - at.y;
    vec2 past = max(abs(at.xz - vec2(0.0, ${DROP})) - halves, 0.0);
    // Sharp where the paper touches, softer the further the bark falls away.
    float soft = ${SPREAD} + 0.3 * max(behind, 0.0);
    float shade = pow(1.0 - smoothstep(0.0, soft, length(past)), 1.5);
    shade *= smoothstep(0.004, 0.014, behind) * (1.0 - smoothstep(0.0, ${REACH}, behind));
    gl_FragColor = vec4(0.0, 0.0, 0.0, shade * ${DEPTH});
  }`;

/**
 * Makes `shade(thing, width, height, bow)`, which gives a sheet its shadow and
 * returns it; `depth` is the scene's depth picture. Without one, no shadows.
 */
export function contact(THREE, depth) {
  if (!depth) return () => null;
  const card = new THREE.PlaneGeometry(1, 1, 8, 1).rotateX(-Math.PI / 2);
  return (thing, width, height, bow = 0) => {
    const uniforms = { depth: { value: depth }, halves: { value: new THREE.Vector2(width / 2, height / 2) }, bowed: { value: bow } };
    const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false });
    const shade = new THREE.Mesh(card, material);
    shade.name = "shade";
    // Its corners are placed in the shader, so its own box would cull it too soon.
    shade.frustumCulled = false;
    thing.add(shade);
    return shade;
  };
}
