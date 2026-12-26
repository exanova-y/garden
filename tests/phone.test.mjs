import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import sharp from 'sharp'
import { PerspectiveCamera, Raycaster, Triangle, Vector2, Vector3 } from 'three'
import grove from '../data/grove.js'
import { detail, direction, faces, faceSize, sheetAt, visibleFaces } from '../src/js/woodland/cube.js'
import { across, inView, size, tiles } from '../src/js/woodland/tiles.js'
import { stops } from '../src/js/woodland/trail.js'
import { startingView } from '../src/js/woodland/vantage.js'

const folder = new URL('../src/assets/woodland/panorama/', import.meta.url)
const sheets = JSON.parse(readFileSync(new URL('sheets.json', folder)))
const landing = sheets.filter((page) => ['tools', 'shelves'].includes(page.name))

test('laptop sources preserve the paper framing and all six square faces', async () => {
  const compact = new URL('compact/', folder)
  const print = await sharp(readFileSync(new URL('print.webp', compact))).metadata()
  assert.equal(print.width, 832)
  assert.equal(print.width / print.height, detail.width / detail.height)
  for (const { name } of faces) {
    const face = await sharp(readFileSync(new URL(name + '.avif', compact))).metadata()
    assert.deepEqual([face.width, face.height], [1792, 1792])
  }
})

test('the landing defers the far side of the cube and every turn loads all visible faces', () => {
  for (const aspect of [390 / 844, 16 / 9, 844 / 390]) {
    const first = visibleFaces(startingView({})(aspect), aspect)
    assert.deepEqual(first.map((f) => f.name), aspect < 1 ? ['south', 'up'] : ['south', 'up', 'east'])
    for (const pitch of [-Math.PI / 2, -0.8, 0, 0.57, Math.PI / 2]) {
      for (let yaw = 0; yaw < 2 * Math.PI; yaw += 0.37) {
        const view = { pitch, yaw }
        const visible = visibleFaces(view, aspect)
        for (const u of [-1, -0.5, 0, 0.5, 1]) for (const v of [-1, 0, 1]) {
          const ray = new Vector3(...direction(view, aspect * u, v, 2))
          const score = (face) => ray.dot(new Vector3(...direction(face, 0, 0, 1)))
          assert.equal(Math.max(...visible.map(score)), Math.max(...faces.map(score)))
        }
      }
    }
  }
})

test('the ground is a complete 4096 px square of independently decodable tiles', async () => {
  assert.equal(size, 4096)
  assert.equal(new Set(tiles.map((tile) => tile.file)).size, across ** 2)
  for (const tile of tiles) {
    const image = await sharp(readFileSync(new URL(tile.file, folder))).metadata()
    assert.equal(image.width, size / across)
    assert.equal(image.height, image.width)
  }
})

test('ground downloads skip the landing and cover downward rays after turns and rotations', () => {
  for (const aspect of [390 / 844, 844 / 390]) {
    assert.deepEqual(inView(startingView({})(aspect), aspect), [])
    for (const yaw of [0, 0.81, -1.7, 3.652]) {
      assert.deepEqual(inView({ yaw, pitch: 0 }, aspect), [])
      for (const pitch of [-0.6, -1.1, -Math.PI / 2]) {
        const view = { yaw, pitch }
        const visible = inView(view, aspect)
        if (aspect < 1) assert.ok(visible.length < tiles.length)
        for (let i = -10; i <= 10; i++) {
          for (let j = -10; j <= 10; j++) {
            const [x, y, z] = direction(view, aspect * i, j, 20)
            if (-y <= Math.max(Math.abs(x), Math.abs(z))) continue
            const cell = (v) => Math.floor((1 - v / y) * across / 2)
            assert.ok(visible.some(({ col, row }) => col === cell(x) && row === cell(z)))
          }
        }
      }
    }
  }
})

test('the phone reader has the current sheets and their Markdown content', () => {
  const papers = grove().piles.flatMap((pile) => pile.things).filter((item) => item.kind === 'paper')
  assert.equal(sheets.length, papers.length)
  const baked = new Map(sheets.map(({ name, html }) => [name, html]))
  for (const paper of papers)
    assert.ok(baked.get(paper.name) === paper.html, `Rebuild ${paper.name} with pnpm bake:woodland`)
})

