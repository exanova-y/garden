// Turns a tree download (glTF, FBX or OBJ, loose or inside a RAR or ZIP) into a species file:
//   node examples/scripts/woodland-source.mjs <maple|aspen|pine|spruce|cedar> [downloads folder] [scratch folder]
// It unpacks, converts, gathers each tree's meshes into one node, gives the materials
// their maps (woodland-sources.mjs says which), and hands the result to woodland-models.mjs. Nothing downloaded
// is copied into the repo; the scratch folder holds every intermediate file.
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import {
  joinPrimitives,
  prune,
  simplifyPrimitive,
  transformPrimitive,
  weldPrimitive,
} from '@gltf-transform/functions'
import { MeshoptSimplifier } from 'meshoptimizer'
import assimp from 'assimpjs'
import sharp from 'sharp'
import { bled, cutOut, rounded, spray } from './woodland-leaves.mjs'
import { sprays, tousled } from './woodland-needles.mjs'
import { cleared, copied, lengthened, mirrored, twigless } from './woodland-shape.mjs'
import { releafed } from './woodland-releaf.mjs'
import { resprayed } from './woodland-respray.mjs'
import { SOURCES } from './woodland-sources.mjs'

const [species, downloads = join(homedir(), 'Downloads'), scratch = join(tmpdir(), 'woodland')] =
  process.argv.slice(2)
// Bark's normal maps, pixels a side: relief is coarser than colour and costs more bytes.
const RELIEF = 1024
/** How a painted foliage map is replaced by photographs, by the skin's `releaf`. */
const RELEAF = { leaves: releafed, twigs: resprayed }
const source = SOURCES[species]
if (!source)
  throw new Error(
    `usage: woodland-source.mjs <${Object.keys(SOURCES).join('|')}> [downloads] [scratch]`,
  )

/** The folder the model and its maps are read from: the downloads, or the archives unpacked. */
async function unpacked() {
  if (!source.archive) return downloads
  // A new, empty folder per species; entries that would land outside it are refused.
  const into = resolve(scratch, `${species}-archive`)
  await rm(into, { recursive: true, force: true })
  await mkdir(into, { recursive: true })
  for (const archive of [source.archive, source.maps].filter(Boolean)) {
    if (archive.endsWith('.zip')) {
      // unzip itself refuses entries that would land outside the folder.
      execFileSync('unzip', ['-q', join(downloads, archive), '-d', into])
      continue
    }
    // The package's ES build does not resolve under Node, its CommonJS build does.
    const { createExtractorFromData } = createRequire(import.meta.url)('node-unrar-js')
    const data = await readFile(join(downloads, archive))
    const extractor = await createExtractorFromData({ data: Uint8Array.from(data).buffer })
    for (const { fileHeader, extraction } of extractor.extract().files) {
      const to = resolve(into, fileHeader.name)
      if (!to.startsWith(into + sep))
        throw new Error(`${archive}: ${fileHeader.name} leaves the folder`)
      if (fileHeader.flags.directory) continue
      await mkdir(dirname(to), { recursive: true })
      await writeFile(to, extraction)
    }
  }
  return into
}

/** The model as a glTF document. Its materials are replaced, so their maps do not matter. */
async function converted(file) {
  if (file.endsWith('.gltf')) return new NodeIO().registerExtensions(ALL_EXTENSIONS).read(file)
  const ajs = await assimp()
  const list = new ajs.FileList()
  list.AddFile(`model.${file.split('.').pop()}`, new Uint8Array(await readFile(file)))
  const result = ajs.ConvertFileList(list, 'glb2')
  if (!result.IsSuccess()) throw new Error(`${file}: ${result.GetErrorCode()}`)
  // A binary glTF is a 12-byte header, then the JSON and the buffer, each behind 8 bytes
  // of length and type. Read by hand: the library refuses a file whose images are missing,
  // and a converted file's image paths lead nowhere.
  const glb = Buffer.from(result.GetFile(0).GetContent())
  const length = glb.readUInt32LE(12)
  const json = JSON.parse(glb.subarray(20, 20 + length).toString('utf8'))
  const resources = { 'model.bin': glb.subarray(28 + length) }
  json.buffers[0].uri = 'model.bin'
  for (const key of ['images', 'textures', 'samplers', 'extensionsUsed', 'extensionsRequired'])
    delete json[key]
  json.materials = json.materials.map(({ name }) => ({ name }))
  return new NodeIO().readJSON({ json, resources })
}

