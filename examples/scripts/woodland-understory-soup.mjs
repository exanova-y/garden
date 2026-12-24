// Geometry for woodland-understory.mjs. A "soup" is { position, uv, index }: one material's
// triangles in the scene's frame. Normals are made when a soup is written, so every step
// before that only has to move points.
import { NodeIO } from '@gltf-transform/core'
import { transformPrimitive } from '@gltf-transform/functions'
import { MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

await MeshoptSimplifier.ready

/** A model's JSON as a document with bare materials: its image paths lead nowhere. */
export function bare(json, bin) {
  for (const key of ['images', 'textures', 'samplers', 'extensionsUsed', 'extensionsRequired'])
    delete json[key]
  json.materials = json.materials.map(({ name }) => ({ name }))
  json.buffers[0].uri = 'model.bin'
  return new NodeIO().readJSON({ json, resources: { 'model.bin': bin } })
}

/** A node's primitives as soups in the scene's frame, each with its material's name. */
export function soups(node) {
  return node
    .getMesh()
    .listPrimitives()
    .map((primitive) => {
      transformPrimitive(primitive, node.getWorldMatrix())
      return {
        skin: primitive.getMaterial().getName(),
        position: Float32Array.from(primitive.getAttribute('POSITION').getArray()),
        uv: Float32Array.from(primitive.getAttribute('TEXCOORD_0').getArray()),
        index: Uint32Array.from(primitive.getIndices().getArray()),
      }
    })
}

const key = (p, i) => `${p[3 * i]},${p[3 * i + 1]},${p[3 * i + 2]}`

/** The soup with only the vertices its triangles `index` use. */
function compact({ position, uv }, index) {
  const slot = new Map()
  const out = { position: [], uv: [], index: new Uint32Array(index.length) }
  index.forEach((v, i) => {
    if (!slot.has(v)) {
      slot.set(v, slot.size)
      out.position.push(position[3 * v], position[3 * v + 1], position[3 * v + 2])
      out.uv.push(uv[2 * v], uv[2 * v + 1])
    }
    out.index[i] = slot.get(v)
  })
  return {
    ...out,
    position: Float32Array.from(out.position),
    uv: Float32Array.from(out.uv),
  }
}

/** The soup's separate pieces (a petal, a floret, a leaf), largest first. */
export function pieces(soup) {
  const { position, index } = soup
  const first = new Map()
  const parent = Array.from({ length: position.length / 3 }, (_, i) => {
    const k = key(position, i)
    if (!first.has(k)) first.set(k, i)
    return first.get(k) // corners at one place are one vertex, whatever their UVs
  })
  const find = (a) => {
    while (parent[a] !== a) a = parent[a] = parent[parent[a]]
    return a
  }
  for (let t = 0; t < index.length; t += 3) {
    parent[find(index[t + 1])] = find(index[t])
    parent[find(index[t + 2])] = find(index[t])
  }
  const groups = new Map()
  for (let t = 0; t < index.length; t += 3) {
    const group = find(index[t])
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push(index[t], index[t + 1], index[t + 2])
  }
  return [...groups.values()].sort((a, b) => b.length - a.length).map((list) => compact(soup, list))
}

/** The soup reduced toward `triangles`; meshoptimizer keeps outlines and UV seams. */
export function thinned(soup, triangles) {
  if (soup.index.length <= triangles * 3) return soup
  const [index] = MeshoptSimplifier.simplify(soup.index, soup.position, 3, triangles * 3, 1)
  return compact(soup, index)
}

/**
 * A sheet (a petal, a bract, an unrolled stem) laid again as cols × rows squares over its
 * own UVs. The flower scan is full of T-junctions, which edge collapse will not cross; its
 * UVs are sound, and the colour map's alpha still cuts the outline the squares lose.
 */
export function regrid({ position, uv, index }, cols, rows) {
  const bound = (k, pick) => uv.reduce((a, v, i) => (i % 2 === k ? pick(a, v) : a), uv[k])
  const [u0, u1, v0, v1] = [
    bound(0, Math.min),
    bound(0, Math.max),
    bound(1, Math.min),
    bound(1, Math.max),
  ]
  const out = { position: [], uv: [], index: [] }
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const [u, v] = [u0 + ((u1 - u0) * i) / cols, v0 + ((v1 - v0) * j) / rows]
      // The triangle whose UVs hold (u, v), or outside the sheet the one nearest to holding it.
      let best = { miss: Infinity }
      for (let t = 0; t < index.length && best.miss > 0; t += 3) {
        const [a, b, c] = [index[t], index[t + 1], index[t + 2]]
        const [ax, ay, bx, by, cx, cy] = [
          uv[2 * a],
          uv[2 * a + 1],
          uv[2 * b],
          uv[2 * b + 1],
          uv[2 * c],
          uv[2 * c + 1],
        ]
        const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if (Math.abs(area) < 1e-12) continue
        const wb = ((u - ax) * (cy - ay) - (cx - ax) * (v - ay)) / area
        const wc = ((bx - ax) * (v - ay) - (u - ax) * (by - ay)) / area
        const miss = Math.max(0, -wb, -wc, wb + wc - 1)
        if (miss < best.miss) best = { miss, a, b, c, wb, wc }
      }
      // Clamped into the triangle, so a corner off the sheet lands on its edge.
      const wb = Math.min(1, Math.max(0, best.wb))
      const wc = Math.min(1 - wb, Math.max(0, best.wc))
      const mix = (from, size, k) =>
        from[size * best.a + k] * (1 - wb - wc) +
        from[size * best.b + k] * wb +
        from[size * best.c + k] * wc
      out.position.push(mix(position, 3, 0), mix(position, 3, 1), mix(position, 3, 2))
      out.uv.push(mix(uv, 2, 0), mix(uv, 2, 1))
      if (i === cols || j === rows) continue
      const at = j * (cols + 1) + i
      out.index.push(at, at + 1, at + cols + 1, at + 1, at + cols + 2, at + cols + 1)
    }
  return {
    position: Float32Array.from(out.position),
    uv: Float32Array.from(out.uv),
    index: Uint32Array.from(out.index),
  }
}

