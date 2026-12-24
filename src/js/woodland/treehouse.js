// The tree house (homestead.js says where), and Claude, who lives there.
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { GLTFLoader } from '../vendor/three/GLTFLoader.js'
import { heightAt } from '../grove/relief.js'
import { leafy } from './foliage.js'
import { trianglesOf } from './footing.js'
import { HOUSE, LIFT, TRUNKS, placed } from './homestead.js'

// Lamps in the house's own frame: over the stove room and over the desk in the bunk room.
const LAMPS = [new Vector3(6.5, 4.7, 12), new Vector3(-1, 4.6, 26)]
const GLOW = 1.1 // how strongly they light what is near
const PORCH = { x: 9.45, y: 2.55, z: 10.5, turn: 1.13 } // where Claude stands, looking toward the landing
const CLAY = '#cf9a80' // paler than Claude's #d97757, which the warm light and grade.js turn red

/** Warm light on the house alone: a lamp in the scene would be reckoned for every leaf of the forest. */
function lamplit(material) {
  material.onBeforeCompile = (shader, renderer) => {
    MeshStandardMaterial.prototype.onBeforeCompile.call(material, shader, renderer) // occlusion.js
    shader.uniforms.lamps = { value: LAMPS }
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform vec3 lamps[2];\nvarying float vLamp;\nvoid main() {')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec3 inHouse = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vLamp = 0.0;
        for (int i = 0; i < 2; i++) {
          vec3 off = inHouse - lamps[i];
          vLamp += 1.0 - smoothstep(0.5, 4.0, length(off));
        }`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'varying float vLamp;\nvoid main() {')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.62, 0.28) * vLamp * ${GLOW.toFixed(2)};`,
      )
  }
}

/** Claude: a clay-coloured block with two eyes, two arms and four legs, 0.9 m tall. */
function claude() {
  const [clay, ink] = [CLAY, '#1f1a17'].map((color) => new MeshStandardMaterial({ color, roughness: 1 }))
  const body = new Group()
  const block = (material, [w, h, d], at) => {
    const mesh = new Mesh(new BoxGeometry(w, h, d), material)
    mesh.position.set(...at)
    body.add(mesh)
  }
  block(clay, [0.72, 0.42, 0.4], [0, 0.39, 0])
  for (const x of [-0.42, 0.42]) block(clay, [0.12, 0.13, 0.22], [x, 0.38, 0])
  for (const x of [-0.29, -0.13, 0.13, 0.29]) block(clay, [0.08, 0.18, 0.2], [x, 0.09, 0])
  for (const x of [-0.18, 0.18]) block(ink, [0.07, 0.13, 0.02], [x, 0.45, 0.205])
  body.scale.setScalar(1.5)
  return body
}

/** The house where it stands, casting and taking shadow; `footing` learns its floors and walls. */
export async function treehouse(footing) {
  const { scene: house } = await new GLTFLoader().loadAsync('/assets/woodland/treehouse.glb')
  // As low as the lowest ground under it, so that no trunk ends in the air.
  const ground = Math.min(...TRUNKS.map(placed).map(({ x, z }) => heightAt(x, z)))
  const home = new Group()
  home.position.set(HOUSE.x, ground + LIFT, HOUSE.z)
  home.rotation.y = HOUSE.turn
  home.updateMatrixWorld()
  for (const lamp of LAMPS) home.localToWorld(lamp)
  footing.build(trianglesOf(house), ground + LIFT)
  const painted = new Set()
  house.traverse(({ material }) => material && painted.add(material))
  for (const material of painted) {
    if (material.name === 'Trees') leafy(material)
    else lamplit(material)
  }
  const resident = claude()
  resident.position.set(PORCH.x, PORCH.y, PORCH.z)
  resident.rotation.y = PORCH.turn
  home.add(house, resident)
  home.traverse((mesh) => {
    if (mesh.isMesh) mesh.castShadow = mesh.receiveShadow = true
  })
  return home
}
