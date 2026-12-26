// Shared by the site build, the panorama and the live forest.
export const FIRST = ['pine', 'aspen']
export const treeFile = (kind) => '/assets/woodland/' + kind + '.glb'
export const decoderURL = '/js/vendor/meshopt.js'
export const packedURL = (url) => url + '.gz'
const pending = new Map()

async function unpack(url) {
  const response = await fetch(packedURL(url))
  if (!response.ok) throw new Error('HTTP ' + response.status)
  // A host can send the .gz as a file or apply gzip again in transit. After the
  // browser decodes the transport, only a remaining gzip stream needs inflating.
  let body = response.body
  if (response.headers.get('content-encoding') === 'gzip') {
    const bytes = await response.arrayBuffer()
    if (new DataView(bytes).getUint16(0) !== 0x1f8b) return bytes
    body = new Response(bytes).body
  }
  return new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

// Download and inflate alongside Three.js. Keep the decoder out of the opening panorama.
export function startTrees() {
  if (pending.size || typeof DecompressionStream === 'undefined' || typeof WebAssembly === 'undefined') return
  const decoder = import(decoderURL).then(async ({ MeshoptDecoder }) => {
    await MeshoptDecoder.ready
    return MeshoptDecoder
  })
  for (const name of FIRST) {
    const url = treeFile(name)
    // The network can fail before Three.js is ready to consume either promise.
    pending.set(url, Promise.all([unpack(url), decoder]).catch((error) => {
      console.warn('Cannot unpack tree', url, error)
      return null
    }))
  }
}

export async function readTree(loader, url) {
  const request = pending.get(url)
  if (!request) return loader.loadAsync(url)
  pending.delete(url)
  const packed = await request
  if (!packed) return loader.loadAsync(url)
  const [bytes, decoder] = packed
  try {
    return await loader.setMeshoptDecoder(decoder).parseAsync(bytes, url.slice(0, url.lastIndexOf('/') + 1))
  } catch (error) {
    console.warn('Cannot decode packed tree', url, error)
    return loader.loadAsync(url)
  }
}
