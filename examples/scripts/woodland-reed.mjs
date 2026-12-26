// Builds the lake's common reeds, src/assets/woodland/reed.glb:
//   node examples/scripts/woodland-reed.mjs [downloads folder] [scratch folder]
// from "Reed Plants Pack" by Nicholas-3D (reed_plants_pack.zip in the downloads; SOURCES.md):
// five single stems, gathered into clumps "reed|<n>", in metres, on one map. The stems' own
// 4096 px map is left out: a stem wears the ribbed middle of a leaf, so a clump is one draw.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { quantize } from '@gltf-transform/functions'
import sharp from 'sharp'
import { draw } from '../../src/js/woodland/stand.js'
import { bled } from './woodland-leaves.mjs'
import { joined, moved, normals, soups } from './woodland-understory-soup.mjs'

const [downloads = join(homedir(), 'Downloads'), scratch = join(tmpdir(), 'reed')] = process.argv.slice(2)
const EDGE = 1024 // pixels a side of the map
const CLUMPS = 4
const STEMS = 8 // in a clump
const RINGS = 6 // up a stem, and its sides: 50 triangles, from about 200. Thinned instead, it goes flat
const SIDES = 5
const [FOOT, TIP] = [0.006, 0.003] // radius of a stem, as shares of its height
const TALL = 2.1 // metres, the tallest stem; common reed reaches 2 to 4
const SPREAD = 0.34 // metres from a clump's middle to its outermost stem
const PLUMES = 0.565 // the seed heads lie right of this share of the map, the leaves left
const TAN = [1.08, 1, 0.9] // the seed heads were scanned green; by fall they are pale, and the sowing's tint warms them
// Middles of a green and of a yellowing leaf on the map: [left, right, top, bottom].
const RIBBED = [[0.262, 0.304, 0.08, 0.55], [0.482, 0.526, 0.1, 0.55]]

if (!existsSync(join(scratch, 'scene.gltf')))
  execFileSync('unzip', ['-q', join(downloads, 'reed_plants_pack.zip'), '-d', scratch])
const source = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(join(scratch, 'scene.gltf'))

/** Each plant as `{ stalk, leaves }`, foot at the origin, 1 tall. */
const plants = source.getRoot().listNodes().filter((node) => /^Reed_/.test(node.getName())).map((node) => {
  const parts = node.listChildren().flatMap(soups)
  const [stalk, leaves] = ['Plant_Bark', 'Reed_Leaves'].map((skin) => parts.find((part) => part.skin === skin))
  const feet = []
  let top = 0
  for (let i = 0; i < stalk.position.length; i += 3)
    if (stalk.position[i + 1] < 0.02) feet.push(stalk.position.subarray(i, i + 3))
  for (let i = 1; i < leaves.position.length; i += 3) top = Math.max(top, leaves.position[i])
  const [x, z] = [0, 2].map((k) => feet.reduce((sum, foot) => sum + foot[k], 0) / feet.length)
  const stand = (soup) => moved(soup, (p) => [(p[0] - x) / top, p[1] / top, (p[2] - z) / top])
  return { stalk: tube(stand(stalk).position), leaves: stand(leaves) }
})

/** A stalk's points as a tapering tube along the same line, its `uv` from 0 to 1 round it and up it. */
function tube(points) {
  const out = { position: [], uv: [], index: [] }
  let tip = 0
  for (let i = 1; i < points.length; i += 3) tip = Math.max(tip, points[i])
  for (let ring = 0; ring < RINGS; ring++) {
    const y = (tip * ring) / (RINGS - 1)
    // Its middle there: the points about that height, the nearest counting most.
    let [x, z, sum] = [0, 0, 0]
    for (let i = 0; i < points.length; i += 3) {
      const near = Math.exp(-(((points[i + 1] - y) / (0.06 * tip)) ** 2))
      ;[x, z, sum] = [x + near * points[i], z + near * points[i + 2], sum + near]
    }
    const radius = FOOT + (TIP - FOOT) * (y / tip)
    for (let side = 0; side <= SIDES; side++) {
      const angle = ((side % SIDES) / SIDES) * 2 * Math.PI
      const k = out.position.length / 3
      out.position.push(x / sum + radius * Math.cos(angle), y, z / sum + radius * Math.sin(angle))
      out.uv.push(side / SIDES, y)
      if (ring && side) out.index.push(k - SIDES - 2, k - 1, k, k - SIDES - 2, k, k - SIDES - 1)
    }
  }
  return { position: Float32Array.from(out.position), uv: Float32Array.from(out.uv), index: Uint32Array.from(out.index) }
}

