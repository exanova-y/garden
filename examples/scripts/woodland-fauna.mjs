// Turns the bird downloads into animated models for the woodland:
//   node examples/scripts/woodland-fauna.mjs [goose|robin] [--from downloads] [--scratch folder]
// Each archive is unpacked into a new folder of the scratch folder; nothing downloaded
// is copied into the repo, only the built src/assets/woodland/<bird>.glb. A built bird
// is one skinned mesh, y up, in metres at life size, feet on y = 0, facing +z.
import { execFileSync } from 'node:child_process'
import { mkdir, rm } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { EXTTextureWebP } from '@gltf-transform/extensions'
import {
  dedup,
  joinPrimitives,
  prune,
  resample,
  transformPrimitive,
  weld,
} from '@gltf-transform/functions'
import sharp from 'sharp'
import { converted, grafted } from './woodland-fauna-clips.mjs'

const FAUNA = {
  // A purchased pack: one model in bind pose, and 140 clips, each a file of the same
  // skeleton without the mesh. The idles of a bird that stays where it is are kept, and
  // under `onward` a walk and a run, made to go on the spot.
  goose: {
    archive: 'anim_goose_duck_fbx.zip',
    model: 'anim-goose-duck_FBX/Model/Geese_Ducks.fbx',
    clips: 'anim-goose-duck_FBX/Animations',
    keep: [
      'Goose_Idle_01',
      'Goose_Idle_02',
      'Goose_Idle_03',
      'Goose_Idle_Eat_02',
      'Goose_Bird_Feeding',
      'Goose_Sit_Forward_Idle_02',
      'Goose_Sit_Idle',
      'Goose_Bed_Sleep_Idle',
      'Goose_Detect',
    ],
    onward: ['Goose_Fast_Walk_Forward', 'Goose_Run_Forward_01'],
    // The armature turns z up into y up and carries the exporter's hundredfold scale,
    // which the mesh's bind matrices undo only if it is kept. The model is a Canada
    // goose at about half its length; `size` brings a head held high to 0.96 m.
    armature: 'Armature',
    root: 'Bip01',
    size: 1.9,
  },
  // Sketchfab "American Robin" by osuecampus, CC-BY-4.0: a skinned body with one clip
  // (the head turning), and wings and legs as loose meshes, here bound to the body's bone.
  robin: { archive: 'american_robin.zip', model: 'scene.gltf', body: 'GLTF_created_0_rootJoint' },
}
// Pixels a side, at most: colour, and relief, which is coarser and costs more bytes.
const COLOUR = 1024
const RELIEF = 512

const args = process.argv.slice(2)
const option = (flag, fallback) =>
  args.includes(flag) ? args.splice(args.indexOf(flag), 2)[1] : fallback
const downloads = option('--from', join(homedir(), 'Downloads'))
const scratch = option('--scratch', join(tmpdir(), 'woodland-fauna'))
const birds = args.length ? args : Object.keys(FAUNA)

/** The archive unpacked into a new, empty folder; unzip refuses entries that leave it. */
async function unpacked(bird) {
  const into = resolve(scratch, `${bird}-archive`)
  await rm(into, { recursive: true, force: true })
  await mkdir(into, { recursive: true })
  execFileSync('unzip', ['-q', join(downloads, FAUNA[bird].archive), '-d', into])
  return into
}

/** A texture re-encoded as WebP no larger than `edge`; true if any of it is cut out. */
async function shrunk(texture, edge) {
  const image = sharp(Buffer.from(texture.getImage()))
  const { channels, isOpaque } = await image.stats()
  const fitted = image.resize(edge, edge, { fit: 'inside', withoutEnlargement: true })
  const flat = channels < 4 || isOpaque
  texture.setImage(await (flat ? fitted.removeAlpha() : fitted).webp({ quality: 82 }).toBuffer())
  texture.setMimeType('image/webp')
  return !flat
}

/** Materials reduced to what the woodland lights: colour, relief, and a cut-out if needed. */
async function reskinned(document) {
  document.createExtension(EXTTextureWebP).setRequired(true)
  for (const material of document.getRoot().listMaterials()) {
    for (const extension of material.listExtensions()) extension.dispose()
    material.setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null)
    material.setMetallicFactor(0).setRoughnessFactor(0.8).setAlphaMode('OPAQUE')
    const colour = material.getBaseColorTexture()
    if (colour && (await shrunk(colour, COLOUR)))
      material.setAlphaMode('MASK').setAlphaCutoff(0.5).setDoubleSided(true)
    if (colour) material.setBaseColorFactor([1, 1, 1, 1])
    if (material.getNormalTexture()) await shrunk(material.getNormalTexture(), RELIEF)
  }
}

