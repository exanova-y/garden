// CPU projection for browsers without accelerated WebGL. Store reciprocal depth
// so the same interpolation handles occlusion and perspective-correct textures.
const near = 0.08
export function texture(image, width = image.width, height = image.height, sx = 0, sy = 0, span = image.width) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d')
  pen.drawImage(image, sx, sy, span, span * image.height / image.width, 0, 0, width, height)
  const rgba = pen.getImageData(0, 0, width, height).data
  return { width, height, pixels: new Uint32Array(rgba.buffer) }
}

function cut(a, b) {
  const t = (near - a.z) / (b.z - a.z)
  return {
    x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), z: near,
    u: a.u + t * (b.u - a.u), v: a.v + t * (b.v - a.v),
  }
}

export function raster(canvas) {
  const pen = canvas.getContext('2d', { alpha: false })
  let width, height, frame, pixels, depth, f, m
  function begin(camera) {
    if (width !== canvas.width || height !== canvas.height) {
      width = canvas.width
      height = canvas.height
      frame = pen.createImageData(width, height)
      pixels = new Uint32Array(frame.data.buffer)
      depth = new Float32Array(pixels.length)
      f = height * Math.sqrt(3) / 2
    }
    depth.fill(0)
    camera.updateMatrixWorld()
    m = camera.matrixWorldInverse.elements
    const horizon = height / 2 + f * Math.tan(camera.rotation.x)
    for (let y = 0; y < height; y++) {
      const t = Math.min(1, Math.max(0, (horizon - y) / f * 1.4))
      const sky = 0xff000000 | ((196 + 43 * t) << 16) | ((221 - 38 * t) << 8) | (242 - 122 * t)
      pixels.fill(sky, y * width, (y + 1) * width)
    }
  }

  function vertex(x, y, z, u, v) {
    return {
      x: m[0] * x + m[4] * y + m[8] * z + m[12],
      y: m[1] * x + m[5] * y + m[9] * z + m[13],
      z: -(m[2] * x + m[6] * y + m[10] * z + m[14]), u, v,
    }
  }

  // Clip straddling triangles in camera space before dividing by depth.
  function triangle(a, b, c, map) {
    if (a.z < near || b.z < near || c.z < near) {
      if (a.z < near && b.z < near && c.z < near) return
      const clipped = []
      let prev = c
      for (const p of [a, b, c]) {
        if ((prev.z < near) !== (p.z < near)) clipped.push(cut(prev, p))
        if (p.z >= near) clipped.push(p)
        prev = p
      }
      fill(clipped[0], clipped[1], clipped[2], map)
      if (clipped.length === 4) fill(clipped[0], clipped[2], clipped[3], map)
    } else fill(a, b, c, map)
  }

  function fill(a, b, c, map) {
    const az = 1 / a.z, bz = 1 / b.z, cz = 1 / c.z
    const ax = width / 2 + f * a.x * az, bx = width / 2 + f * b.x * bz, cx = width / 2 + f * c.x * cz
    const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx)))
    const right = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx)))
    if (left > right) return
    const ay = height / 2 - f * a.y * az, by = height / 2 - f * b.y * bz, cy = height / 2 - f * c.y * cz
    const top = Math.max(0, Math.ceil(Math.min(ay, by, cy)))
    const bottom = Math.min(height - 1, Math.floor(Math.max(ay, by, cy)))
    if (top > bottom) return
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
    if (Math.abs(area) < 0.001) return
    const db = (cy - ay) / area, dc = (ay - by) / area
    const eb = (ax - cx) / area, ec = (bx - ax) / area
    const { width: w, height: h, pixels: texels } = map
    for (let y = top; y <= bottom; y++) {
      let s = db * (left - ax) + eb * (y - ay)
      let t = dc * (left - ax) + ec * (y - ay)
      for (let i = y * width + left, end = y * width + right; i <= end; i++, s += db, t += dc) {
        if (s < -1e-7 || t < -1e-7 || s + t > 1.0000001) continue
        const p = az * (1 - s - t), q = bz * s, r = cz * t
        const inv = p + q + r
        if (inv <= depth[i]) continue
        const d = 1 / inv
        const u = (a.u * p + b.u * q + c.u * r) * d
        const v = (a.v * p + b.v * q + c.v * r) * d
        let color = texels[((u - Math.floor(u)) * w | 0) + ((v - Math.floor(v)) * h | 0) * w]
        if (color >>> 24 < 92) continue
        if (map.grain && d < 22 && (color & 255) > (color >> 16 & 255)) {
          const index = (Math.floor(u * 65536) & 511) + ((Math.floor(v * 65536) & 511) << 9)
          const grain = (map.grain[index] - 170) * (1 - d / 22)
          const value = Math.max(-Math.min(36, color >> 16 & 255), Math.min(36, 255 - (color & 255), grain)) | 0
          color += 0x010101 * value
        }
        depth[i] = inv
        if (d < 10) pixels[i] = color
        else {
          const mist = Math.min(1, (d - 10) / 162), light = 1 - mist
          pixels[i] = 0xff000000 | (((color >> 16 & 255) * light + mist * 196) << 16)
            | (((color >> 8 & 255) * light + mist * 221) << 8) | ((color & 255) * light + mist * 242)
        }
      }
    }
  }

  return { begin, vertex, triangle, end: () => pen.putImageData(frame, 0, 0) }
}
