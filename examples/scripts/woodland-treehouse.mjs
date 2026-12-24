// Writes src/assets/woodland/treehouse.glb from "Tree House" by Grigorii Ischenko (tree-house.zip,
// Sketchfab): the house, the trunks that carry it, and those of its boughs that hang over it.
//   node examples/scripts/woodland-treehouse.mjs [downloads] [scratch]
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, flatten, join as merge, prune, quantize, textureCompress, weld } from '@gltf-transform/functions'
import assimp from 'assimpjs'
import sharp from 'sharp'
import { TRUNKS } from '../../src/js/woodland/homestead.js'

const [downloads = join(homedir(), 'Downloads'), scratch = join(tmpdir(), 'treehouse')] = process.argv.slice(2)
const EDGE = 1024 // pixels on a side of each map
const ROOF = 7.5 // metres: boughs lower than this would hang in the rooms and across the decks
const REACH = 8 // metres from a trunk that a bough still belongs to it
const BACKDROP = 'Sphere'
const MAPS = {
  Trees: ['NEW_Trees_color', 'NEW_Trees_NRML'],
  'Painted_wood-NOT': ['WoodNotPainted_Base_Color', 'WoodNotPainted_Normal_OpenGL'],
  Furniture: ['Furniture_Base_Color'],
  Props1: ['PropsAtlas1_color_extra'],
  Painted_wood: ['WoodPainted_Diffuse'],
  Roofus: ['roof_Color', 'roof_normal_tangent_Normal_OpenGL'],
  Ropes_and_glass: ['RopesGlass_Color'],
}

const from = join(scratch, 'tree-house')
await mkdir(scratch, { recursive: true })
if (!existsSync(from)) execFileSync('unzip', ['-q', join(downloads, 'tree-house.zip'), '-d', from])
const read = (name) => sharp(join(from, 'textures', `${name}.png`)).resize(EDGE, EDGE)

/** The tree atlas in fall, gold as the aspens are: its right half is leaves, painted in summer. */
async function turned() {
  const { data, info } = await read('NEW_Trees_color').ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += 4) {
    const [x, y] = [(i / 4) % EDGE, Math.floor(i / 4 / EDGE)]
    if (x < EDGE / 2 || data[i + 1] < 0.8 * data[i]) continue // bark, and the twigs among the leaves
    const light = (data[i] + 2 * data[i + 1] + data[i + 2]) / 4
    const hue = y < EDGE / 2 ? [1.5, 1.25, 0.4] : x < 0.75 * EDGE ? [1.45, 1.12, 0.36] : [1.55, 1.35, 0.45]
    for (let k = 0; k < 3; k++) data[i + k] = Math.min(255, light * hue[k])
  }
  return sharp(data, { raw: info }).png().toBuffer()
}

/** Keeps of a mesh's separate pieces those that `keep(low, high, centre)` accepts, in world metres. */
function sift(node, primitive, keep) {
  const [at, index, m] = [primitive.getAttribute('POSITION'), primitive.getIndices(), node.getWorldMatrix()]
  const points = Array.from({ length: at.getCount() }, (_, i) => {
    const [x, y, z] = at.getElement(i, [])
    return [0, 1, 2].map((k) => m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k])
  })
  // Corners in one place are one: a piece is split along its seams.
  const [parent, first] = [points.map((_, i) => i), new Map()]
  const top = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  points.forEach((point, i) => {
    const key = point.map((v) => v.toFixed(3)).join()
    if (first.has(key)) parent[top(i)] = top(first.get(key))
    else first.set(key, i)
  })
  const corners = index.getArray()
  for (let i = 0; i < corners.length; i += 3)
    for (const j of [1, 2]) parent[top(corners[i])] = top(corners[i + j])
  const boxes = new Map()
  points.forEach((point, i) => {
    const box = boxes.get(top(i)) ?? { low: [...point], high: [...point] }
    for (let k = 0; k < 3; k++) {
      box.low[k] = Math.min(box.low[k], point[k])
      box.high[k] = Math.max(box.high[k], point[k])
    }
    boxes.set(top(i), box)
  })
  const kept = new Set()
  for (const [i, { low, high }] of boxes)
    if (keep(low, high, low.map((v, k) => (v + high[k]) / 2))) kept.add(i)
  index.setArray(corners.filter((_, i) => kept.has(top(corners[i - (i % 3)]))))
}

const within = (v, low, high) => v > low - 0.1 && v < high + 0.1
const near = (x, z, reach) => TRUNKS.some((trunk) => Math.hypot(trunk.x - x, trunk.z - z) < reach)

const converter = await assimp()
const list = new converter.FileList()
list.AddFile('house.fbx', new Uint8Array(await readFile(join(from, 'source/Final_test.fbx'))))
const result = converter.ConvertFileList(list, 'glb2')
if (!result.IsSuccess()) throw new Error(result.GetErrorCode())
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const document = await io.readBinary(new Uint8Array(result.GetFile(0).GetContent()))

for (const node of document.getRoot().listNodes()) {
  const mesh = node.getMesh()
  if (!mesh) continue
  if (node.getName() === BACKDROP) {
    node.dispose()
    continue
  }
  const house = node.getName() === 'All_house'
  for (const primitive of mesh.listPrimitives()) {
    if (primitive.getMaterial().getName() !== 'Trees') continue
    primitive.setAttribute('COLOR_0', null) // shade painted on the leaves; the woodland has its own
    sift(node, primitive, (low, high, [x, y, z]) =>
      // The house's own share of this material: trunks, some of them scenery, and firewood.
      house
        ? high[1] - low[1] < 10 || TRUNKS.some((t) => within(t.x, low[0], high[0]) && within(t.z, low[2], high[2]))
        : low[1] > ROOF && near(x, z, REACH),
    )
  }
}
for (const material of document.getRoot().listMaterials()) {
  const maps = MAPS[material.getName()]
  if (!maps) continue
  const [colour, relief] = await Promise.all(
    maps.map((name) => (name === 'NEW_Trees_color' ? turned() : read(name).png().toBuffer())),
  )
  const texture = (name, image) => document.createTexture(name).setMimeType('image/png').setImage(new Uint8Array(image))
  material.setBaseColorTexture(texture(maps[0], colour)).setBaseColorFactor([1, 1, 1, 1])
  if (relief) material.setNormalTexture(texture(maps[1], relief))
  material.setMetallicFactor(0).setRoughnessFactor(0.9).setDoubleSided(true)
  if (/Trees|glass/.test(material.getName())) material.setAlphaMode('MASK').setAlphaCutoff(0.4) // so panes are open
}
await document.transform(flatten(), merge(), weld(), dedup(), prune(), quantize(), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 80 }))
const out = new URL('../../src/assets/woodland/treehouse.glb', import.meta.url).pathname
await io.write(out, document)
const triangles = document.getRoot().listMeshes().flatMap((mesh) => mesh.listPrimitives()).reduce((sum, p) => sum + p.getIndices().getCount() / 3, 0)
console.log(`treehouse.glb: ${triangles} triangles, ${((await readFile(out)).length / 1e6).toFixed(2)} MB`)
