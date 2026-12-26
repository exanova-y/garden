// Run against pnpm start. Only the baker needs WebGL for these photographs.
import { chromium } from 'playwright-core'
import sharp from 'sharp'

async function photograph() {
  const THREE = await import('three')
  const { loadTrees, loadProps } = await import('/js/woodland/models.js')
  const { GLTFLoader } = await import('/js/vendor/three/GLTFLoader.js')
  const { cattails } = await import('/js/woodland/cattails.js')
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setSize(768, 768)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  const scene = new THREE.Scene()
  const sun = new THREE.DirectionalLight('#ffdfae', 4.5)
  sun.position.set(0.7, 0.62, 0.4)
  scene.add(sun, new THREE.HemisphereLight('#f6e8cf', '#a98256', 2.1))
  const pictures = []
  function take(group, width) {
    const lens = new THREE.OrthographicCamera(-width / 2, width / 2, 1, 0, 0.1, 12)
    lens.position.z = 5
    scene.add(group)
    renderer.render(scene, lens)
    pictures.push(renderer.domElement.toDataURL().split(',')[1])
    scene.remove(group)
  }
  function pose(parts, width, tint = '#ffffff') {
    const group = new THREE.Group()
    for (const { geometry, material } of parts) {
      const paint = new THREE.MeshStandardMaterial({
        color: material.color.clone().multiply(new THREE.Color(tint)), map: material.map,
        vertexColors: material.vertexColors, alphaTest: material.alphaTest, side: THREE.DoubleSide,
      })
      group.add(new THREE.Mesh(geometry, paint))
    }
    take(group, width)
  }
  for (const kind of ['pine', 'aspen', 'spruce', 'cedar', 'maple']) {
    const shapes = await loadTrees('/assets/woodland/' + kind + '.glb')
    pose(shapes[0].levels[0], 1)
  }
  const kit = await loadProps('/assets/woodland/understory.glb')
  pose(kit.tall[0].parts, 2, '#bc9958')
  pose(kit.turf[0].parts, 2, '#889646')
  pose(cattails()[2].parts, 1.5)
  const { scene: goose, animations } = await new GLTFLoader().loadAsync('/assets/woodland/goose.glb')
  const mixer = new THREE.AnimationMixer(goose)
  for (const name of ['Goose_Idle_02', 'Goose_Sit_Idle']) {
    mixer.stopAllAction()
    mixer.clipAction(animations.find(clip => clip.name === name)).play()
    mixer.update(1)
    for (let i = 0; i < 4; i++) {
      goose.rotation.y = i * Math.PI / 3
      take(goose, 1.5)
    }
  }
  return pictures
}

const browser = await chromium.launch({ args: ['--enable-gpu', '--use-angle=vulkan', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage()
  await page.route('**/cards.html', route => route.fulfill({
    contentType: 'text/html',
    body: '<script type="importmap">{"imports":{"three":"/js/vendor/three/three.module.js"}}</script>',
  }))
  await page.goto('http://localhost:3000/cards.html')
  const shots = await page.evaluate(photograph)
  const size = 512
  const layers = await Promise.all(shots.map(async (data, i) => ({
    input: await sharp(Buffer.from(data, 'base64')).resize(size).png().toBuffer(),
    top: (i >> 2) * size, left: (i % 4) * size,
  })))
  const create = { width: size * 4, height: size * 4, channels: 4, background: '#0000' }
  await sharp({ create }).composite(layers).webp({ quality: 85, alphaQuality: 75 })
    .toFile('src/assets/woodland/cards.webp')
} finally {
  await browser.close()
}
