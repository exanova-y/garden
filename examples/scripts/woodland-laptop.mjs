// Run against pnpm start. Check actual pixels because a decoded cube face can
// disappear when Chromium composites intersecting CSS planes in software.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import sharp from 'sharp'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--disable-gpu', '--disable-webgl'],
})
const url = process.argv[2] || 'http://localhost:3000/'
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => {
    window.paints = 0
    const clear = CanvasRenderingContext2D.prototype.clearRect
    CanvasRenderingContext2D.prototype.clearRect = function (...args) {
      if (this.canvas.classList.contains('woodland-air')) window.paints++
      clear.apply(this, args)
    }
  })
  await page.goto(url)
  await page.waitForFunction(() => document.documentElement.dataset.woodland === 'drawn')
  assert.equal(await page.evaluate(() => document.documentElement.dataset.graphics), 'panorama')
  const sources = await page.evaluate(() => performance.getEntriesByType('resource').map(e => e.name))
  assert.equal(sources.filter(s => s.endsWith('/compact/print.webp')).length, 1)
  assert.equal(sources.filter(s => s.includes('/compact/') && s.endsWith('.avif')).length, 3)
  assert.ok(!sources.some(s => /cards.webp|surface.avif|\.glb|\/three\/|\/scene\.js/.test(s)))

  // A title opens the sheet without following an external link.
  await page.mouse.click(749, 338)
  await page.waitForSelector('dialog[open]', { timeout: 3000 })
  await page.waitForTimeout(200)
  const stopped = await page.evaluate(() => window.paints)
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate(() => window.paints), stopped)
  await page.keyboard.press('Escape')
  await page.waitForFunction(n => window.paints > n, stopped)

  const walk = () => page.waitForFunction(() => !document.querySelector('.woodland-view'))
  const position = () => page.evaluate(async () => {
    const { camera } = await import('/js/woodland/software.js')
    return camera.position.toArray()
  })
  await page.keyboard.press('w')
  await walk()
  assert.equal(await page.evaluate(() => document.documentElement.dataset.graphics), 'software')
  const start = await position()
  assert.ok(Math.abs(start[0] + 8.76) < 0.12 && Math.abs(start[2] + 11.49) < 0.12)
  await page.mouse.click(749, 338)
  await page.waitForSelector('dialog[open]', { timeout: 3000 })
  await page.keyboard.press('Escape')
  await page.keyboard.down('d')
  await page.waitForTimeout(220)
  await page.keyboard.up('d')
  const right = await position()
  assert.ok(right[0] < start[0] && right[2] > start[2], 'sidestep follows camera heading')
  await page.keyboard.down('a')
  await page.waitForTimeout(120)
  await page.keyboard.up('a')
  assert.ok((await position())[0] > right[0])
  const feet = await position()
  await page.keyboard.press('Space')
  await page.waitForTimeout(175)
  assert.ok((await position())[1] > feet[1] + 0.2, 'jump rises above the ground')
  await page.goto(url + '?lake=1')
  await page.waitForFunction(() => document.documentElement.dataset.woodland === 'drawn')
  const direct = await page.evaluate(() => performance.getEntriesByType('resource').map(e => e.name))
  assert.deepEqual(direct.filter(s => s.endsWith('.avif')).map(s => s.split('/').pop()), ['lake.avif'])
  assert.ok(!direct.some(s => /print.webp|sheets.json|\.glb/.test(s)))

  await page.keyboard.down('w')
  await walk()
  const first = await position()
  await page.waitForTimeout(150)
  await page.keyboard.up('w')
  assert.ok(first[0] < -30 && first[0] > -34)
  assert.ok((await position())[0] < first[0], 'held W keeps walking toward the lake')
  assert.equal(await page.locator('.woodland-trail').count(), 0)

  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true,
  })
  phone.on('pageerror', error => errors.push(error.message))
  await phone.goto(url + '?lake=1')
  await phone.waitForFunction(() => document.documentElement.dataset.woodland === 'drawn')
  await phone.touchscreen.tap(195, 710)
  await phone.waitForFunction(() => !document.querySelector('.woodland-view'))
  await phone.waitForFunction(async () => {
    const { camera } = await import('/js/woodland/software.js')
    return camera.position.x < -30.5
  })
  await phone.close()

  for (const yaw of [3.652, 0, 1.3, 2.9, 4.54, 5.3]) {
    await page.goto(url + '?yaw=' + yaw)
    await page.waitForFunction(() => document.documentElement.dataset.woodland === 'drawn')
    const pixels = await sharp(await page.screenshot()).resize(260).raw().toBuffer()
    let blank = 0
    for (let i = 0; i < pixels.length; i += 3) {
      if (pixels[i] === 232 && pixels[i + 1] === 220 && pixels[i + 2] === 198) blank++
    }
    assert.ok(blank < 100, 'Missing forest at yaw ' + yaw)
  }
  assert.deepEqual(errors, [])
  console.log('Software rendering passed. Continuous walking, direct lake link, reading, idle suspension and six angles verified.')
} finally {
  await browser.close()
}
