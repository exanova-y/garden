export const TURN = 1.6 // rad/s with the arrow keys
export const DRAG = 0.004 // radians a pixel dragged
export const PAN = -0.0025 // the same where `rooted`: the scene follows the finger, as a photograph would
export const MAX_PITCH = Math.PI / 2 - 0.05
export const TAP = 6 // pixels a pointer may move and still be a tap
export const FAR = 60 // metres: taps past this (the sky, the far floor) are not walked to
export const USED = /^(Key[WASD]|Arrow|Space|Shift)/

/**
 * The physical key, as event.code names it. Some input methods and remote keyboards
 * leave code empty, which would drop the key, so it is rebuilt from the character.
 */
export function physical(event) {
  if (event.code && event.code !== 'Unidentified') return event.code
  if (/^[a-z]$/i.test(event.key)) return `Key${event.key.toUpperCase()}`
  return event.key === ' ' ? 'Space' : event.key
}

