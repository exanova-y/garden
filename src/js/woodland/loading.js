// The landing needs just two species. Keep their meshes and page hit targets in
// place when the rest arrives, even if the visitor has already walked elsewhere.
import * as THREE from 'three'
import { Census } from './census.js'
import { cards } from './detail.js'
import { FIRST, startTrees } from './first.js'
import { loadTrees } from './models.js'
import { SPECIES } from './species.js'
import { boughsOf, trunkAt } from './stem.js'
import { Umbra } from './umbra.js'
import { hold } from './wind.js'

const PILES = { centre: [0, -1.5], radius: 4 }

/** `depth` is the picture of what is near (occlusion.js), for the sheets' shadows on bark. */
export async function landing(scene, renderer, world, invalidate, depth) {
  startTrees()
  const census = new Census(scene)
  const kinds = {}
  const umbra = new Umbra(scene, kinds)

  async function plant(names) {
    const batch = {}
    await Promise.all(names.map(async (name) => {
      try {
        const shapes = await loadTrees(SPECIES[name].file)
        batch[name] = { shapes, cards: cards(renderer, shapes) }
      } catch (error) {
        console.warn('Missing woodland species', name, error)
      }
    }))
    Object.assign(kinds, batch)
    const trees = new THREE.Group()
    census.add(trees, batch)
    world.sunlight.include(trees, census.distant)
    scene.add(trees)
    invalidate()
  }

  // The piles are another module's; the forest stands without them.
  const grove = import('../grove/piles.js').catch(() => null)
  await plant(FIRST)
  const pages = grove.then((module) => module?.layGround(THREE, {
    ...PILES,
    depth,
    available: (tree) => Boolean(kinds[tree.kind]),
    changed(casts) {
      if (casts) world.sunlight.near.shadow.needsUpdate = true
      invalidate()
    },
    // Where a tree's bark is, for sheets pinned to trunks: (tree, metres up) → { x, y, z, radius }.
    trunkAt: (tree, y) => trunkAt(kinds[tree.kind].shapes, tree, y),
    // Points on a tree's boughs to hang things from, lowest first: tree → [{ x, y, z }].
    boughsOf(tree) {
      hold(tree)
      return boughsOf(kinds[tree.kind].shapes, tree)
    },
  }))
  const rest = plant(Object.keys(SPECIES).filter((name) => !FIRST.includes(name)))
  return { census, umbra, pages, rest }
}
