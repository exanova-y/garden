// Leaf cards: flat pieces of a crown that each show a cut-out picture of leaves.
// Joining a picture to its cut-out, and thinning or thickening a crown made of them.
import sharp from 'sharp'

/**
 * A colour map and its opacity map (white where the leaf is) as one RGBA image, `edge`
 * pixels wide and `tall` high (square unless told), `{ data, info }`. Joined by hand: sharp drops a joined channel when asked, anywhere
 * in the same pipeline, to drop the colour map's own alpha.
 */
export async function cutOut(colour, opacity, edge, tall = edge) {
  const raw = (file) =>
    sharp(file).resize(edge, tall, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true })
  const [rgb, mask] = await Promise.all([raw(colour), raw(opacity)])
  const data = Buffer.alloc(edge * tall * 4)
  for (let i = 0; i < edge * tall; i++) {
    for (let k = 0; k < 3; k++) data[4 * i + k] = rgb.data[rgb.info.channels * i + k]
    data[4 * i + 3] = mask.data[mask.info.channels * i]
  }
  return { data, info: { width: edge, height: tall, channels: 4 } }
}

/**
 * A primitive's cards: its triangles' corners, grouped where triangles share a point.
 * Points count as shared within a hundred-thousandth of the primitive's size: some
 * exports write a leaf's triangles far apart, their common corners a rounding apart.
 */
export function cards(at, corners) {
  const step = Math.max(...at.getMax([]).map((v, k) => v - at.getMin([])[k])) * 1e-5
  const group = Int32Array.from(corners, (_, c) => c)
  const find = (c) => {
    while (group[c] !== c) c = group[c] = group[group[c]]
    return c
  }
  const seen = new Map()
  corners.forEach((i, c) => {
    const key = at
      .getElement(i, [])
      .map((v) => Math.round(v / step))
      .join()
    if (seen.has(key)) group[find(c)] = find(seen.get(key))
    else seen.set(key, c)
    if (c % 3) group[find(c)] = find(c - 1)
  })
  const out = new Map()
  corners.forEach((i, c) => {
    const card = find(c)
    if (!out.has(card)) out.set(card, [])
    out.get(card).push(i)
  })
  return [...out.values()]
}

/**
 * A modelled leaf as one flat card of two triangles, lying where the leaf lay and
 * showing the same patch of its map: position fitted as a plane over the leaf's UVs
 * (least squares), then read off at the corners of the UVs' box. A leaf a hand long
 * needs no more, and sixteen triangles a leaf is eight times fewer leaves.
 */
function flattened(points, coords, facing) {
  const n = points.length
  const mean = (list, k) => list.reduce((sum, p) => sum + p[k], 0) / n
  const [mu, mv] = [mean(coords, 0), mean(coords, 1)]
  const middle = [0, 1, 2].map((k) => mean(points, k))
  let [suu, suv, svv] = [0, 0, 0]
  const [su, sv] = [
    [0, 0, 0],
    [0, 0, 0],
  ]
  points.forEach((p, i) => {
    const [du, dv] = [coords[i][0] - mu, coords[i][1] - mv]
    suu += du * du
    suv += du * dv
    svv += dv * dv
    for (let k = 0; k < 3; k++) {
      su[k] += (p[k] - middle[k]) * du
      sv[k] += (p[k] - middle[k]) * dv
    }
  })
  const det = suu * svv - suv * suv || 1
  const along = [0, 1, 2].map((k) => (su[k] * svv - sv[k] * suv) / det)
  const across = [0, 1, 2].map((k) => (sv[k] * suu - su[k] * suv) / det)
  const [u0, u1] = [Math.min(...coords.map((c) => c[0])), Math.max(...coords.map((c) => c[0]))]
  const [v0, v1] = [Math.min(...coords.map((c) => c[1])), Math.max(...coords.map((c) => c[1]))]
  const corner = (u, v) => ({
    point: [0, 1, 2].map((k) => middle[k] + along[k] * (u - mu) + across[k] * (v - mv)),
    coord: [u, v],
    normal: facing,
  })
  const [a, b, c, d] = [corner(u0, v0), corner(u1, v0), corner(u1, v1), corner(u0, v1)]
  // Wound to face the way the leaf did.
  const [e, g] = [b, d].map((q) => q.point.map((v, k) => v - a.point[k]))
  const out = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]
  const front = out[0] * facing[0] + out[1] * facing[1] + out[2] * facing[2] >= 0
  return front ? [a, b, c, a, c, d] : [a, c, b, a, d, c]
}

/**
 * Thickens or thins a crown made of leaf cards. A share `keep` of the cards stay; each
 * is grown about its middle by `grow` and joined by `copies` more, tilted up to a third
 * of a turn and moved about a card's width away. A download's crown may be as thin as
 * a stylised render wants (the maple), or denser than the woodland can draw eighty
 * times (the cedar); and cards cannot be simplified, only left out. `flat` makes each
 * modelled leaf one card first.
 */
