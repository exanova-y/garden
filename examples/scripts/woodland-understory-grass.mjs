// Near grass for woodland-understory.mjs. A scan's blades are millimetres wide and cut out by
// alpha, so at eye height they vanish. These are solid ribbons, which stay whole at any
// distance, wearing photographed blades (woodland-understory-blades.mjs).
/** A repeatable stream of numbers in [0, 1) (mulberry32). */
export function stream(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * A tuft as a soup with its own normals: `count` blades `wide` metres across, up to `tall`
 * metres, bent outward over `joints` pieces, each showing one of `kinds` strips. Each blade is wound both ways for a one-sided
 * material: a two-sided one turns the normal over on the back, and half the blades go black.
 */
export function tuft(seed, { count, wide, tall, spread, joints, kinds }) {
  const random = stream(seed)
  const out = { position: [], normal: [], uv: [], index: [] }
  for (let n = 0; n < count; n++) {
    const away = random() * Math.PI * 2
    const [ox, oz] = [Math.cos(away), Math.sin(away)]
    const root = spread * Math.sqrt(random())
    const length = tall * (0.45 + 0.55 * random())
    const lean = 0.25 + 0.75 * random() // how far the tip falls outward, of the length
    const twist = away + Math.PI / 2 + (random() - 0.5) * 1.6
    const [sx, sz] = [Math.cos(twist), Math.sin(twist)]
    const strip = Math.floor(random() * kinds)
    const base = out.position.length / 3
    for (let j = 0; j <= joints; j++) {
      const t = j / joints
      const [r, y] = [root + length * lean * t * t, length * t * (1 - 0.35 * lean * t)]
      const half = (wide / 2) * (1 - t ** 1.6)
      for (const side of j === joints ? [0] : [-1, 1]) {
        out.position.push(ox * r + sx * half * side, y, oz * r + sz * half * side)
        // Mostly up, so a sward takes the light the ground takes.
        const tilt = 0.45 * t + 0.15
        const size = Math.hypot(tilt, 1)
        out.normal.push((ox * tilt) / size, 1 / size, (oz * tilt) / size)
        out.uv.push((strip + 0.5 + 0.42 * side) / kinds, 1 - t)
      }
    }
    for (let j = 0; j < joints; j++) {
      const [a, b, c, d] = [0, 1, 2, 3].map((k) => base + 2 * j + k)
      const faces = j === joints - 1 ? [[a, b, c]] : [[a, b, c], [b, d, c]]
      for (const [p, q, r] of faces) out.index.push(p, q, r, p, r, q)
    }
  }
  return {
    position: Float32Array.from(out.position),
    normal: Float32Array.from(out.normal),
    uv: Float32Array.from(out.uv),
    index: Uint32Array.from(out.index),
  }
}
