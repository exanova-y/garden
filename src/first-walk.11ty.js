// Generate alongside the original GLBs, including in isolated panorama builds.
const { readFile } = require('node:fs/promises')
const { gzipSync } = require('node:zlib')

module.exports = class {
  async data() {
    const { FIRST, treeFile, decoderURL, packedURL } = await import('./js/woodland/first.js')
    return {
      files: [...FIRST.map(treeFile), decoderURL],
      pagination: { data: 'files', size: 1, alias: 'file' },
      permalink: ({ file }) => file === decoderURL ? file : packedURL(file),
      eleventyExcludeFromCollections: true,
    }
  }

  async render({ file }) {
    if (file.endsWith('.js')) {
      const code = await readFile(require.resolve('meshoptimizer/decoder'), 'utf8')
      const license = await readFile('node_modules/meshoptimizer/LICENSE.md', 'utf8')
      return '/*\n' + license + '*/\n' + code
    }
    const { NodeIO } = await import('@gltf-transform/core')
    const { ALL_EXTENSIONS, EXTMeshoptCompression } = await import('@gltf-transform/extensions')
    const { MeshoptEncoder } = await import('meshoptimizer')
    await MeshoptEncoder.ready
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
      .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
    const model = await io.read('src' + file)
    // Already quantized by woodland-models.mjs. Keep the vertex order and all textures.
    model.createExtension(EXTMeshoptCompression).setRequired(true)
    return gzipSync(await io.writeBinary(model), { level: 9 })
  }
}
