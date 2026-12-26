// The forest floor and sky of a clear fall afternoon. Its light is in sunlight.js.
import {
  Color,
  Fog,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from 'three'
import { BANDS } from './bands.js'
import { sky } from './haze.js'
import { Sunlight } from './sunlight.js'
import { Terrain } from './terrain.js'

const HAZE = '#f0dcb8' // behind everything; the sky and what distance fades to are in haze.js

function texture(url, renderer, changed, colour) {
  const map = new TextureLoader().load(url, changed)
  map.wrapS = map.wrapT = RepeatWrapping
  map.anisotropy = renderer.capabilities.getMaxAnisotropy()
  if (colour) map.colorSpace = SRGBColorSpace
  return map
}

/**
 * Adds floor, sky, fog and lights to the scene. Returns `{ sunlight, follow(eye) }`:
 * the sun (sunlight.js), and `follow` to keep the floor, sky and shadows around the eye.
 */
export function lay(scene, renderer, changed) {
  scene.background = new Color(HAZE)
  scene.fog = new Fog(HAZE, BANDS[0], BANDS.at(-1))
  const sunlight = new Sunlight(scene)
  const floor = new Terrain(
    scene,
    new MeshStandardMaterial({
      map: texture('/assets/woodland/dirt.webp', renderer, changed, true),
      normalMap: texture('/assets/woodland/dirt-normal.webp', renderer, changed, false),
      color: new Color().setRGB(0.95, 1.21, 1.06), // the scan is of damp soil, near black in shade
      roughness: 1,
    }),
    texture('/assets/woodland/gravel.webp', renderer, changed, true),
    texture('/assets/woodland/gravel-normal.webp', renderer, changed, false),
  )
  const dome = sky(changed)
  scene.add(dome)
  return {
    sunlight,
    follow(eye) {
      floor.follow(eye)
      dome.position.set(eye.x, 0, eye.z)
      sunlight.follow(eye)
    },
  }
}