test('the six panorama faces and foreground print match their display dimensions', async () => {
  assert.equal(faceSize, 3072)
  const print = await sharp(readFileSync(new URL('print.webp', folder))).metadata()
  assert.deepEqual([print.width, print.height], [detail.width, detail.height])
  const axes = new Set()
  for (const face of faces) {
    const image = await sharp(readFileSync(new URL(face.name + '.avif', folder))).metadata()
    assert.deepEqual([image.width, image.height], [faceSize, faceSize], face.name)
    axes.add(new Vector3(...direction(face, 0, 0, 1)).normalize().toArray().map(Math.round).join())
  }
  assert.equal(axes.size, 6)
})

test('each lake stop packs six square faces in one three by two image', async () => {
  for (const i of stops.keys()) {
    const path = new URL('trail/' + (i + 1) + '.avif', folder)
    const { width, height } = await sharp(readFileSync(path)).metadata()
    assert.equal(width / 3, height / 2)
    assert.equal(width % 3, 0)
  }
})

test('both landing sheets fit the sharp crop', () => {
  assert.equal(landing.length, 2)
  const lens = new PerspectiveCamera(detail.fov, 1)
  lens.rotation.set(detail.pitch, detail.yaw, 0, 'YXZ')
  lens.updateMatrixWorld()
  for (const sheet of landing) {
    for (const point of sheet.points) {
      const p = new Vector3().fromArray(point).project(lens)
      const x = (1 + p.x) * detail.size / 2 - detail.left
      const y = (1 - p.y) * detail.size / 2 - detail.top
      assert.ok(x > 0 && x < detail.width && y > 0 && y < detail.height, sheet.name)
    }
  }
})

test('phone rays match the live camera after resizing and turning', () => {
  for (const [w, h] of [[390, 844], [844, 390]]) {
    for (const view of [startingView({})(w / h), { yaw: -0.3, pitch: -1.1 }]) {
      const camera = new PerspectiveCamera(60, w / h)
      camera.rotation.set(view.pitch, view.yaw, 0, 'YXZ')
      camera.updateMatrixWorld()
      for (const [x, y] of [[0, 0], [0.4, -0.7], [-1, 1]]) {
        const live = new Raycaster()
        live.setFromCamera(new Vector2(x, y), camera)
        const ray = new Vector3(...direction(view, x * w / 2, -y * h / 2, h)).normalize()
        assert.ok(ray.distanceTo(live.ray.direction) < 1e-10)
      }
    }
  }
})

// Project a word's centre through the actual triangles of the curved paper.
function through(sheet, x, y) {
  const { indices, points } = sheet
  for (let i = 0; i < indices.length; i += 3) {
    const corners = indices.slice(i, i + 3).map((n) => points[n])
    const uv = new Triangle(...corners.map((p) => new Vector3(p[3], p[4], 0)))
    const point = new Vector3(x, y, 0)
    if (!uv.containsPoint(point)) continue
    const weights = uv.getBarycoord(point, new Vector3()).toArray()
    const ray = new Vector3()
    corners.forEach((p, j) => ray.addScaledVector(new Vector3().fromArray(p), weights[j]))
    return ray.toArray()
  }
  assert.fail('No paper under the printed word')
}

test('titles open sheets and each printed link on the landing resolves to its URL', () => {
  for (const sheet of landing) {
    const title = sheetAt(sheets, through(sheet, 0.18, 0.1))
    assert.equal(title.sheet, sheet)
    assert.equal(title.href, undefined)
    assert.ok(sheet.links.length)
    for (const { left, right, top, bottom, href } of sheet.links) {
      const ray = through(sheet, (left + right) / 2, (top + bottom) / 2)
      assert.equal(sheetAt(sheets, ray)?.href, href)
    }
  }
  assert.equal(sheetAt(sheets, [0, 1, 0]), null)
})
