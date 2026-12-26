// The baker and explicit live viewpoints keep a fixed, full-resolution camera.
// The panorama chooses a preset before importing any module that builds the forest.
export let tier = 'full'

export function preset(renderer, limit, requested) {
  if (/swiftshader|llvmpipe|softpipe|software rasterizer|basic render driver|lavapipe/i.test(renderer))
    return 'panorama'
  if (limit < 4096) return 'panorama'
  if (requested === 'balanced' || limit < 8192) return 'balanced'
  if (requested === 'full') return 'full'
  // Masked and integrated adapters get a conservative starting budget.
  return /nvidia|geforce|quadro|radeon (rx|pro)|apple m\d/i.test(renderer) ? 'full' : 'balanced'
}

export function selectGraphics(canvas, requested) {
  if (requested === 'panorama') return false
  // Reuse this exact context in scene.js. Never start a tree download on a failed probe.
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: true, stencil: false,
    failIfMajorPerformanceCaveat: true, powerPreference: 'high-performance',
  })
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')))
    return false
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const renderer = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''
  const limit = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
  tier = preset(renderer, limit, requested)
  return tier !== 'panorama'
}

// Measure only continuous movement. An idle wind frame is deliberately limited
// to 30 Hz, and a long pause or a one-off shader compile says little about fill rate.
export class Resolution {
  constructor(profile, adaptive) {
    this.balanced = profile === 'balanced'
    this.adaptive = adaptive
    this.scale = 1
    this.last = null
    this.samples = []
  }

  ratio(width, height, density) {
    if (!this.adaptive) return Math.min(density, 2)
    const pixels = this.balanced ? 1200000 : 4800000
    return Math.min(density, 2, Math.sqrt(pixels / (width * height))) * this.scale
  }

  update(now, moving) {
    if (!this.adaptive) return false
    const dt = this.last === null ? 0 : now - this.last
    this.last = moving ? now : null
    if (!moving || dt <= 0 || dt > 500) {
      this.samples.length = 0
      return false
    }
    this.samples.push(dt)
    if (this.samples.length < 45) return false
    const median = this.samples.sort((a, b) => a - b)[22]
    this.samples.length = 0
    const slow = this.balanced ? 37 : 23
    const fast = this.balanced ? 25 : 18
    const next = median > slow ? Math.max(0.6, this.scale - 0.15)
      : median < fast ? Math.min(1, this.scale + 0.05) : this.scale
    if (next === this.scale) return false
    this.scale = next
    return true
  }
}
