// One atlas for the bristles, stalk and folded leaves, so a clump takes one draw.
import sharp from 'sharp'
import { stream } from './woodland-understory-grass.mjs'

export function foxtailMap() {
  const random = stream(224)
  const marks = []
  const line = (x, y, dx, dy, width, colour) =>
    marks.push(`<path d="M${x} ${y}l${dx} ${dy}" stroke="${colour}" stroke-width="${width}"/>`)
  line(80, 512, 0, -461, 7, '#ba9149')
  for (let i = 0; i < 1350; i++) {
    const t = random()
    const y = 54 + 430 * t
    const side = random() < 0.5 ? -1 : 1
    const radius = Math.sin(Math.PI * t) ** 0.34 * (0.64 + 0.43 * t)
    const x = side * radius * (3 + 32 * random())
    const straw = ['#99551f', '#ebb44a', '#fbd68a', '#bf8031'][i % 4]
    line(80, y, x, -6 - 14 * random(), 4, straw)
    const hair = side * radius * (8 + 36 * random())
    line(80 + x * 0.8, y - 8, hair, -10 - 40 * random(), 0.5 + random(), i % 2 ? '#ffedbf' : '#ffdc8e')
  }
  return sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="512">
    <defs>
      <linearGradient id="stalk" x2="0" y2="1">
        <stop stop-color="#d8b45c"/><stop offset="1" stop-color="#585121"/>
      </linearGradient>
      <linearGradient id="leaf">
        <stop stop-color="#556023"/><stop offset=".48" stop-color="#828332"/>
        <stop offset=".51" stop-color="#b3a84e"/><stop offset="1" stop-color="#686523"/>
      </linearGradient>
    </defs>
    ${marks.join('')}
    <path fill="url(#stalk)" d="M160 0h40v512h-40z"/>
    <path fill="url(#leaf)" d="M200 0h56v512h-56z"/>
  </svg>`)).png().toBuffer()
}

export function foxtail(seed) {
  const random = stream(seed)
  const position = [], normal = [], uv = [], index = []

  function strip(rows, turn, u, width, path) {
    const [dx, dz] = [Math.cos(turn), Math.sin(turn)]
    for (let i = 0; i <= rows; i++) {
      const t = i / rows
      const [x, y, z] = path(t)
      const a = position.length / 3
      for (const side of [-1, 1]) {
        const offset = side * width(t) / 2
        position.push(x + dx * offset, y, z + dz * offset)
        normal.push(0.28 * side * dx, 0.96, 0.28 * side * dz)
        uv.push(u[side < 0 ? 0 : 1] / 256, 1 - t)
      }
      if (i) index.push(a - 2, a - 1, a, a, a - 1, a + 1)
    }
  }

  const start = random() * Math.PI
  for (let n = 0; n < 5; n++) {
    const turn = start + n * 2.4
    const dx = Math.cos(turn), dz = Math.sin(turn)
    const height = 0.52 + 0.37 * random()
    const lean = 0.04 + 0.17 * random()
    const head = 0.13 + 0.08 * random()
    const stem = (t) => {
      const r = 0.05 + lean * t * t + 0.45 * Math.max(0, t - 1) ** 2
      return [dx * r, height * t, dz * r]
    }
    // Continue the same curve through the brush, even in a gust.
    for (const angle of [turn, turn + Math.PI / 2]) {
      strip(5, angle, [174, 186], (t) => 0.006 - 0.002 * t, stem)
      strip(4, angle, [1, 159], () => head * 0.36, (t) => stem(1 + (t - 0.02) * head / height))
    }
    for (let j = 0; j < 4; j++) {
      const [x, y, z] = stem((j + random()) * 0.15)
      const angle = turn + j * 2.4
      const reach = 0.1 + 0.15 * random()
      const arch = 0.22 + 0.23 * random()
      strip(4, angle + Math.PI / 2, [205, 251], (t) => 0.016 * (1 - 0.98 * t ** 1.6), (t) => [
        x + Math.cos(angle) * reach * t ** 2,
        y + t * (0.36 - arch * t),
        z + Math.sin(angle) * reach * t ** 2,
      ])
    }
  }
  return {
    position: Float32Array.from(position),
    normal: Float32Array.from(normal),
    uv: Float32Array.from(uv),
    index: Uint32Array.from(index),
  }
}
