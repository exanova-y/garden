// Builds the woodland's ground plants, src/assets/woodland/understory.glb:
//   node examples/scripts/woodland-understory.mjs [downloads folder] [scratch folder]
// One root node per plant, named "<setting>|<n>", in metres, y up, one material each:
//   rudbeckia  black-eyed Susans put together from a scan of one flower head
//              (woodland-understory-rudbeckia.mjs; rudbeckia-flower.zip in the downloads)
//   grass      tufts of solid blades (woodland-understory-grass.mjs)
//   foxtail    curved stems and bristled seed heads (woodland-understory-foxtail.mjs)
//   turf, panicle  crossed cards of many blades, and of seed heads, from ambientCG scans
//              Foliage001, 002, 003, 006 (woodland-understory-blades.mjs; in the downloads)
//   leaves     patches of fallen maple leaves (woodland-understory-leaves.mjs)
//   tall       clumps with seed heads, a Megascan (woodland-understory-tall.mjs)
//   tussock, dandelion, fern, debris, rock  Poly Haven scans, fetched as glTF and thinned to budget
// Nothing downloaded is copied into the repo; the scratch folder holds every intermediate.
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, quantize, textureCompress } from '@gltf-transform/functions'
import sharp from 'sharp'
import { clumpMap, star, stemMap, stems, stripMap, strips } from './woodland-understory-blades.mjs'
import { tuft } from './woodland-understory-grass.mjs'
import { foxtail, foxtailMap } from './woodland-understory-foxtail.mjs'
import { tallGrass } from './woodland-understory-tall.mjs'
import { leafMap, patch } from './woodland-understory-leaves.mjs'
import { rudbeckia } from './woodland-understory-rudbeckia.mjs'
import { bare, cutOut, joined, normals, soups, thinned } from './woodland-understory-soup.mjs'

const [downloads = join(homedir(), 'Downloads'), scratch = join(tmpdir(), 'understory')] =
  process.argv.slice(2)
const EDGE = 1024 // pixels a side of every colour map
const PLANT = 2400 // triangles a plant may have: they are drawn by the hundred
const DANDELION = 1200 // the most numerous after grass; at 600 they lose their flower heads
const TUSSOCK = 1300
const DEBRIS = 6000 // a stump or a log: few are drawn, and close
const ROCK = 1500 // its relief map keeps the moss and cracks this many lose
await mkdir(scratch, { recursive: true })

// ---- the file being written

const document = new Document()
const buffer = document.createBuffer()
const scene = document.createScene('understory')

const picture = (name, image) =>
  document
    .createTexture(name)
    .setImage(image)
    .setMimeType(image[0] === 0xff ? 'image/jpeg' : 'image/png')

/** A material showing `image` (PNG or JPEG bytes), cut out by its alpha if `cut`. */
function skin(name, image, cut) {
  const texture = picture(name, image)
  const material = document.createMaterial(name).setBaseColorTexture(texture)
  material.setRoughnessFactor(1).setMetallicFactor(0).setDoubleSided(true)
  return cut ? material.setAlphaMode('MASK').setAlphaCutoff(0.5) : material
}

/** A soup as a root node of the file. */
function plant(name, soup, material) {
  const accessor = (array, type) =>
    document.createAccessor().setArray(array).setType(type).setBuffer(buffer)
  const primitive = document.createPrimitive().setMaterial(material)
  primitive.setAttribute('POSITION', accessor(soup.position, 'VEC3'))
  primitive.setAttribute('NORMAL', accessor(soup.normal ?? normals(soup), 'VEC3'))
  primitive.setAttribute('TEXCOORD_0', accessor(soup.uv, 'VEC2'))
  primitive.setIndices(accessor(soup.index, 'SCALAR'))
  scene.addChild(
    document.createNode(name).setMesh(document.createMesh(name).addPrimitive(primitive)),
  )
  const ys = soup.position.filter((_, i) => i % 3 === 1)
  const height = ys.reduce((a, b) => Math.max(a, b)) - ys.reduce((a, b) => Math.min(a, b))
  console.log(`${name}: ${soup.index.length / 3} triangles, ${height.toFixed(2)} m tall`)
}

// ---- Poly Haven scans (CC0)

/** A file fetched once into the scratch folder. No personal details are sent. */
async function fetched(url, file) {
  if (existsSync(file)) return file
  const response = await fetch(url, {
    headers: { 'user-agent': 'asset-fetch/1.0' },
  })
  if (!response.ok) throw new Error(`${response.status} ${url}`)
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, Buffer.from(await response.arrayBuffer()))
  return file
}