export function joined(list) {
  const out = { position: [], uv: [], index: [] }
  for (const { position, uv, index } of list) {
    const base = out.position.length / 3
    for (const v of position) out.position.push(v)
    for (const v of uv) out.uv.push(v)
    for (const v of index) out.index.push(base + v)
  }
  return {
    position: Float32Array.from(out.position),
    uv: Float32Array.from(out.uv),
    index: Uint32Array.from(out.index),
  }
}

/** The soup with every vertex put through `move([x, y, z]) -> [x, y, z]`. */
export function moved(soup, move) {
  const position = new Float32Array(soup.position.length)
  for (let i = 0; i < position.length; i += 3)
    position.set(move(soup.position.subarray(i, i + 3)), i)
  return { ...soup, position }
}

/** Smooth normals, shared by corners at one place so a UV seam does not show as a crease. */
export function normals({ position, index }) {
  const sums = new Map()
  const at = (i) => position.subarray(3 * i, 3 * i + 3)
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [at(index[t]), at(index[t + 1]), at(index[t + 2])]
    const [ux, uy, uz, vx, vy, vz] = [
      b[0] - a[0],
      b[1] - a[1],
      b[2] - a[2],
      c[0] - a[0],
      c[1] - a[1],
      c[2] - a[2],
    ]
    const face = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    for (const i of [index[t], index[t + 1], index[t + 2]]) {
      const k = key(position, i)
      const sum = sums.get(k) ?? sums.set(k, [0, 0, 0]).get(k)
      face.forEach((f, axis) => (sum[axis] += f))
    }
  }
  const out = new Float32Array(position.length)
  for (let i = 0; i < position.length / 3; i++) {
    const sum = sums.get(key(position, i)) ?? [0, 1, 0]
    const length = Math.hypot(...sum) || 1
    out.set(
      sum.map((s) => s / length),
      3 * i,
    )
  }
  return out
}

/** A colour map, its alpha an opacity map (white where the plant is) if it has one: PNG bytes. */
export async function cutOut(colour, opacity, width, height) {
  const raw = (file) =>
    sharp(file).resize(width, height, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true })
  const [rgb, mask] = await Promise.all([raw(colour), opacity && raw(opacity)])
  const data = Buffer.alloc(width * height * 4)
  for (let i = 0; i < width * height; i++) {
    for (let k = 0; k < 3; k++) data[4 * i + k] = rgb.data[rgb.info.channels * i + k]
    data[4 * i + 3] = mask ? mask.data[mask.info.channels * i] : 255
  }
  return sharp(data, { raw: { width, height, channels: 4 } })
    .png()
    .toBuffer()
}
