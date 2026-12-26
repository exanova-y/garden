// Metres in the live forest, with the framing used for each stop.
export const stops = [
  { x: -12, z: -10.5, yaw: 1.7, pitch: -0.12 },
  { x: -16, z: -10, yaw: 1.7, pitch: -0.12 },
  { x: -20, z: -9.5, yaw: 1.7, pitch: -0.15 },
  { x: -24, z: -9, yaw: 2.1, pitch: -0.2 },
  { x: -27, z: -7, yaw: 1.9, pitch: -0.26 },
  { x: -30, z: -4, yaw: 1.5, pitch: -0.4 },
]

export function trail(landing, status, show) {
  let index = 0
  let loading = false
  let last = 0
  const nav = document.createElement('nav')
  nav.className = 'woodland-trail'
  nav.setAttribute('aria-label', 'Lake trail')
  document.body.append(nav)

  function button(text, destination) {
    const link = document.createElement('button')
    link.type = 'button'
    link.textContent = text
    link.onclick = () => visit(destination())
    nav.append(link)
    return link
  }
  const grove = button('Grove', () => 0)
  const back = button('‹ Back', () => index - 1)
  const next = button('Next ›', () => index + 1)
  const lake = button('Lake', () => stops.length)

  function controls() {
    grove.hidden = index < 2
    back.hidden = !index
    next.textContent = index ? 'Next ›' : 'Walk ›'
    next.hidden = index >= stops.length - 1
    lake.hidden = index === stops.length
    nav.dataset.stop = index
  }
  controls()

  // Decode the entire next cube before replacing the previous one. A slow
  // connection or a missed request should never leave a hole while turning.
  async function visit(target) {
    if (loading || target === index || target < 0 || target > stops.length) return
    loading = true
    status.textContent = 'Loading view…'
    let cube = landing
    if (target) {
      const image = new Image()
      image.src = '/assets/woodland/panorama/trail/' + target + '.avif'
      try {
        await image.decode()
      } catch {
        status.textContent = 'View failed to load. Try again.'
        loading = false
        return
      }
      cube = landing.cloneNode(false)
      landing.querySelectorAll(':scope > div').forEach((face, i) => {
        const side = face.cloneNode(false)
        side.style.backgroundImage = 'url("' + image.src + '")'
        side.style.backgroundSize = '300% 200%'
        side.style.backgroundPosition = (i % 3) * 50 + '% ' + Math.floor(i / 3) * 100 + '%'
        cube.append(side)
      })
    }
    loading = false
    index = target
    last = performance.now()
    status.textContent = ''
    show(cube, stops[index - 1])
    controls()
  }

  return ({ code, repeat, lake } = {}) => {
    if (repeat && performance.now() - last < 550) return
    if (lake) return visit(stops.length)
    return visit(index + (code === 'KeyS' ? -1 : 1))
  }
}
