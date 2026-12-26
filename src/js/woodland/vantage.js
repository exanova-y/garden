// Debug mode, /?debug: the address bar follows the eye, so a view found by
// walking can be copied and opened again exactly (scene.js reads x, z, yaw and pitch
// from the address). For choosing where things should stand and be seen from.

// The visitor lands under the western boughs of the pine at (-3.80, -14.48), looking
// toward the sun and up through its needles at the aspen at (-8.27, -9.04) (home.js),
// which carries sheets. The view was chosen by walking in debug mode (vantage.js).
const LANDING = { x: -8.76, z: -11.49, yaw: 3.652, pitch: 0.537 }

export const shore = { x: -30, z: -4, yaw: 1.5, pitch: -0.4 }

export function startingView(asked) {
  if (asked.lake === 1) return () => ({ ...shore, ...asked })
  // Frame both grass samples alike, including on phones where the visitor stays put.
  const meadow = asked.lush === 0 || asked.lush === 1
  // The aspen stands 18° right of the gaze; on an upright screen, which is narrow,
  // the gaze turns onto it.
  return (aspect) => ({
    ...LANDING,
    yaw: meadow ? (aspect < 1 ? 3.98 : 3.78) : LANDING.yaw - (aspect < 1 ? 0.3 : 0),
    pitch: meadow ? -0.32 : LANDING.pitch,
    ...asked,
  })
}

const PAUSE = 300 // milliseconds after the eye stops before the address is rewritten
let waiting = null

/** Writes the camera's place and gaze into the address, once it has come to rest. */
export function record(camera) {
  clearTimeout(waiting)
  // Browsers ration address changes, so not on every frame of a walk.
  waiting = setTimeout(() => {
    const query = new URLSearchParams(location.search)
    query.set('x', camera.position.x.toFixed(2))
    query.set('z', camera.position.z.toFixed(2))
    // As walk.js sets them: yaw turns about the vertical, pitch tilts up.
    query.set('yaw', camera.rotation.y.toFixed(3))
    query.set('pitch', camera.rotation.x.toFixed(3))
    history.replaceState(null, '', `${location.pathname}?${query}`)
  }, PAUSE)
}