/** A skin's colour map as a PNG, `edge` pixels a side at most. */
async function colourMap(dir, skin) {
  const file = join(dir, skin.colour)
  if (skin.sprays) return sprays(file, join(dir, skin.opacity), skin.edge)
  if (skin.releaf) return RELEAF[skin.releaf](file, scratch, skin.edge)
  const within = { fit: 'inside', withoutEnlargement: true }
  if (!skin.leaf)
    return sharp(file)
      .resize(skin.edge, skin.edge, within)
      .linear(skin.shade ?? 1, 0)
      .png()
      .toBuffer()
  const { data, info } = skin.opacity
    ? await cutOut(file, join(dir, skin.opacity), skin.edge)
    : await sharp(file)
        .resize(skin.edge, skin.edge)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true })
  return sharp(await bled(data, skin.edge), { raw: info })
    .png()
    .toBuffer()
}

/**
 * One colour map for several skins of the same name, each drawn in its `tile` (left,
 * top, width, height in pixels) at the size it came in. One map is one material, and
 * one material is one draw call a shape.
 */
async function atlasMap(dir, tiles) {
  const [width, height] = source.atlas
  const layers = []
  for (const { colour, opacity, tile } of tiles) {
    const [left, top, wide, tall] = tile
    const { data, info } = await cutOut(join(dir, colour), join(dir, opacity), wide, tall)
    layers.push({ input: await sharp(data, { raw: info }).png().toBuffer(), left, top })
  }
  const blank = { width, height, channels: 4, background: '#0000' }
  const made = await sharp({ create: blank }).composite(layers).raw().toBuffer()
  return sharp(await bled(made, width, height), { raw: { width, height, channels: 4 } })
    .png()
    .toBuffer()
}

/** A skin's normal map as a PNG with green pointing up the image, as glTF has it. */
async function reliefMap(dir, skin) {
  const edge = skin.reliefEdge ?? RELIEF
  const image = sharp(join(dir, skin.relief))
    .removeAlpha()
    .resize(edge, edge, { fit: 'inside', withoutEnlargement: true })
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true })
  if (skin.down) for (let i = 1; i < data.length; i += info.channels) data[i] = 255 - data[i]
  return sharp(data, { raw: info }).png().toBuffer()
}

