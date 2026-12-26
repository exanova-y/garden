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
  const stop = i => page.waitForSelector('.woodland-trail[data-stop="' + i + '"]')
  await stop(0)
  assert.equal(await page.evaluate(() => document.documentElement.dataset.graphics), 'panorama')
  const sources = await page.evaluate(() => performance.getEntriesByType('resource').map(e => e.name))
  assert.equal(sources.filter(s => s.endsWith('/compact/print.webp')).length, 1)
  assert.equal(sources.filter(s => s.includes('/compact/') && s.endsWith('.avif')).length, 3)
  assert.ok(!sources.some(s => s.includes('/trail/')))

  for (let i = 1; i <= 6; i++) {
    await page.keyboard.press('w')
    await stop(i)
  }
  assert.equal(await page.evaluate(() => document.documentElement.dataset.graphics), 'trail')
  await page.keyboard.press('s')
  await stop(5)
  await page.getByRole('button', { name: 'Grove' }).click()
  await stop(0)
  const requests = await page.evaluate(() => performance.getEntriesByType('resource').map(e => e.name))
  assert.ok(!requests.some(s => /\.glb|\/three\/|\/scene\.js/.test(s)))

  // A title opens the sheet without following an external link.
  await page.mouse.click(749, 338)
  await page.waitForSelector('dialog[open]', { timeout: 3000 })
  await page.waitForTimeout(200)
  const stopped = await page.evaluate(() => window.paints)
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate(() => window.paints), stopped)
  await page.keyboard.press('Escape')
  await page.waitForFunction(n => window.paints > n, stopped)

  await page.goto(url + '?lake=1')
  await stop(6)
  const direct = await page.evaluate(() => performance.getEntriesByType('resource').map(e => e.name))
  assert.deepEqual(direct.filter(s => s.endsWith('.avif')).map(s => s.split('/').pop()), ['6.avif'])
  assert.ok(!direct.some(s => /print.webp|sheets.json|\.glb/.test(s)))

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
  console.log('Software rendering passed. Lake trail, direct link, reading, idle suspension and six angles verified.')
} finally {
  await browser.close()
}
