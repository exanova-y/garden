// Derive the smaller landing from the same exposures, including the bloom at face edges.
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { faces } from '../../src/js/woodland/cube.js'

export async function compact(folder) {
  const destination = join(folder, 'compact')
  await mkdir(destination, { recursive: true })
  await sharp(join(folder, 'print.webp')).resize(832)
    .webp({ quality: 84 }).toFile(join(destination, 'print.webp'))
  for (const { name } of faces) {
    const file = name + '.avif'
    await sharp(join(folder, file)).resize(1792)
      .avif({ quality: 48, effort: 4, chromaSubsampling: '4:2:0' }).toFile(join(destination, file))
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href)
  await compact('src/assets/woodland/panorama')