/** A stalk wearing the part of the map within `[left, right, top, bottom]`. */
const ribbed = ({ position, uv, index }, [left, right, top, bottom]) =>
  ({ position, uv: uv.map((v, i) => (i % 2 ? bottom - (bottom - top) * v : left + (right - left) * v)), index })

function clump(n) {
  const parts = Array.from({ length: STEMS }, (_, i) => {
    const lot = (salt) => draw(n, i, 900 + salt)
    const { stalk, leaves } = plants[(i + n) % plants.length]
    const tall = TALL * (1 - 0.42 * lot(1) * Math.min(1, i))
    const [turn, way] = [lot(2) * 2 * Math.PI, i * 2.4 + lot(3)]
    const out = SPREAD * Math.sqrt(i / STEMS)
    // Outer stems lean away from the middle, more toward the tip.
    const lean = (0.04 + 0.16 * lot(4)) * tall * (out / SPREAD)
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)]
    return moved(joined([ribbed(stalk, RIBBED[lot(5) < 0.55 ? 0 : 1]), leaves]), ([x, y, z]) => {
      const far = out + lean * y * y
      return [tall * (x * cos + z * sin) + far * Math.cos(way), tall * y, tall * (z * cos - x * sin) + far * Math.sin(way)]
    })
  })
  return joined(parts)
}

async function map() {
  const data = await sharp(join(scratch, 'textures/Reed_Leaves_baseColor.png')).resize(EDGE, EDGE).ensureAlpha().raw().toBuffer()
  for (let i = 0; i < EDGE * EDGE; i++) {
    if (i % EDGE < PLUMES * EDGE) continue
    const grey = (data[4 * i] + data[4 * i + 1] + data[4 * i + 2]) / 3
    for (let k = 0; k < 3; k++) data[4 * i + k] = Math.min(255, 1.75 * grey * TAN[k])
  }
  return sharp(await bled(data, EDGE), { raw: { width: EDGE, height: EDGE, channels: 4 } })
    .webp({ quality: 84, alphaQuality: 90 }).toBuffer()
}

const document = new Document()
const buffer = document.createBuffer()
const scene = document.createScene('reed')
const texture = document.createTexture('reed').setImage(await map()).setMimeType('image/webp')
const material = document.createMaterial('reed').setBaseColorTexture(texture).setRoughnessFactor(1)
  .setMetallicFactor(0).setDoubleSided(true).setAlphaMode('MASK').setAlphaCutoff(0.5)
for (let n = 1; n <= CLUMPS; n++) {
  const soup = clump(n)
  const accessor = (array, type) => document.createAccessor().setArray(array).setType(type).setBuffer(buffer)
  const primitive = document.createPrimitive().setMaterial(material)
    .setAttribute('POSITION', accessor(soup.position, 'VEC3'))
    .setAttribute('NORMAL', accessor(normals(soup), 'VEC3'))
    .setAttribute('TEXCOORD_0', accessor(soup.uv, 'VEC2'))
    .setIndices(accessor(soup.index, 'SCALAR'))
  scene.addChild(document.createNode(`reed|${n}`).setMesh(document.createMesh(`reed|${n}`).addPrimitive(primitive)))
  console.log(`reed|${n}: ${soup.index.length / 3} triangles`)
}
await document.transform(quantize())
document.createExtension(EXTTextureWebP).setRequired(true)
const out = new URL('../../src/assets/woodland/reed.glb', import.meta.url).pathname
await new NodeIO().registerExtensions(ALL_EXTENSIONS).write(out, document)
console.log(out)
