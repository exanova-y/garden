// A visitor can turn in any direction from the landing. CSS supplies the lens,
// so the browser can keep the six images on the compositor between gestures.
import { read } from '../grove/reader.js'
import { detail, direction, faces, faceSize, focal, sheetAt, visibleFaces } from './cube.js'
import { DRAG, MAX_PITCH, PAN, TAP } from './controls.js'
import { breathe, exploration } from './enter.js?v=2'
import { groundTiles } from './tiles.js'
import { trail } from './trail.js'
import { startingView } from './vantage.js'

const base = '/assets/woodland/panorama/'
const phone = matchMedia('(pointer: coarse)').matches
const lake = new URLSearchParams(location.search).has('lake')
document.documentElement.dataset.graphics = 'panorama'
const pan = phone ? -PAN : -DRAG
const start = startingView(Object.fromEntries(
  [...new URLSearchParams(location.search)].map(([key, value]) => [key, Number(value)]),
))
const canvas = document.querySelector('canvas')
const viewport = document.createElement('div')
viewport.className = 'woodland-view'
viewport.setAttribute('aria-label', canvas.getAttribute('aria-label'))
viewport.setAttribute('role', 'img')
const cube = document.createElement('div')
cube.className = 'woodland-cube'
cube.style.setProperty('--radius', faceSize / 2 + 'px')
viewport.append(cube)
let active = cube
canvas.inert = true
canvas.after(viewport)

let view
let turned = false
let drag = null
let sheets = []
let sharpen
let retired = false
let focused = false
const prints = new Map()
function develop() {
  if (active !== cube || !prints.size) return []
  const visible = visibleFaces(view, viewport.clientWidth / viewport.clientHeight)
  return visible.filter((face) => prints.has(face)).map((face) => {
    const load = prints.get(face)
    prints.delete(face)
    return load()
  })
}
function turn() {
  const f = focal(viewport.clientHeight)
  if (focused && prints.size) Promise.allSettled(develop())
  if (active === cube) sharpen?.(view, viewport.clientWidth / viewport.clientHeight)
  viewport.style.perspective = f + 'px'
  active.style.transform = 'translateZ(' + f + 'px) rotateX(' + view.pitch + 'rad) rotateY(' + -view.yaw + 'rad)'
}
function fit() {
  if (!turned) view = start(viewport.clientWidth / viewport.clientHeight)
  turn()
}
fit()
const observer = new ResizeObserver(fit)
observer.observe(viewport)
function rotate(dx, dy) {
  turned = true
  view.yaw += dx
  const limit = phone ? Math.PI / 2 : MAX_PITCH
  view.pitch = Math.min(limit, Math.max(-limit, view.pitch + dy))
  turn()
}

const explore = exploration(canvas, viewport, {
  panorama: phone || lake,
  fallback: (status) => trail(cube, status, (next, stop) => {
    active.replaceWith(next)
    active = next
    turned = Boolean(stop)
    view = { ...stop }
    document.documentElement.dataset.graphics = stop ? 'trail' : 'panorama'
    if (!stop) prepare()
    fit()
  }),
  look: () => view,
  turn: rotate,
  busy: () => Boolean(drag),
  dispose() {
    retired = true
    observer.disconnect()
    cube.replaceChildren()
    viewport.remove()
    sheets = []
    prints.clear()
  },
})

function select(event, hover = false) {
  const box = viewport.getBoundingClientRect()
  const ray = direction(view, event.clientX - box.left - box.width / 2,
    event.clientY - box.top - box.height / 2, box.height)
  const hit = active === cube && sheetAt(sheets, ray)
  if (hover) {
    viewport.style.cursor = hit ? 'pointer' : ''
    return
  }
  if (hit?.href) open(hit.href, '_blank', 'noopener')
  else if (hit) read(hit.sheet)
  // From the landing the near bank reaches 8.3% above horizontal toward +z.
  // Leave the exact terrain query to the walker so the panorama needs no height map.
  else if (ray[1] < 0.085 * Math.hypot(ray[0], ray[2])) explore.walk(ray)
}

viewport.addEventListener('pointerdown', (event) => {
  // Leave a two-finger pinch to the browser.
  if (!event.isPrimary) {
    drag = null
    return
  }
  viewport.setPointerCapture(event.pointerId)
  drag = { x: event.clientX, y: event.clientY, moved: false }
})
viewport.addEventListener('pointermove', (event) => {
  if (!drag && !phone) return select(event, true)
  if (!drag || !event.isPrimary) return
  const dx = event.clientX - drag.x
  const dy = event.clientY - drag.y
  if (!drag.moved && Math.hypot(dx, dy) < TAP) return
  drag.moved = true
  rotate(dx * pan, dy * pan)
  drag.x = event.clientX
  drag.y = event.clientY
})
viewport.addEventListener('pointerup', (event) => {
  if (drag && !drag.moved && event.isPrimary) select(event)
  drag = null
  explore.enter()
})
viewport.addEventListener('pointercancel', () => {
  drag = null
  explore.enter()
})

const orient = ({ yaw, pitch }) => `rotateY(${yaw}rad) rotateX(${-pitch}rad)`

// Bring the original print just inside the cube along the same rays. A soft rim
// blends the crop into the lower-resolution background as the visitor turns.
async function focus() {
  const { size, left, top } = detail
  const image = new Image()
  image.alt = ''
  image.className = 'woodland-print'
  // Source selection changes texel density only. Keep the same projected paper bounds.
  image.width = detail.width
  image.height = detail.height
  image.style.left = left - size / 2 + 'px'
  image.style.top = top - size / 2 + 'px'
  image.style.transformOrigin = `${size / 2 - left}px ${size / 2 - top}px`
  image.style.transform = `${orient(detail)} scale3d(.4,.4,.4) translateZ(${-focal(size)}px)`
  const preload = document.getElementById('print-preload')
  image.sizes = preload.imageSizes
  image.srcset = preload.imageSrcset
  image.src = preload.href
  await image.decode()
  if (!retired) cube.append(image)
}

// A small strip covers a quick turn before all six full-size faces arrive.
faces.forEach((lens, i) => {
  const { name, pitch, yaw } = lens
  const face = document.createElement('div')
  face.style.transform = orient({ pitch, yaw }) + ' translateZ(calc(-1 * var(--radius)))'
  face.style.backgroundPosition = 'center ' + (i * 100 / (faces.length - 1)) + '%'
  cube.append(face)
  if (phone && name === 'down') {
    sharpen = groundTiles(face, base)
    sharpen(view, viewport.clientWidth / viewport.clientHeight)
  }
  prints.set(lens, async () => {
    const image = new Image()
    image.alt = ''
    image.sizes = '(pointer: coarse) 3072px, 150vh'
    image.srcset = base + 'compact/' + name + '.avif 1792w, ' + base + name + '.avif 3072w'
    image.src = base + name + '.avif'
    await image.decode()
    if (!retired) face.prepend(image)
  })
})
let papers
function prepare() {
  return papers ??= Promise.allSettled([
    fetch(base + 'sheets.json').then((response) => response.json())
      .then((data) => { if (!retired) sheets = data }),
    focus(),
  ])
}
if (lake) await explore.lake()
// Give the readable sheets the full connection before fetching the forest.
if (active === cube) await prepare()
if (!retired && canvas.inert) breathe(() => ({ ...view, y: 0 }))
focused = true
await Promise.allSettled(develop())
if (!retired) {
  document.documentElement.dataset.woodland = 'drawn'
  explore.upgrade()
}
