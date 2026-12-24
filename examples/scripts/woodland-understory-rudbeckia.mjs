// Black-eyed Susans for woodland-understory.mjs, from the Sketchfab scan "Rudbeckia Flower"
// (CC-BY 4.0): one flower head on 6 cm of stem, 196,000 triangles. A plant here is one to
// three of that head, each on the scan's own stem drawn out to full height, with one of
// the head's green bracts enlarged as stem leaves. Every pixel is the scan's.
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import assimp from 'assimpjs'
import sharp from 'sharp'
import { bare, cutOut, joined, moved, pieces, regrid, soups } from './woodland-understory-soup.mjs'

const UNIT = 0.0025 // metres a scan unit: the cone comes to 1.7 cm across, a ray to 4 cm
const NECK = 17 // scan units up the stem where the head begins; below it the stem stretches
const GUTTER = 8 // pixels of each map repeated around it, so small mips do not bleed
// The scan's maps on one sheet, so a plant is one draw: material -> colour map, whether it
// has an opacity map (<name>_a.jpg), then left, top, width, height on the sheet.
const TILES = {
  petal_leaf_01: ['petal_leaf_01', true, 8, 8, 240, 1008],
  petal_leaf_02: ['petal_leaf_02', true, 264, 8, 240, 1008],
  petal_zakrov_leaf_02: ['petal_zakrov_leaf', true, 520, 8, 240, 480],
  kalisek_flower: ['kalisek_flower', true, 520, 504, 112, 448],
  stonek: ['stonek', false, 776, 8, 48, 1008],
}
// Per plant, its stalks: metres tall, lean (metres sideways a metre up), turn in radians.
const PLANTS = [
  [[0.62, 0.05, 0]],
  [
    [0.72, 0.1, 0.5],
    [0.5, 0.2, 3.4],
  ],
  [
    [0.78, 0.06, 1],
    [0.6, 0.22, 3],
    [0.46, 0.3, 5.2],
  ],
]
// Per number of stalks, so every plant costs about the same: squares across and along a
// ray, florets kept of 213, bracts kept of 32.
const DETAIL = [
  [3, 8, 150, 32],
  [2, 6, 60, 16],
  [2, 4, 40, 12],
]
const LEAVES = 4 // a stalk
const LEAF = 0.11 // metres, the lowest; each one above is 15 mm shorter
const PITCH = 0.6 // radians a leaf rises from level
const SLENDER = 0.6 // a leaf's width as a fraction of the bract's

/** The scan's maps as one square sheet, PNG bytes. */
async function sheet(map, edge) {
  const tiles = Object.values(TILES).map(async ([name, cut, left, top, width, height]) => ({
    input: await sharp(await cutOut(map(name), cut && map(`${name}_a`), width, height))
      .extend({
        top: GUTTER,
        bottom: GUTTER,
        left: GUTTER,
        right: GUTTER,
        extendWith: 'copy',
      })
      .toBuffer(),
    left: left - GUTTER,
    top: top - GUTTER,
  }))
  // Clear, but leaf-coloured: what is cut away still tints the edges of small mips.
  const create = {
    width: edge,
    height: edge,
    channels: 4,
    background: { r: 150, g: 140, b: 50, alpha: 0 },
  }
  return sharp({ create })
    .composite(await Promise.all(tiles))
    .png()
    .toBuffer()
}

/** The scan's FBX as a document. */
async function converted(file) {
  const ajs = await assimp()
  const list = new ajs.FileList()
  list.AddFile('model.fbx', new Uint8Array(await readFile(file)))
  const result = ajs.ConvertFileList(list, 'glb2')
  if (!result.IsSuccess()) throw new Error(`${file}: ${result.GetErrorCode()}`)
  // A binary glTF: 12 bytes of header, then the JSON and the buffer, each behind 8 bytes.
  const glb = Buffer.from(result.GetFile(0).GetContent())
  const length = glb.readUInt32LE(12)
  return bare(JSON.parse(glb.subarray(20, 20 + length).toString('utf8')), glb.subarray(28 + length))
}

const middle = (soup, from, count) => {
  const sum = [0, 0, 0]
  for (let i = 3 * from; i < 3 * (from + count); i++) sum[i % 3] += soup.position[i] / count
  return sum
}
const unit = (v) => v.map((x) => x / Math.hypot(...v))
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const pick = (all, n) => Array.from({ length: n }, (_, i) => all[Math.floor((i * all.length) / n)])

/**
 * `{ image, plants }`: the sheet every plant is drawn with (`edge` pixels square, cut out
 * by its alpha) and the plants as soups in metres, feet at the origin.
 */