/** One primitive a material: the woodland draws each primitive as a mesh of its own. */
function gathered(document) {
  for (const mesh of document.getRoot().listMeshes()) {
    const parts = new Map()
    for (const primitive of mesh.listPrimitives()) {
      const material = primitive.getMaterial()
      parts.set(material, [...(parts.get(material) ?? []), primitive])
      mesh.removePrimitive(primitive)
    }
    for (const list of parts.values())
      mesh.addPrimitive(list.length > 1 ? joinPrimitives(list) : list[0])
  }
}

async function goose(dir, source) {
  const document = await converted(join(dir, source.model))
  const nodes = document.getRoot().listNodes()
  const armature = nodes.find((node) => node.getName() === source.armature)
  for (const name of [...source.keep, ...source.onward]) {
    const onward = source.onward.includes(name)
    const clip = await converted(join(dir, source.clips, `${name}.fbx`))
    const { missing, drift } = grafted(document, clip, name, {
      root: source.root,
      fixed: [source.armature],
      onward,
    })
    if (missing.length) throw new Error(`${name}: no bone named ${missing.join(', ')}`)
    // fauna.js moves the bird at this pace, or its feet would slide.
    if (onward) console.log(`${name}: ${((drift.travel * source.size) / drift.seconds).toFixed(2)} m/s`)
    else if (drift.travel > 0.01) throw new Error(`${name}: travels ${drift.travel.toFixed(2)} m`)
  }
  armature.setScale(armature.getScale().map((value) => (value / 100) * source.size))
  // Two of the feather materials come without their map, though their cards have
  // texture coordinates laid out on the feather sheet the others share: left bare they
  // are flat grey slivers glinting through the vanes.
  const materials = document.getRoot().listMaterials()
  const sheet = materials.find((material) => /_01$/.test(material.getName())).getBaseColorTexture()
  for (const material of materials)
    if (!material.getBaseColorTexture()) material.setBaseColorTexture(sheet)
  return document
}

async function robin(dir, source) {
  const document = await converted(join(dir, source.model))
  const root = document.getRoot()
  const skin = root.listSkins()[0]
  const body = root.listNodes().find((node) => node.getSkin())
  const joint = skin.listJoints().findIndex((node) => node.getName() === source.body)
  if (joint < 0) throw new Error(`robin: no joint named ${source.body}`)
  // Wings and legs follow no bone in the download; bound whole to the body's bone they
  // become part of the one skinned mesh, and move with it when the bird is placed.
  for (const node of root.listNodes().filter((node) => node.getMesh() && node !== body)) {
    for (const primitive of node.getMesh().listPrimitives()) {
      transformPrimitive(primitive, node.getWorldMatrix())
      const count = primitive.getAttribute('POSITION').getCount()
      const joints = new Uint16Array(count * 4)
      const weights = new Float32Array(count * 4)
      for (let i = 0; i < count; i++) {
        joints[i * 4] = joint
        weights[i * 4] = 1
      }
      const filled = (array) => document.createAccessor().setType('VEC4').setArray(array)
      primitive.setAttribute('JOINTS_0', filled(joints)).setAttribute('WEIGHTS_0', filled(weights))
      body.getMesh().addPrimitive(primitive)
    }
    node.setMesh(null)
  }
  return document
}

const BUILD = { goose, robin }
for (const bird of birds) {
  if (!FAUNA[bird]) throw new Error(`usage: woodland-fauna.mjs [${Object.keys(FAUNA).join('|')}]`)
  const document = await BUILD[bird](await unpacked(bird), FAUNA[bird])
  await reskinned(document)
  await document.transform(
    dedup(),
    weld(),
    gathered,
    // Baked at 30 frames a second; keys a straight line between neighbours gives are dropped.
    resample({ tolerance: 1e-4 }),
    prune(),
  )
  const out = new URL(`../../src/assets/woodland/${bird}.glb`, import.meta.url).pathname
  await new NodeIO().registerExtensions([EXTTextureWebP]).write(out, document)
  console.log(`${bird}: ${out}`)
}
