// Reads a bird's model and its animation clips for woodland-fauna.mjs: an FBX through
// assimp into a glTF document, and a clip that lives in a file of its own (the same
// skeleton, no mesh) grafted onto the model's bones by name.
import { readFile } from 'node:fs/promises'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import assimp from 'assimpjs'

let converter
/** A glTF or FBX file as a document, with the images an FBX embeds. */
export async function converted(file) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  if (file.endsWith('.gltf')) return io.read(file)
  converter ??= await assimp()
  const list = new converter.FileList()
  list.AddFile('model.fbx', new Uint8Array(await readFile(file)))
  const result = converter.ConvertFileList(list, 'glb2')
  if (!result.IsSuccess()) throw new Error(`${file}: ${result.GetErrorCode()}`)
  // A binary glTF is a 12-byte header, then the JSON and the buffer, each behind 8 bytes
  // of length and type. Read by hand to mend what the library refuses: assimp leaves the
  // embedded images without a type, and names extensions it never uses.
  const glb = Buffer.from(result.GetFile(0).GetContent())
  const length = glb.readUInt32LE(12)
  const json = JSON.parse(glb.subarray(20, 20 + length).toString('utf8'))
  const bin = glb.subarray(28 + length)
  json.buffers[0].uri = 'model.bin'
  delete json.extensionsUsed
  delete json.extensionsRequired
  for (const image of json.images ?? []) {
    const { byteOffset = 0 } = json.bufferViews[image.bufferView]
    image.mimeType = bin[byteOffset] === 0x89 ? 'image/png' : 'image/jpeg'
  }
  return io.readJSON({ json, resources: { 'model.bin': bin } })
}

const REST = { translation: 'getTranslation', rotation: 'getRotation', scale: 'getScale' }

/**
 * Copies a clip document's one animation into `document` as `name`, each channel onto
 * the bone of the same name. `root` is the bone that carries root motion, in a frame
 * whose x and y are the ground: the clip is centred on the origin there and what it
 * travels is reported, so a bird that idles stays where it is put. The few centimetres its
 * weight shifts over planted feet are kept; without them the feet would slide. With `onward`,
 * a clip that walks is made to walk on the spot: its even progress is taken out. `fixed` bones
 * (the armature, which only converts units and axes) take no channel. Returns the
 * names of bones the model lacks; there should be none.
 */
export function grafted(document, clip, name, { root, fixed = [], onward = false }) {
  const bones = new Map(document.getRoot().listNodes().map((node) => [node.getName(), node]))
  const buffer = document.getRoot().listBuffers()[0]
  const animation = document.createAnimation(name)
  const missing = new Set()
  const drift = { sway: 0, travel: 0, seconds: 0 }
  for (const channel of clip.getRoot().listAnimations()[0].listChannels()) {
    const bone = channel.getTargetNode().getName()
    const path = channel.getTargetPath()
    const node = bones.get(bone)
    if (!node) missing.add(bone)
    if (!node || fixed.includes(bone)) continue
    const sampler = channel.getSampler()
    const times = Float32Array.from(sampler.getInput().getArray())
    const values = Float32Array.from(sampler.getOutput().getArray())
    const size = values.length / times.length
    const start = times[0]
    for (let i = 0; i < times.length; i++) times[i] -= start
    if (bone === root && path === 'translation') {
      const last = values.length - size
      drift.travel = Math.hypot(values[last] - values[0], values[last + 1] - values[1])
      drift.seconds = times[times.length - 1]
      if (onward) {
        const gone = [0, 1].map((k) => values[last + k] - values[k])
        for (let i = 0; i < values.length; i++)
          if (i % size < 2) values[i] -= (gone[i % size] * times[Math.floor(i / size)]) / drift.seconds
      }
      const mean = [0, 1].map(
        (k) => values.reduce((sum, v, i) => sum + (i % size === k ? v : 0), 0) / times.length,
      )
      for (let i = 0; i < values.length; i += size) {
        values[i] -= mean[0]
        values[i + 1] -= mean[1]
        drift.sway = Math.max(drift.sway, Math.hypot(values[i], values[i + 1]))
      }
    } else if (path !== 'rotation') {
      // A bone's length and scale do not change: a channel that only repeats the
      // model's own value is a track the mixer would blend for nothing.
      const rest = node[REST[path]]()
      if (values.every((value, i) => Math.abs(value - rest[i % size]) < 1e-4)) continue
    }
    const input = document.createAccessor().setArray(times).setBuffer(buffer)
    const output = document
      .createAccessor()
      .setType(size === 4 ? 'VEC4' : 'VEC3')
      .setArray(values)
      .setBuffer(buffer)
    const copy = document
      .createAnimationSampler()
      .setInput(input)
      .setOutput(output)
      .setInterpolation(sampler.getInterpolation())
    animation.addSampler(copy)
    animation.addChannel(
      document.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(copy),
    )
  }
  return { missing: [...missing], drift }
}
