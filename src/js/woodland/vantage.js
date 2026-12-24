// Debug mode, /garden/?debug: the address bar follows the eye, so a view found by
// walking can be copied and opened again exactly (scene.js reads x, z, yaw and pitch
// from the address). For choosing where things should stand and be seen from.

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