/** The species as a file in the scratch folder, one node per tree, at a level of detail. */
async function assembled(dir, level) {
  const document = await converted(join(dir, source.model))
  const root = document.getRoot()
  const skins = new Map()
  const made = new Map()
  for (const material of root.listMaterials()) {
    const skin = source.skins.find(({ match }) => match.test(material.getName()))
    if (!skin) continue
    const map = (name, image) =>
      document.createTexture(name).setImage(image).setMimeType('image/png')
    if (!made.has(skin.name)) {
      // A new material: nothing of the download's gloss or extensions is carried over.
      const fresh = document.createMaterial(skin.name)
      const shared = source.skins.filter(({ name }) => name === skin.name)
      const colour = skin.tile ? await atlasMap(dir, shared) : await colourMap(dir, skin)
      fresh.setBaseColorTexture(map(skin.name, colour))
      fresh.setRoughnessFactor(1).setMetallicFactor(0)
      if (skin.relief)
        fresh.setNormalTexture(map(`${skin.name} relief`, await reliefMap(dir, skin)))
      if (skin.leaf) fresh.setAlphaMode('MASK').setAlphaCutoff(0.5).setDoubleSided(true)
      made.set(skin.name, fresh)
    }
    skins.set(material, { ...skin, fresh: made.get(skin.name) })
  }
  for (const extension of root.listExtensionsUsed()) extension.dispose()

  // One node per tree, its vertices in the scene's frame (y up), so a tree is one unit
  // to the builder however the download nested its trunk, leaves and twigs.
  const scene = root.listScenes()[0]
  const nodes = root.listNodes().filter((node) => node.getMesh())
  const trees = source.trees.map((tree, n) => {
    const { match, mirror, seed } = tree instanceof RegExp ? { match: tree } : tree
    const mesh = document.createMesh(`${species} ${n + 1}`)
    const parts = new Map()
    const named = (node) =>
      match.test(node.getName()) || match.test(node.getParentNode()?.getName() ?? '')
    for (const node of nodes.filter(named))
      for (const original of node.getMesh().listPrimitives()) {
        if (!skins.has(original.getMaterial())) continue
        const skin = skins.get(original.getMaterial())
        const { spray: thicker, trim, smooth, tile, twigs } = skin
        const primitive = copied(original).setMaterial(skin.fresh)
        if (thicker?.[level]) spray(document, primitive, { ...thicker[level], seed })
        transformPrimitive(primitive, node.getWorldMatrix())
        if (tile) {
          // The map's own square becomes its tile of the shared one.
          const uv = primitive.getAttribute('TEXCOORD_0')
          const [left, top, wide, tall] = tile.map((v, k) => v / source.atlas[k % 2])
          for (let i = 0; i < uv.getCount(); i++) {
            // Held inside the tile: a UV a hair outside it would show the tile's neighbour.
            const [u, v] = uv.getElement(i, []).map((value) => Math.min(1, Math.max(0, value)))
            uv.setElement(i, [left + u * wide, top + v * tall])
          }
        }
        // Only position, normal and the first UVs are drawn; baked vertex shading is not.
        for (const name of primitive.listSemantics())
          if (!['POSITION', 'NORMAL', 'TEXCOORD_0'].includes(name))
            primitive.setAttribute(name, null)
        // Sprayed cards come back as loose triangles; welding shares their corners again.
        if (smooth) primitive.setAttribute('NORMAL', null)
        if (trim || smooth || mirror || twigs || thicker?.[level]) weldPrimitive(primitive)
        if (twigs) twigless(primitive, twigs[level])
        if (smooth) rounded(document, primitive)
        if (trim) {
          // A thousandth of the tree's size: twigs lose sides, the trunk keeps its outline.
          simplifyPrimitive(primitive, { simplifier: MeshoptSimplifier, ratio: trim, error: 0.001 })
        }
        if (skin.sprays) {
          weldPrimitive(primitive) // a card is found by the corners its triangles share
          tousled(primitive, seed)
        }
        if (mirror) mirrored(primitive)
        parts.set(skin.fresh, [...(parts.get(skin.fresh) ?? []), primitive])
      }
    // One primitive a material: the woodland draws each primitive as a mesh of its own.
    for (const list of parts.values()) {
      for (const part of list) if (!part.getIndices()) weldPrimitive(part)
      mesh.addPrimitive(list.length > 1 ? joinPrimitives(list) : list[0])
    }
    if (source.bole) lengthened(mesh, source.bole)
    if (source.bole?.clear) cleared(mesh, source.bole.clear)
    return document.createNode(`${species} ${n + 1}`).setMesh(mesh)
  })
  for (const child of scene.listChildren()) child.dispose()
  for (const tree of trees) scene.addChild(tree)
  await document.transform(prune())

  const out = join(scratch, `${species}-${level}.glb`)
  await new NodeIO().write(out, document)
  return out
}

await mkdir(scratch, { recursive: true })
await MeshoptSimplifier.ready
const dir = await unpacked()
// Cards cannot be simplified, only left out, so a sprayed crown is assembled once per level.
const levels = source.skins.some((skin) => skin.spray) ? [0, 1] : [0]
const files = []
for (const level of levels) files.push(await assembled(dir, level))
const builder = new URL('./woodland-models.mjs', import.meta.url).pathname
execFileSync(process.execPath, [builder, species, ...files], { stdio: 'inherit' })
