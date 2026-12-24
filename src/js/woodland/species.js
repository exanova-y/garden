// The trees of the woodland, from the iNaturalist project "Tree species of Waterloo
// Region": sugar maple (Acer saccharum), eastern white pine (Pinus strobus), white
// spruce (Picea glauca), northern white cedar (Thuja occidentalis) and quaking aspen
// (Populus tremuloides), in fall. Each file is built by examples/scripts/woodland-source.mjs
// from a download; swapping a model is a rebuild of its file and, if its foliage is
// already in fall colour, near-white `tints` here.
export const SPECIES = {
  maple: {
    file: '/assets/woodland/maple.glb',
    /** metres, shortest and tallest; a young tree, which looks lanky any taller */
    height: [8, 14],
    /** leaf colours a tree may draw, multiplied into its foliage */
    // Each leaf is photographed in summer green (a red maple's), so a tint only lightens
    // or cools a tree a little. Yellow is not multiplied in: it stands in the aspens.
    tints: ['#ffffff', '#f6faee', '#eef5ea'],
  },
  aspen: {
    file: '/assets/woodland/aspen.glb',
    height: [12, 20],
    tints: ['#ffffff', '#fbf8ec'],
  },
  pine: {
    file: '/assets/woodland/pine.glb',
    height: [17, 30],
    tints: ['#ffffff', '#e9f0dc'],
  },
  spruce: {
    file: '/assets/woodland/spruce.glb',
    height: [12, 22],
    tints: ['#ffffff', '#dfe8e4'],
  },
  cedar: {
    file: '/assets/woodland/cedar.glb',
    height: [8, 15],
    tints: ['#ffffff', '#eef0d8'],
  },
}

/**
 * Where the kinds stand. The mix at a place is a number in [0, 1) (stand.js): each kind
 * grows below its bound and above the one before, maples above them all. So cedars and
 * spruces gather at the heart of the conifer stands, and aspens, which seed into light,
 * along their edges.
 */
export const BOUNDS = { cedar: 0.16, spruce: 0.24, pine: 0.39, aspen: 0.43 }

/**
 * Kinds the forest does not grow by itself for now. Empty this list to bring them back.
 * Those planted by hand round the landing (home.js) stand all the same, except that one
 * holding the home page's things (`holds`) is drawn as STAND_IN.
 */
export const HIDDEN = ['maple']
export const STAND_IN = 'aspen'
