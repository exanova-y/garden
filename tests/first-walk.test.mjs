import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import FirstWalk from '../src/first-walk.11ty.js'
import { FIRST, decoderURL, packedURL, treeFile } from '../src/js/woodland/first.js'

const build = new FirstWalk()

// Meshopt can rotate a triangle's three indices without changing its winding.
function sameTriangles(a, b) {
  assert.equal(a.length, b.length)
  for (let i = 0; i < a.length; i += 3) {
    const shift = a[i] === b[i] ? 0 : a[i + 1] === b[i] ? 1 : 2
    for (let j = 0; j < 3; j++) assert.equal(a[i + (j + shift) % 3], b[i + j])
  }
}

test('the first walk packs only the landing trees and their decoder', async () => {
  const { files, permalink } = await build.data()
  assert.deepEqual(files.map((file) => permalink({ file })), [
    packedURL(treeFile('pine')), packedURL(treeFile('aspen')), decoderURL,
  ])
})

for (const name of FIRST) {
  test(`packed ${name} preserves both detail levels, triangles, attributes and maps`, async () => {
    await MeshoptDecoder.ready
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
      .registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
    const file = treeFile(name)
    const original = await readFile('src' + file)
    const packed = await build.render({ file })
    assert.ok(packed.length < original.length)
    const a = (await io.readBinary(original)).getRoot()
    const b = (await io.readBinary(gunzipSync(packed))).getRoot()
    const nodes = (root) => root.listNodes().map((node) => [node.getName(), node.getMatrix()])
    assert.deepEqual(nodes(b), nodes(a))
    const maps = (root) => root.listTextures().map((texture) => texture.getImage())
    assert.deepEqual(maps(b), maps(a))
    const parts = (root) => root.listMeshes().flatMap((mesh) => mesh.listPrimitives())
    const decoded = parts(b)
    assert.equal(decoded.length, parts(a).length)
    for (const [i, part] of parts(a).entries()) {
      sameTriangles(part.getIndices().getArray(), decoded[i].getIndices().getArray())
      for (const key of part.listSemantics())
        assert.deepEqual(decoded[i].getAttribute(key).getArray(), part.getAttribute(key).getArray())
    }
  })
}
