// What each species file is built from (woodland-source.mjs reads this): the download,
// the model in it, which nodes make up each tree (matched by a mesh's node name or its
// parent's; `{ match, mirror, seed }` makes a shape the mirror image of the download's,
// with a different draw of which leaves stay), and for each of the model's materials (matched by name) a skin:
//   name     the material's new name; "bark" keeps it opaque, anything else is foliage
//   colour   its colour map, a path in the download; `opacity` a separate cut-out for it
//   edge     pixels a side the colour map is kept at; `shade` darkens it (1 leaves it)
//   relief   bark's normal map; `down` if its green channel points down the image
//            (DirectX), which glTF does not: measured against the colour map's crevices
//   leaf     cut out by the map's alpha
//   releaf   the map is painted, and is replaced by photographs: 'leaves' keeps its
//            twigs and lays scanned leaves on them (woodland-releaf.mjs); 'twigs' lays
//            out a conifer spray of photographed twigs (woodland-respray.mjs)
//   tile     skins of one name share a map (the species' `atlas`, width and height):
//            this skin's place in it, left, top, width, height in pixels
//   spray    per level of detail, how a crown of cards is thinned or thickened
//            (keep, grow, copies; `flat` first makes each modelled leaf one card)
//   twigs    per level of detail, the share of the tree's height below which a
//            separate piece of bark is a twig, and left off
//   trim     the share of a modelled part's triangles kept
//   smooth   shaded by its vertices, not its faces
// A visitor stands at arm's length from a trunk, so bark is kept at 2048 px: a
// millimetre or less a pixel on every species. Leaves are seen from further off.
const BARK = 2048
const LEAVES = 1024

// Jagobo's trees model every twig: half the bark's triangles go unseen under the crown.
// Cards cannot be simplified, so the far level keeps a quarter of them, each doubled.
// Their leaf cards are bent and shaded face by face, which stores every corner of every
// triangle: shaded smoothly a card's corners are shared, a fifth of the bytes.
const jagobo = (kind, bark, leaves) => [
  { match: /^(?!foliage)/, name: `${kind} bark`, edge: BARK, trim: 0.5, ...bark },
  {
    match: /foliage/,
    name: `${kind} leaves`,
    colour: 'textures/foliage_baseColor.png',
    edge: LEAVES,
    leaf: true,
    spray: [null, { keep: 0.25, grow: 2 }],
    smooth: true,
    ...leaves,
  },
]

// The red maple in summer leaf: both leaves and the sawn ends share one map. Each tree
// has fifteen to thirty thousand modelled leaves of sixteen triangles; as flat cards
// more than half can stay, a quarter larger than they came (0.34 m stalk to tip on an
// 18 m tree).
const redMaple = (match, file, tile, spray) => ({
  match: new RegExp(match),
  name: 'maple leaves',
  colour: `${file}.jpg`,
  opacity: `${file}_Opacity.jpg`,
  tile,
  leaf: true,
  spray,
})
const GREEN = [
  { flat: true, keep: 0.55, grow: 1.25 },
  { flat: true, keep: 0.12, grow: 2.6 },
]

// The bought sugar maple: leaves, twig cards and sawn ends share one map.
// Half the leaves stay, each grown until together they cover what all of them did.
const LEAVED = [
  { keep: 0.52, grow: 1.45 },
  { keep: 0.12, grow: 2.6 },
]
const TWIGGED = [
  { keep: 0.35, grow: 1.3 },
  { keep: 0.15, grow: 1.7 },
]
const sugarMaple = (match, file, tile, spray) => ({
  match: new RegExp(match),
  name: 'maple leaves',
  colour: `${file}.png`,
  opacity: `${file}_Opacity.png`,
  tile,
  leaf: true,
  spray,
})

