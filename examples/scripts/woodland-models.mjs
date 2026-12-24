// Builds a species file for the woodland (/garden/) from a downloaded tree model:
//   node examples/scripts/woodland-models.mjs <species> <source.glb> [thinned.glb]
// writes src/assets/woodland/<species>.glb holding every tree of the source twice,
// as nodes named "<n>|0" (as downloaded) and "<n>|1" (simplified to a quarter of its
// triangles). A second file, the same trees with fewer leaf cards, is simplified in
// place of the first (woodland-source.mjs writes one where a crown is all cards). The
// far level, flat cards, is drawn in the browser (detail.js), so a new model needs no
// drawing by hand. Maps keep the size they come in; they are only stored as WebP.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import {
  dedup,
  flatten,
  mergeDocuments,
  prune,
  quantize,
  simplify,
  unpartition,
  weld,
} from '@gltf-transform/functions'
import { MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const [species, source, thinned = source] = process.argv.slice(2)
if (!species || !source)
  throw new Error('usage: woodland-models.mjs <species> <source.glb> [thinned.glb]')
const RATIO = 0.25
// How far a simplified surface may move, as a share of the tree's size. A slender trunk
// (an aspen's is 1.5 % of its height across) dissolves at anything coarser.
const ERROR = 0.008

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
await MeshoptSimplifier.ready

/** The source with one node per tree at the root, named "<n>|<level>". */
async function level(n) {
  const document = await io.read(n === 1 ? thinned : source)
  // Bark keeps its relief: a visitor stands a step from a trunk. Leaves are lit without
  // theirs, and nothing in the woodland is glossy.
  for (const material of document.getRoot().listMaterials()) {
    if (material.getAlphaMode() !== 'OPAQUE') material.setNormalTexture(null)
    material.setOcclusionTexture(null)
    material.setMetallicRoughnessTexture(null)
  }
  // Welded at both levels: converters write every corner of every triangle separately.
  await document.transform(flatten(), prune(), weld())
  if (n === 1)
    await document.transform(
      simplify({ simplifier: MeshoptSimplifier, ratio: RATIO, error: ERROR }),
    )
  const trees = document
    .getRoot()
    .listNodes()
    .filter((node) => node.getMesh())
    .sort((a, b) => a.getName().localeCompare(b.getName()))
  trees.forEach((node, i) => node.setName(`${i + 1}|${n}`))
  return document
}

const document = await level(0)
mergeDocuments(document, await level(1))
const root = document.getRoot()
const [scene, ...rest] = root.listScenes()
for (const other of rest) {
  for (const child of other.listChildren()) scene.addChild(child)
  other.dispose()
}
await document.transform(unpartition(), dedup(), prune(), quantize())
// Stored as WebP by hand, for two settings the library's own step does not offer:
// `exact` keeps the colour bled under a leaf's cut-out edge (it is otherwise replaced,
// and smaller mipmaps darken), and relief is spared the colour subsampling that would
// bend its normals.
const reliefs = new Set(root.listMaterials().map((material) => material.getNormalTexture()))
for (const texture of root.listTextures()) {
  const setting = reliefs.has(texture)
    ? { quality: 88, smartSubsample: true }
    : { quality: 78, alphaQuality: 100, exact: true }
  texture
    .setImage(await sharp(texture.getImage()).webp(setting).toBuffer())
    .setMimeType('image/webp')
}
document.createExtension(EXTTextureWebP).setRequired(true)
const out = new URL(`../../src/assets/woodland/${species}.glb`, import.meta.url).pathname
await io.write(out, document)
const triangles = (n) =>
  root
    .listNodes()
    .filter((node) => node.getName().endsWith(`|${n}`))
    .flatMap((node) => node.getMesh().listPrimitives())
    .reduce((sum, p) => sum + p.getIndices().getCount() / 3, 0)
console.log(`${out}: ${triangles(0)} triangles, simplified ${triangles(1)}`)
