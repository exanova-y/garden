// The geese at the lake, heard near it: a recording that loops, louder toward the water.
// It is fetched only once someone comes within earshot. And the hiss of one that is crowded.
import { MIDDLE } from './habitat.js'

const RECORDING = '/assets/woodland/geese.mp3'
const HISS = '/assets/woodland/hiss.mp3'
// Metres from the middle of the lake: as loud as it gets, and out of earshot. The banks are
// 45 to 77 m from the middle and nobody wades, so it is whole along the near shore; the
// landing, at 87 m, is quiet.
export const EARSHOT = [62, 82]
const LOUDEST = 0.7

/** How loud the geese are at a place, from 0 to `LOUDEST`. */
export function loudness({ x, z }) {
  const [whole, gone] = EARSHOT
  const near = (gone - Math.hypot(x - MIDDLE.x, z - MIDDLE.z)) / (gone - whole)
  return LOUDEST * Math.min(1, Math.max(0, near)) ** 2
}

let recording = null
let ear = null

/** Sets the sound for an ear at `eye`; call when it has moved. */
export function hear(eye) {
  ear = { x: eye.x, z: eye.z }
  const volume = loudness(ear)
  if (!volume) return recording?.pause()
  if (!recording) {
    recording = new Audio(RECORDING)
    recording.loop = true
    // A tab left behind is quiet.
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) recording.pause()
      else hear(ear)
    })
  }
  recording.volume = volume
  // Refused until the visitor has pressed something; the next step asks again.
  if (recording.paused && !document.hidden) recording.play().catch(() => {})
}

/** One goose, `away` metres from the ear, hisses. */
export function hiss(away) {
  if (document.hidden) return
  const breath = new Audio(HISS)
  breath.volume = Math.min(1, 1.6 / Math.max(away, 1)) * LOUDEST
  // No two birds alike: a little higher or lower.
  breath.preservesPitch = false
  breath.playbackRate = 0.88 + 0.24 * Math.random()
  breath.play().catch(() => {})
}
