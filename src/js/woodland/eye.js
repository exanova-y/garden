// The light in an animal's eye: a dark wet ball that mirrors the sky, dim where it shows
// the trees and the ground, with a bright spot high up where the open sky is. Worked out
// from the sky's own colours (haze.js), since the scene keeps no picture of its surroundings.
import { MeshStandardMaterial } from 'three'

const SKY = 0.3 // of the sky's brightness mirrored by the upper half of the eye
const SPOT = 0.95 // of white, the bright spot

const MIRROR = `
#ifdef USE_FOG
{
  vec3 ray = reflect( normalize( vAirRay ), inverseTransformDirection( normal, viewMatrix ) );
  // Trees stand round every horizon, so the sky begins well above it.
  float open = smoothstep( 0.12, 0.4, ray.y );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, airlight( ray ), ${SKY.toFixed(2)} * open );
  // The sun where it falls on the eye, wider than it is, to be seen on so small a ball; and
  // always the open sky over the viewer's shoulder, which the lid does not hide.
  vec3 over = normalize( vec3( 0.0, 0.85, 0.0 ) - normalize( vAirRay ) * 0.6 );
  float spot = max( smoothstep( 0.88, 0.94, dot( ray, SUNWARD ) ), 0.85 * smoothstep( 0.89, 0.94, dot( ray, over ) ) );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( 1.0, 0.98, 0.94 ), ${SPOT.toFixed(2)} * spot );
}
#endif
#include <fog_fragment>`

/** Makes `material` an eye's. */
export function wet(material) {
  material.normalMap = null // its bumps would break the spot up
  material.roughness = 0.25
  material.onBeforeCompile = (shader, renderer) => {
    MeshStandardMaterial.prototype.onBeforeCompile.call(material, shader, renderer) // occlusion.js
    shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', MIRROR)
  }
  material.customProgramCacheKey = () => 'eye'
}