export function spray(document, primitive, { grow = 1, copies = 0, keep = 1, seed = 7, flat }) {
  const [at, normal, uv] = ['POSITION', 'NORMAL', 'TEXCOORD_0'].map((name) =>
    primitive.getAttribute(name),
  )
  const order =
    primitive.getIndices()?.getArray() ?? Array.from({ length: at.getCount() }, (_, i) => i)
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32
  const out = { POSITION: [], NORMAL: [], TEXCOORD_0: [] }
  for (const card of cards(at, Array.from(order))) {
    if (keep < 1 && random() > keep) continue
    let corners = card.map((i) => ({
      point: at.getElement(i, []),
      coord: uv.getElement(i, []),
      normal: normal.getElement(i, []),
    }))
    if (flat) {
      const facing = [0, 1, 2].map((k) => corners.reduce((sum, q) => sum + q.normal[k], 0))
      const length = Math.hypot(...facing) || 1
      corners = flattened(
        corners.map((q) => q.point),
        corners.map((q) => q.coord),
        facing.map((v) => v / length),
      )
    }
    const points = corners.map((q) => q.point)
    const middle = [0, 1, 2].map((k) => points.reduce((sum, p) => sum + p[k], 0) / points.length)
    const reach = Math.max(...points.map((p) => Math.hypot(...p.map((v, k) => v - middle[k]))))
    for (let copy = 0; copy <= copies; copy++) {
      // Rodrigues' rotation about a random axis; the card as downloaded is not turned.
      const axis = [random() - 0.5, random() - 0.5, random() - 0.5]
      const length = Math.hypot(...axis)
      const [x, y, z] = axis.map((v) => v / length)
      const angle = copy ? (random() - 0.5) * 2.1 : 0
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
      const turned = ([a, b, d]) => {
        const along = (x * a + y * b + z * d) * (1 - cos)
        return [
          a * cos + (y * d - z * b) * sin + x * along,
          b * cos + (z * a - x * d) * sin + y * along,
          d * cos + (x * b - y * a) * sin + z * along,
        ]
      }
      const shift = [0, 1, 2].map(() => (copy ? (random() * 2 - 1) * reach * 1.4 : 0))
      for (const corner of corners) {
        const arm = turned(corner.point.map((v, k) => (v - middle[k]) * grow))
        out.POSITION.push(...arm.map((v, k) => v + middle[k] + shift[k]))
        out.NORMAL.push(...turned(corner.normal))
        out.TEXCOORD_0.push(...corner.coord)
      }
    }
  }
  const buffer = document.getRoot().listBuffers()[0]
  primitive.setIndices(null)
  for (const [name, values] of Object.entries(out))
    primitive.setAttribute(
      name,
      document
        .createAccessor(name, buffer)
        .setType(name === 'TEXCOORD_0' ? 'VEC2' : 'VEC3')
        .setArray(new Float32Array(values)),
    )
}

/**
 * Gives a welded primitive without normals one per vertex: the mean of the faces that
 * meet there, each weighted by its area (the cross product's length does that).
 */
export function rounded(document, primitive) {
  const at = primitive.getAttribute('POSITION')
  const corners = primitive.getIndices().getArray()
  const sum = new Float32Array(at.getCount() * 3)
  for (let c = 0; c < corners.length; c += 3) {
    const [a, b, d] = [0, 1, 2].map((k) => at.getElement(corners[c + k], []))
    const [u, v] = [b, d].map((p) => p.map((value, k) => value - a[k]))
    const face = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) sum[3 * corners[c + k] + j] += face[j]
  }
  for (let i = 0; i < sum.length; i += 3) {
    const length = Math.hypot(sum[i], sum[i + 1], sum[i + 2]) || 1
    for (let j = 0; j < 3; j++) sum[i + j] /= length
  }
  const buffer = document.getRoot().listBuffers()[0]
  primitive.setAttribute(
    'NORMAL',
    document.createAccessor('NORMAL', buffer).setType('VEC3').setArray(sum),
  )
}

/**
 * The image with colour carried out under its cut-out edge: where nothing is drawn, the
 * blurred colour of what is near. Smaller mipmaps then fade to leaf, not to black.
 */
export async function bled(data, size, tall = size) {
  const colour = Buffer.alloc(size * tall * 3)
  const alpha = Buffer.alloc(size * tall)
  for (let i = 0; i < size * tall; i++) {
    const a = data[4 * i + 3] / 255
    for (let k = 0; k < 3; k++) colour[3 * i + k] = data[4 * i + k] * a
    alpha[i] = data[4 * i + 3]
  }
  const blur = (buffer, channels) =>
    sharp(buffer, { raw: { width: size, height: tall, channels } })
      .blur(12)
      .raw()
      .toBuffer({ resolveWithObject: true })
  // sharp hands a grey image back as three equal channels: read by its own stride.
  const [{ data: soft }, cover] = await Promise.all([blur(colour, 3), blur(alpha, 1)])
  const weight = (i) => cover.data[cover.info.channels * i]
  const total = alpha.reduce((sum, a) => sum + a, 0) || 1
  const mean = [0, 1, 2].map((k) => {
    let sum = 0
    for (let i = 0; i < size * tall; i++) sum += colour[3 * i + k]
    return (sum * 255) / total
  })
  for (let i = 0; i < size * tall; i++) {
    if (data[4 * i + 3] > 0) continue
    // Far from any leaf the blur is empty too; the leaves' mean colour stands in.
    const near = weight(i) > 2 ? [0, 1, 2].map((k) => (soft[3 * i + k] * 255) / weight(i)) : mean
    for (let k = 0; k < 3; k++) data[4 * i + k] = Math.min(255, near[k])
  }
  return data
}