/**
 * An asset's meshes, in name order, as plants `<setting>|<from>`, `<setting>|<from + 1>`…:
 * those whose name matches `pick`, with its `relief` map or its `dry` colours if asked.
 */
async function polyhaven(asset, setting, from, budget, { relief, dry, pick = /./ } = {}) {
  const list = await fetched(
    `https://api.polyhaven.com/files/${asset}`,
    join(scratch, asset, 'files.json'),
  )
  const files = JSON.parse(await readFile(list, 'utf8'))
  const at = (url, name) => fetched(url, join(scratch, asset, name))
  const gltf = files.gltf['1k'].gltf
  const json = JSON.parse(await readFile(await at(gltf.url, 'model.gltf'), 'utf8'))
  const [bin] = Object.entries(gltf.include).find(([path]) => path.endsWith('.bin'))
  const [, colour] = Object.entries(gltf.include).find(([path]) => path.includes('_diff_'))
  const source = await bare(json, await readFile(await at(gltf.include[bin].url, 'model.bin')))
  const diffuse = dry
    ? await at(files.dry_diff['1k'].jpg.url, 'dry.jpg')
    : await at(colour.url, 'colour.jpg')
  // The glTF's colour map is a JPEG; what cuts a plant out is a separate map.
  const image = files.Alpha
    ? await cutOut(diffuse, await at(files.Alpha['1k'].jpg.url, 'alpha.jpg'), EDGE, EDGE)
    : await readFile(diffuse)
  const material = skin(dry ? `${asset} dry` : asset, image, Boolean(files.Alpha))
  if (relief) {
    const { url } = files.nor_gl['1k'].jpg
    const bumps = await readFile(await at(url, 'relief.jpg'))
    material.setNormalTexture(picture(`${asset} relief`, bumps))
  }
  const nodes = source
    .getRoot()
    .listNodes()
    .filter((node) => node.getMesh() && pick.test(node.getName()))
  nodes.sort((a, b) => a.getName().localeCompare(b.getName()))
  nodes.forEach((node, i) =>
    plant(`${setting}|${from + i}`, thinned(joined(soups(node)), budget), material),
  )
}

const flower = await rudbeckia(downloads, scratch, EDGE)
const petals = skin('rudbeckia', flower.image, true)
flower.plants.forEach((soup, n) => plant(`rudbeckia|${n + 1}`, soup, petals))
const photographed = await strips(downloads, scratch)
const blade = skin('grass', await stripMap(photographed), false)
const card = skin('turf', await clumpMap(photographed), true)
const heads = await stemMap(downloads, scratch)
const head = skin('panicle', heads.image, true)
const kinds = photographed.length
for (const n of [1, 2, 3, 4]) {
  const tall = 0.22 + 0.06 * n
  plant(`grass|${n}`, tuft(n, { count: 34, wide: 0.01, tall, spread: 0.12, joints: 4, kinds }), blade)
  plant(`turf|${n}`, star(n, 0.62 + 0.07 * n), card)
  plant(`panicle|${n}`, stems(n, heads.shapes, 0.62 + 0.08 * n), head)
}
const brush = skin('foxtail', await foxtailMap(), true)
for (const n of [1, 2, 3]) plant(`foxtail|${n}`, foxtail(n), brush)
const fallen = skin('fallen leaves', await leafMap(), true)
for (const n of [1, 2, 3, 4, 5])
  plant(`leaves|${n}`, patch(n, { count: 14, spread: 0.55, size: 0.17 }), fallen)
const long = await tallGrass(downloads, scratch, EDGE)
const stalk = skin('tall grass', long.image, true)
long.plants.forEach((soup, n) => plant(`tall|${n + 1}`, soup, stalk))
await polyhaven('grass_medium_02', 'tussock', 1, TUSSOCK, { pick: /_[cde]$/ })
await polyhaven('grass_medium_02', 'tussock', 4, TUSSOCK, { pick: /_[cde]$/, dry: true })
await polyhaven('dandelion_01', 'dandelion', 1, DANDELION)
await polyhaven('fern_02', 'fern', 1, PLANT)
await polyhaven('tree_stump_01', 'debris', 1, DEBRIS)
await polyhaven('dead_tree_trunk', 'debris', 2, DEBRIS)
await polyhaven('rock_moss_set_01', 'rock', 1, ROCK, { relief: true })
await document.transform(
  dedup(),
  prune(),
  quantize(),
  textureCompress({
    encoder: sharp,
    targetFormat: 'webp',
    resize: [EDGE, EDGE],
  }),
)
const out = new URL('../../src/assets/woodland/understory.glb', import.meta.url).pathname
await new NodeIO().registerExtensions(ALL_EXTENSIONS).write(out, document)
console.log(out)
