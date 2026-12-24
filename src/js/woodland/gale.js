// When the wind blows, which way, and how it gets up and dies down. One wind for the
// panorama's air (air.js) and the live forest (wind.js), so no three.js here.
export const TOWARD = [0.86, 0.5] // the way it blows, x and z, of length 1
// Seconds a wind lasts and the calm after it, each drawn anew between these.
const SPELL = { wind: [25, 45], calm: [10, 20] }
const RISE = 4 // seconds in which the wind gets up, and
const FALL = 3 // in which it dies down
const DROP = 0.07 // strength also lost each second, or the last of it, too weak to see, would take 15

export const gale = { up: 0 } // 1 while it blows
const heard = []

function shift() {
  gale.up = 1 - gale.up
  const [least, most] = gale.up ? SPELL.wind : SPELL.calm
  setTimeout(shift, 1000 * (least + (most - least) * Math.random()))
  for (const tell of heard) tell()
}

/** Lets the wind come and go from now on; `tell` is called at every change. */
export function blow(tell) {
  if (tell) heard.push(tell)
  if (heard.started) return
  heard.started = true
  shift()
}

/** The strength `now`, `seconds` later, as it eases toward `strength`. */
export function ease(now, strength, seconds) {
  const gap = strength - now
  const next = now + gap * (1 - Math.exp(-seconds / (gap > 0 ? RISE : FALL)))
  return gap < 0 ? Math.max(strength, next - DROP * seconds) : next
}
