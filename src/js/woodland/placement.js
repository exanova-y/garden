// A square of cells wrapped on itself. Moving one row reuses just the row that
// left the square. Absolute coordinates disambiguate a long jump or a reversal.
const STRIDE = 13 // 3×3 basis, elevation and RGB. The cell already gives x and z.

export class PlacementCache {
  constructor(side) {
    this.side = side
    const cells = side * side
    this.x = new Int32Array(cells)
    this.z = new Int32Array(cells)
    // Keep the exact distance for the CPU cutoff, even though GPU attributes are floats.
    this.distance = new Float64Array(cells)
    this.values = new Float32Array(cells * STRIDE)
  }

  /** Select a cell. Zero means unknown, negative means bare, positive is its fade distance. */
  lookup(x, z) {
    const n = this.side
    const i = (((x % n) + n) % n) * n + (((z % n) + n) % n)
    this.index = i
    if (this.x[i] === x && this.z[i] === z) return this.distance[i]
    this.x[i] = x
    this.z[i] = z
    this.distance[i] = 0
    return 0
  }

  bare() {
    this.distance[this.index] = -1
  }

  save(vanish, matrix, colour) {
    this.distance[this.index] = vanish
    const at = this.index * STRIDE
    const m = matrix.elements
    for (let col = 0; col < 3; col++)
      for (let row = 0; row < 3; row++) this.values[at + col * 3 + row] = m[col * 4 + row]
    this.values[at + 9] = m[13]
    colour.toArray(this.values, at + 10)
  }

  restore(x, z, matrix, colour) {
    const at = this.index * STRIDE
    const v = this.values
    matrix.set(
      v[at], v[at + 3], v[at + 6], x,
      v[at + 1], v[at + 4], v[at + 7], v[at + 9],
      v[at + 2], v[at + 5], v[at + 8], z,
      0, 0, 0, 1,
    )
    colour.fromArray(v, at + 10)
  }
}