export const SOURCES = {
  maple: {
    archive: 'Red+Maple-corona-FBX.rar',
    // The maps came in a second archive, unpacked beside the first.
    maps: 'map.rar',
    model: 'Red Maple-corona.FBX',
    // Three of the five trees in the scene, the tallest.
    trees: [/^01SG$/, /^02SG$/, /^03SG$/],
    atlas: [1024, 512],
    // Its first boughs leave the trunk at an eighth of its height, 1.7 m on the
    // woodland's shortest maple; the home page pins its sheets to 2.5 m of clean trunk
    // (grove/), so the bole below them is drawn out to a fifth of the tree, the bark's
    // map repeating up it, and the leaves that hang lower are left off.
    bole: { below: 0.125, by: 1.8, clear: 0.2 },
    skins: [
      {
        match: /Bark/,
        name: 'maple bark',
        colour: 'map/RedMapleBark.jpg',
        relief: 'map/RedMapleBark_Normal.jpg',
        // 512 × 2048 as it came, and it repeats up the trunk: kept whole.
        edge: BARK,
        reliefEdge: BARK,
        // Every twig is modelled, 21 to 36 thousand triangles of bark a tree in two to
        // four thousand pieces; the triangles are better spent on leaves. Near, pieces
        // under a twentieth of the tree's height go; further off, under an eighth.
        twigs: [0.05, 0.125],
        trim: 0.5,
      },
      redMaple('Leaf_1', 'map/RedMapleLeaf_1', [0, 0, 256, 512], GREEN),
      redMaple('Leaf_2', 'map/RedMapleLeaf_2', [256, 0, 256, 512], GREEN),
      // The sawn ends of cut boughs: opaque, but one map fewer drawn with the leaves'.
      redMaple('Cap', 'map/Cap_03', [512, 0, 512, 512]),
    ],
  },
  // The fall sugar maple the green one replaced: builds maple-fall.glb.
  'maple-fall': {
    archive: 'SugarMapleFall_03_FBX.zip',
    model: 'SugarMaple_Fall_03.fbx',
    // One tree in the download: the second shape is its mirror image, keeping other leaves.
    trees: [{ match: /./ }, { match: /./, mirror: true, seed: 3 }],
    atlas: [1280, 1024],
    // Open-grown: its first boughs leave the trunk at 9 % of its height, 1.2 m on the
    // woodland's shortest maple. A forest maple's bole is clear far higher, and the home
    // page pins its sheets to 2.5 m of clean trunk (grove/), so the bole below the
    // lowest bough is drawn out to a fifth of the tree, the bark's map repeating up it.
    // Twig cards and sawn stubs that sprout from the trunk below that are left off.
    bole: { below: 0.088, by: 2.7, clear: 0.21 },
    skins: [
      {
        match: /Bark/,
        name: 'maple bark',
        colour: 'SugarMapleBark.png',
        relief: 'SugarMapleBark_Normal.png',
        // The map is pale (mean 136 of 255, an aspen's 148) and lit by a low sun reads as
        // birch; a sugar maple's bark is a darker grey-brown.
        shade: 0.72,
        // 512 × 2048 as bought, and it repeats up the trunk: kept whole.
        edge: BARK,
        reliefEdge: BARK,
        // Every twig is modelled: 64k triangles of bark, most of them under the crown.
        trim: 0.28,
      },
      // Every leaf is a mesh of its own, 12 to 18 triangles, 4,654 of them: more than
      // the woodland can draw eighty times. A share stays, each a little larger, and no
      // leaf is simplified: they are what a visitor looks at.
      ...[
        [1, 768, 0],
        [2, 1024, 0],
        [3, 768, 256],
        [4, 1024, 256],
      ].map(([n, left, top]) =>
        sugarMaple(`Leaf_${n}`, `SugarMapleLeaf_${n}_Fall`, [left, top, 256, 256], LEAVED),
      ),
      sugarMaple('Branches_03', 'Branches_03', [0, 0, 512, 1024], TWIGGED),
      sugarMaple('Branches_04', 'Branches_04', [512, 0, 256, 1024], TWIGGED),
      // The sawn ends of cut boughs: opaque, but one map fewer drawn with the leaves'.
      sugarMaple('Cap', 'Cap_04', [768, 512, 512, 512]),
    ],
  },
  aspen: {
    archive: 'quaking_aspen_trees.zip',
    model: 'scene.gltf',
    // Of the six, .001 and .002 are saplings and .005 is nearly bare.
    trees: [/\.003_/, /\.004_/, /\.006_/],
    skins: jagobo(
      'aspen',
      {
        colour: 'textures/Default_OBJ.001_baseColor.jpeg',
        // The export mirrored the map top to bottom without turning its green over.
        relief: 'textures/Default_OBJ.001_normal.png',
        down: true,
      },
      // The archive's leaf map is 512 px.
      { edge: 512 },
    ),
  },
  pine: {
    archive: 'PineTree.rar',
    model: 'PineTree/Source/Pine Tree G.fbx',
    trees: [/./],
    skins: [
      {
        match: /bark/,
        name: 'pine bark',
        colour: 'PineTree/Textures/Bark Base Colour.jpg',
        relief: 'PineTree/Textures/Bark Normal Map (GL).jpg',
        edge: BARK,
      },
      {
        match: /Pine_Texture/,
        name: 'pine needles',
        colour: 'PineTree/Textures/Leaf Base Colour (set Roughness at 0.75).png',
        opacity: 'PineTree/Textures/Opacity Pine 2.png',
        edge: LEAVES,
        leaf: true,
        sprays: true, // seen from right beneath: no two cards alike (woodland-needles.mjs)
      },
    ],
  },
  spruce: {
    archive: 'Spruce(1).rar',
    model: 'Spruce/Meshes/Spruce_Trees.fbx',
    trees: [/^Spruce_Young/, /^Spruce_Old/],
    skins: [
      {
        match: /Bark/,
        name: 'spruce bark',
        colour: 'Spruce/Maps/Bark006_2K_Color.jpg',
        relief: 'Spruce/Maps/Bark006_2K_NormalGL.jpg',
        edge: BARK,
      },
      {
        match: /Leaves/,
        name: 'spruce needles',
        // The archive's spray is flat olive paint, and willow-shaped.
        colour: 'Spruce/Maps/spruce branch.png',
        releaf: 'twigs',
        edge: LEAVES,
        leaf: true,
      },
      // Bare twigs are cards too; "foliage" has the woodland cut them out like needles.
      {
        match: /Twigs/,
        name: 'spruce twig foliage',
        colour: 'Spruce/Maps/branch06.png',
        edge: LEAVES,
        leaf: true,
      },
    ],
  },
  cedar: {
    archive: 'thuja-occidentalis-tree.zip',
    model: 'source/Thuja_occidentalis.fbx',
    trees: [/^Thuja_1/, /^Thuja_2/, /^Thuja_3/],
    skins: [
      {
        match: /Trunk/,
        name: 'cedar bark',
        colour: 'textures/Trunk_Diffuse_2K.png',
        relief: 'textures/Trunk_Normal_2K.png',
        down: true,
        edge: BARK,
      },
      {
        match: /Branch/,
        name: 'cedar foliage',
        colour: 'textures/Thuja_Bench_Diffuse.png',
        opacity: 'textures/Thuja_Bench_Mask.png',
        edge: LEAVES,
        leaf: true,
        // 20,400 triangles of fronds a tree: well over half can go before the column thins.
        spray: [
          { keep: 0.6, grow: 1.25 },
          { keep: 0.3, grow: 1.8 },
        ],
      },
    ],
  },
}
