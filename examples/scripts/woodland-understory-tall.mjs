// Tall grass for woodland-understory.mjs: Quixel Megascans "Tall Grass" (tall_grass_rbekp_high.zip
// in the downloads), three clumps at the archive's second level of detail.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import assimp from 'assimpjs'
import sharp from 'sharp'
import { bled } from './woodland-leaves.mjs'

const NAME = 'Tall_Grass_rbEkP_High_'
const OWN = 0.2 // share of its own hue kept: scanned in summer, it is tinted for fall where it is planted
const LIGHT = 190 // mean brightness, so that a tint shows

/** Its colour map cut out by its opacity, near grey: PNG bytes. */
async function pale(from, edge) {
  const read = (part) =>
    sharp(join(from, `${NAME}4K_${part}.jpg`)).resize(edge, edge).removeAlpha().toColourspace('srgb').raw().toBuffer()
  const [colour, cover] = await Promise.all([read('BaseColor'), read('Opacity')])
  const grey = (i) => (colour[3 * i] + 2 * colour[3 * i + 1] + colour[3 * i + 2]) / 4
  let [sum, count] = [0, 0]
  for (let i = 0; i < edge * edge; i++) if (cover[3 * i] > 200) [sum, count] = [sum + grey(i), count + 1]
  const lift = (LIGHT * count) / sum
  const data = Buffer.alloc(edge * edge * 4)
  for (let i = 0; i < edge * edge; i++) {
    for (let k = 0; k < 3; k++) data[4 * i + k] = Math.min(255, lift * (grey(i) + (colour[3 * i + k] - grey(i)) * OWN))
    data[4 * i + 3] = Math.min(255, cover[3 * i] * 1.3) // its stems are thin
  }
  return sharp(await bled(data, edge), { raw: { width: edge, height: edge, channels: 4 } }).png().toBuffer()
}

/** `{ image, plants }`: the map, and the clumps as soups in metres. */
export async function tallGrass(downloads, scratch, edge) {
  const from = join(scratch, 'tall_grass')
  if (!existsSync(from)) execFileSync('unzip', ['-q', join(downloads, 'tall_grass_rbekp_high.zip'), '-d', from])
  const converter = await assimp()
  const plants = []
  for (const kind of 'ABC') {
    const file = `${NAME}rbEkP_Var${kind}_LOD1.fbx`
    const list = new converter.FileList()
    list.AddFile(file, await readFile(join(from, file)))
    const result = converter.ConvertFileList(list, 'assjson')
    if (!result.IsSuccess()) throw new Error(`${file}: ${result.GetErrorCode()}`)
    const [mesh] = JSON.parse(new TextDecoder().decode(result.GetFile(0).GetContent())).meshes
    plants.push({
      position: Float32Array.from(mesh.vertices, (v) => v / 100), // centimetres
      uv: Float32Array.from(mesh.texturecoords[0], (v, i) => (i % 2 ? 1 - v : v)), // v runs up in FBX
      index: Uint32Array.from(mesh.faces.flat()),
    })
  }
  return { image: await pale(from, edge), plants }
}
