// Which trees are drawn, and how: every tree within sight of the eye, counted again
// each time the eye has moved a few metres, each at the level its distance gives.
import { Color, InstancedMesh, Object3D } from 'three'
import { BANDS, level } from './bands.js'
import { Silhouettes } from './silhouette.js'
import { SPECIES } from './species.js'
import { treesNear } from './stand.js'
import { footAt, shapeOf } from './stem.js'

const STRIDE = 4 // metres the eye moves before trees are counted again
// Instances each mesh can hold, by level: a band's area over a cell's, with room to spare.
const ROOM = [160, 700, 4000]

export class Census {
  /** `kinds[name]` is `{ shapes, cards }` (models.js loadTrees, detail.js cards). */
  constructor(scene, kinds) {
    this.at = null
    this.silhouettes = new Silhouettes(scene)
    this.kinds = {}
    for (const [name, { shapes, cards }] of Object.entries(kinds)) {
      const tints = SPECIES[name].tints.map((hex) => new Color(hex))
      this.kinds[name] = {
        tints,
        shapes: shapes.map((shape, i) =>
          [...shape.levels, [cards[i]]].map((parts, n) =>
            parts.map(({ geometry, material }) => {
              const mesh = new InstancedMesh(geometry, material, ROOM[n])
              mesh.frustumCulled = false // spans the forest; its bounds are not kept
              mesh.castShadow = n === 0
              mesh.receiveShadow = n < 2
              // A card is all foliage at its distance, so it takes the leaf colour whole.
              mesh.userData.tinted = n === 2 || material.userData.leaf
              scene.add(mesh)
              return mesh
            }),
          ),
        ),
      }
    }
  }

  /** The meshes of the trees past the nearest band and short of the cards. */
  get distant() {
    return Object.values(this.kinds).flatMap((kind) => kind.shapes.flatMap((shape) => shape[1]))
  }

  /** Counts the trees again if the eye has moved a stride; true when it did. */
  update(eye) {
    if (this.at && Math.hypot(eye.x - this.at.x, eye.z - this.at.z) < STRIDE) return false
    this.at = { x: eye.x, z: eye.z }
    this.silhouettes.reset()
    const meshes = Object.values(this.kinds).flatMap((kind) => kind.shapes.flat(2))
    for (const mesh of meshes) mesh.count = 0
    const post = new Object3D()
    treesNear(eye.x, eye.z, BANDS.at(-1), (tree, distance) => {
      const { shapes, tints } = this.kinds[tree.kind]
      const shape = shapeOf(shapes, tree)
      post.position.set(tree.x, footAt(tree), tree.z)
      post.rotation.y = tree.turn
      post.scale.setScalar(tree.height)
      post.updateMatrix()
      const tint = tints[Math.floor(((tree.lot * 97) % 1) * tints.length)]
      for (const mesh of shape[level(distance)]) {
        if (mesh.count === mesh.instanceMatrix.count) continue
        mesh.setMatrixAt(mesh.count, post.matrix)
        this.silhouettes.place(mesh, post.matrix, distance, STRIDE)
        if (mesh.userData.tinted) mesh.setColorAt(mesh.count, tint)
        mesh.count++
      }
    })
    for (const mesh of meshes) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    return true
  }
}
