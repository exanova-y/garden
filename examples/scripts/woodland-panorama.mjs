// pnpm bake:woodland. Photograph an isolated build so a running dev server and
// its auto-reload cannot interrupt the exposure as each new image is written.
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import { chromium } from 'playwright-core'
import sharp from 'sharp'
import { stops } from '../../src/js/woodland/trail.js'
import { compact } from './woodland-compact.mjs'
import { detail, faces, faceSize } from '../../src/js/woodland/cube.js'
import { size, across, tiles } from '../../src/js/woodland/tiles.js'

const output = 'src/assets/woodland/panorama'
const temp = await mkdtemp(join(tmpdir(), 'woodland-'))
const site = join(temp, 'site')

// Keep the actual triangles of the curled sheets. Points are relative to the
// fixed eye, with print coordinates measured from the top left.
function measure() {
  const { camera, piles } = window.forest
  const pages = []
  piles.updateMatrixWorld(true)
  piles.traverse((mesh) => {
    const { item, links } = mesh.userData
    if (!item) return
    const { position, uv } = mesh.geometry.attributes
    const points = []
    for (let i = 0; i < position.count; i++) {
      const p = camera.position.clone().fromBufferAttribute(position, i)
      p.applyMatrix4(mesh.matrixWorld).sub(camera.position)
      points.push([...p.toArray(), uv.getX(i), 1 - uv.getY(i)])
    }
    pages.push({ name: item.name, html: item.html, points, indices: [...mesh.geometry.index.array], links })
  })
  return pages
}

function photograph({ yaw, pitch, size, fov = 90, left = 0, top = 0, width = size, height = size }) {
  const { renderer, draw, camera } = window.forest
  // Render past every edge so the Gaussian sees branches on the next face.
  const border = Math.ceil(size * 0.04)
  const padded = size + 2 * border
  const lens = camera.clone()
  lens.aspect = 1
  lens.fov = Math.atan(Math.tan(fov * Math.PI / 360) * padded / size) * 360 / Math.PI
  lens.rotation.set(pitch, yaw, 0, 'YXZ')
  lens.updateProjectionMatrix()
  renderer.setPixelRatio(1)
  renderer.setSize(padded, padded, false)
  draw(lens)
  // Read immediately. WebGL is free to discard the canvas after this task.
  const crop = document.createElement('canvas')
  crop.width = width
  crop.height = height
  crop.getContext('2d').drawImage(renderer.domElement, -border - left, -border - top)
  return crop.toDataURL('image/png').split(',')[1]
}

// Draw the geometry once at native resolution. Splitting this exposure after
// shading keeps shadows and ambient occlusion continuous across tile edges.
async function ground(data) {
  const edge = size / across
  for (const { col, row, file } of tiles) {
    await sharp(data).extract({ left: col * edge, top: row * edge, width: edge, height: edge })
      .webp({ quality: 84 }).toFile(join(temp, file))
  }
}

async function viewpoint(browser, query) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().startsWith('Missing ')) errors.push(m.text())
  })
  // Serve only this build, without opening a port or contacting any external host.
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    const path = resolve(site, '.' + decodeURIComponent(url.pathname))
    if (url.origin !== 'http://localhost' || !path.startsWith(site + sep)) return route.abort()
    try {
      await route.fulfill({ path })
    } catch (error) {
      errors.push(error.message)
      await route.abort()
    }
  })
  await page.goto('http://localhost/index.html?' + new URLSearchParams(query))
  await page.evaluate(async () => {
    const forest = await import('/js/woodland/scene.js')
    await Promise.all([forest.contents, forest.residents, document.fonts.ready])
    window.forest = forest
  })
  await page.waitForLoadState('networkidle')
  await page.waitForFunction(() => document.documentElement.dataset.woodland === 'drawn')
  if (errors.length) throw new Error(errors.join('\n'))
  return { page, errors }
}

async function trail(browser) {
  const size = 1024
  const files = []
  for (const [index, stop] of stops.entries()) {
    const { page, errors } = await viewpoint(browser, { ...stop, wind: 0 })
    const layers = []
    for (const [i, face] of faces.entries()) {
      const input = Buffer.from(await page.evaluate(photograph, { ...face, size }), 'base64')
      layers.push({ input, left: (i % 3) * size, top: Math.floor(i / 3) * size })
    }
    await page.close()
    if (errors.length) throw new Error(errors.join('\n'))
    const file = (index + 1) + '.avif'
    const create = { width: 3 * size, height: 2 * size, channels: 3, background: 'black' }
    const image = await sharp({ create }).composite(layers)
      .avif({ quality: 49, effort: 4, chromaSubsampling: '4:2:0' }).toFile(join(temp, file))
    console.log(file, image.size, 'bytes')
    files.push(file)
  }
  await mkdir(join(output, 'trail'), { recursive: true })
  for (const file of files) await copyFile(join(temp, file), join(output, 'trail', file))
}

async function bake(browser) {
  const { page, errors } = await viewpoint(browser, { live: 1 })
  const pages = await page.evaluate(measure)
  if (!['tools', 'shelves'].every((name) => pages.some((p) => p.name === name)))
    throw new Error('Missing landing sheets')
  const json = JSON.stringify(pages, (_, v) => typeof v === 'number' ? +v.toFixed(7) : v)
  await writeFile(join(temp, 'sheets.json'), json)
  console.log(pages.length, 'sheets with', pages.flatMap((p) => p.links).length, 'links')
  const capture = async (view) => Buffer.from(await page.evaluate(photograph, view), 'base64')
  await sharp(await capture(detail)).webp({ quality: 90 }).toFile(join(temp, 'print.webp'))
  for (const face of faces) {
    const down = face.name === 'down'
    const data = await capture({ ...face, size: down ? size : faceSize })
    if (down) await ground(data)
    // These faces share the first download with the sharp foreground print.
    const quality = ['south', 'up', 'east'].includes(face.name) ? 43 : 48
    const image = await sharp(data).resize(faceSize)
      .avif({ quality, effort: 4, chromaSubsampling: '4:2:0' })
      .toFile(join(temp, face.name + '.avif'))
    console.log(face.name, image.width, image.size, 'bytes')
  }
  // One tiny fallback for every direction while the detailed faces stream in.
  const side = 128
  const strips = await Promise.all(faces.map(async ({ name }, i) => ({
    input: await sharp(join(temp, name + '.avif')).resize(side).png().toBuffer(),
    top: i * side, left: 0,
  })))
  await sharp({ create: { width: side, height: side * faces.length, channels: 3, background: 'black' } })
    .composite(strips).jpeg({ quality: 72 }).toFile(join(temp, 'preview.jpg'))
  if (errors.length) throw new Error(errors.join('\n'))
  await mkdir(output, { recursive: true })
  for (const file of ['sheets.json', 'preview.jpg', 'print.webp', ...tiles.map((t) => t.file), ...faces.map((face) => face.name + '.avif')])
    await copyFile(join(temp, file), join(output, file))
  await compact(output)
}

try {
  execFileSync('pnpm', ['exec', 'eleventy', '--quiet', '--output=' + site], { stdio: 'inherit' })
  const browser = await chromium.launch({ args: ['--enable-gpu', '--use-angle=vulkan', '--ignore-gpu-blocklist'] })
  try {
    if (process.argv.includes('--trail')) await trail(browser)
    else await bake(browser)
  } finally {
    await browser.close()
  }
} finally {
  await rm(temp, { recursive: true, force: true })
}