export async function rudbeckia(downloads, scratch, edge) {
  // Each archive into a new folder of its own; the model sits in a zip inside the zip.
  const dir = join(scratch, 'rudbeckia')
  await rm(dir, { recursive: true, force: true })
  await mkdir(dir, { recursive: true })
  execFileSync('unzip', ['-q', join(downloads, 'rudbeckia-flower.zip'), '-d', join(dir, 'outer')])
  execFileSync('unzip', [
    '-q',
    join(dir, 'outer/source/Rudbeckia_flower.zip'),
    '-d',
    join(dir, 'inner'),
  ])

  const source = await converted(join(dir, 'inner/Rudbeckia_flower.FBX'))
  const part = (name) =>
    soups(
      source
        .getRoot()
        .listNodes()
        .find((node) => node.getName() === name),
    ).flatMap((soup) => {
      const [, , left, top, width, height] = TILES[soup.skin]
      const clamp = (v) => Math.min(1, Math.max(0, v))
      soup.uv = soup.uv.map(
        (v, i) => (i % 2 ? top + clamp(v) * height : left + clamp(v) * width) / edge,
      )
      return pieces(soup)
    })
  const [petals, florets, bracts] = ['patal', 'tube_florets', 'zakrov'].map(part)
  const [stem, receptacle] = part('stonek')

  // The stem as rings of four, so `spine` is its middle at a height: leaves sit on it
  // though it curves. Its map runs foot to head, so the first ring is one end or the other.
  const RINGS = 12
  const tube = regrid(stem, 3, RINGS)
  const rings = Array.from({ length: RINGS + 1 }, (_, j) => middle(tube, 4 * j, 4))
  if (rings[0][1] > rings[RINGS][1]) rings.reverse()
  const spine = (y) => rings.reduce((a, b) => (Math.abs(a[1] - y) < Math.abs(b[1] - y) ? a : b))
  const foot = rings[0]
  const top = petals.reduce(
    (high, p) => p.position.reduce((h, v, i) => (i % 3 === 1 && v > h ? v : h), high),
    0,
  )

  // A leaf 1 long lying along +x from the origin, face up: a bract, whose map has the
  // tip first. Bracts are oval; a black-eyed Susan's stem leaves are lance-shaped.
  const blade = regrid(bracts[0], 2, 4)
  const [from, to] = [middle(blade, 12, 3), middle(blade, 0, 3)]
  const span = Math.hypot(...to.map((v, k) => v - from[k]))
  const along = unit(to.map((v, k) => v - from[k]))
  const side = unit(
    cross(
      along,
      cross(
        middle(blade, 8, 1).map((v, k) => v - blade.position[18 + k]),
        along,
      ),
    ),
  )
  const face = cross(side, along)
  const leaf = moved(blade, (p) => {
    const d = [p[0] - from[0], p[1] - from[1], p[2] - from[2]]
    return [dot(d, along) / span, dot(d, face) / span, (SLENDER * dot(d, side)) / span]
  })

  /** A piece scaled about its middle: the florets kept close the gaps of those left out. */
  const grown = (soup, factor) => {
    const mid = middle(soup, 0, soup.position.length / 3)
    return moved(soup, (p) => [0, 1, 2].map((k) => mid[k] + factor * (p[k] - mid[k])))
  }
  const plants = PLANTS.map((stalks) => {
    const [across, down, kept, under] = DETAIL[stalks.length - 1]
    const head = [
      ...petals.map((petal) => regrid(petal, across, down)),
      // A floret is a tube with five teeth; three squares round keep it a prism, the map its teeth.
      ...pick(florets, kept).map((f) => grown(regrid(f, 3, 1), Math.sqrt(florets.length / kept))),
      ...pick(bracts, under).map((bract) => regrid(bract, 2, 2)),
      regrid(receptacle, 3, 3),
      tube,
    ]
    const whole = stalks.map(([height, lean, turn]) => {
      const k = (height / UNIT - (top - NECK)) / NECK
      const parts = head.map((soup) =>
        moved(soup, ([x, y, z]) => [
          x - foot[0],
          y < NECK ? y * k : NECK * (k - 1) + y,
          z - foot[2],
        ]),
      )
      for (let i = 0; i < LEAVES; i++) {
        const y = (0.1 + 0.17 * i) * NECK
        const [x, , z] = spine(y)
        const size = (LEAF - 0.015 * i) / UNIT
        const yaw = turn + 2.4 * i // the golden angle: no leaf shades the next
        const [c, s, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(PITCH), Math.sin(PITCH)]
        parts.push(
          moved(leaf, ([a, b, w]) => [
            x - foot[0] + size * (a * cp * c - b * sp * c - w * s),
            y * k + size * (a * sp + b * cp),
            z - foot[2] + size * (a * cp * s - b * sp * s + w * c),
          ]),
        )
      }
      const [c, s] = [Math.cos(turn), Math.sin(turn)]
      return moved(joined(parts), ([x, y, z]) => {
        const out = x + lean * y
        return [UNIT * (out * c - z * s), UNIT * y, UNIT * (out * s + z * c)]
      })
    })
    return joined(whole)
  })
  return {
    image: await sheet((name) => join(dir, 'inner', `${name}.jpg`), edge),
    plants,
  }
}
