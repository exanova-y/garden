import { Box3, DoubleSide, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { GLTFLoader } from '../vendor/three/GLTFLoader.js'
import { readTree } from './first.js'
import { leafy } from './foliage.js'
import { windblown } from './wind.js'

const loader = new GLTFLoader()
const LEAF = /lea(f|ves)|needle|foliage/i

/** A material as the woodland draws it: leaves cut out by their alpha, nothing glossy. */
function matte(material) {
  const leaf = material.transparent || material.alphaTest > 0 || LEAF.test(material.name)
  material.metalness = 0
  material.roughness = 1
  if (leaf) {
    // Blended leaves would have to be sorted; a cut-out writes depth and casts shadow.
    material.transparent = false
    material.alphaTest = 0.5
    material.side = DoubleSide
    leafy(material)
  }
  material.userData.leaf = leaf
  return material
}

/** A node's meshes as parts `{ geometry, material }` in the node's own frame, y up. */
function parts(node) {
  node.updateWorldMatrix(true, true)
  const frame = new Matrix4().copy(node.matrixWorld).setPosition(0, 0, 0)
  const origin = new Matrix4().copy(node.matrixWorld).invert()
  const out = []
  node.traverse((mesh) => {
    if (!mesh.isMesh) return
    const geometry = mesh.geometry.clone()
    // The files store positions as 16-bit fractions of the node's scale; moving such
    // numbers clips them at 1, so they become plain floats first.
    for (const name of ['position', 'normal']) {
      const from = geometry.getAttribute(name)
      const to = new Float32BufferAttribute(from.count * 3, 3)
      for (let i = 0; i < from.count; i++) to.setXYZ(i, from.getX(i), from.getY(i), from.getZ(i))
      geometry.setAttribute(name, to)
    }
    geometry.applyMatrix4(new Matrix4().multiplyMatrices(origin, mesh.matrixWorld))
    geometry.applyMatrix4(frame)
    out.push({ geometry, material: matte(mesh.material) })
  })
  return out
}

function bounds(list) {
  const box = new Box3()
  for (const { geometry } of list) {
    geometry.computeBoundingBox()
    box.union(geometry.boundingBox)
  }
  return box
}

/**
 * Where the trunk meets the ground: the middle of a tree's lowest vertices, and
 * `girth`, how far the furthest of them lies from it. A file's own origin is not
 * used; packing (quantization) moves it to the middle of the tree.
 */
function root(list, box) {
  const low = box.min.y + 0.02 * (box.max.y - box.min.y)
  const feet = []
  for (const { geometry } of list) {
    const at = geometry.getAttribute('position')
    for (let i = 0; i < at.count; i++)
      if (at.getY(i) <= low) feet.push([at.getX(i), at.getZ(i)])
  }
  const x = feet.reduce((sum, foot) => sum + foot[0], 0) / feet.length
  const z = feet.reduce((sum, foot) => sum + foot[1], 0) / feet.length
  const girth = Math.max(...feet.map((foot) => Math.hypot(foot[0] - x, foot[1] - z)))
  return { x, z, girth }
}

/**
 * A species file (examples/scripts/woodland-models.mjs) as its shapes: each
 * `{ levels: [parts, parts], reach, trunk }`, 1 tall with its foot at the origin;
 * `reach` is how far the crown extends from the trunk and `trunk` the trunk's
 * radius at the ground, both as fractions of the height.
 */
export async function loadTrees(url) {
  const { scene } = await readTree(loader, url)
  const shapes = new Map()
  for (const node of scene.children) {
    const [n, level] = node.name.split('|')
    if (level === undefined) continue
    if (!shapes.has(n)) shapes.set(n, { levels: [] })
    shapes.get(n).levels[Number(level)] = parts(node)
  }
  return [...shapes.values()].map((shape) => {
    const box = bounds(shape.levels[0])
    const foot = root(shape.levels[0], box)
    const scale = 1 / (box.max.y - box.min.y)
    for (const level of shape.levels)
      for (const { geometry, material } of level) {
        windblown(material)
        geometry.translate(-foot.x, -box.min.y, -foot.z)
        geometry.scale(scale, scale, scale)
      }
    const reach =
      scale * Math.max(foot.x - box.min.x, box.max.x - foot.x, foot.z - box.min.z, box.max.z - foot.z)
    return { ...shape, reach, trunk: scale * foot.girth }
  })
}

/**
 * The meadow file's props by setting (cut, herbs, ferns, flowers): each
 * `{ parts, height }`, the parts 1 tall with their foot centred on the origin and
 * `height` their size in the file's units.
 */
export async function loadProps(url) {
  const { scene } = await loader.loadAsync(url)
  const kit = {}
  scene.traverse((node) => {
    const [setting, name] = node.name.split('|')
    if (name === undefined) return
    const list = parts(node)
    const box = bounds(list)
    const centre = box.getCenter(new Vector3())
    const height = box.max.y - box.min.y
    for (const { geometry } of list) {
      geometry.translate(-centre.x, -box.min.y, -centre.z)
      geometry.scale(1 / height, 1 / height, 1 / height)
    }
    ;(kit[setting] ??= []).push({ parts: list, height })
  })
  return kit
}
