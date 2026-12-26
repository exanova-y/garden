// Where each thing from the front page is in the forest at / (drawn by
// src/js/grove/). The 3D counterpart of data/positions.json.
//
// lay    "bark": each pile runs up a tree of its own, wrapped round its trunk.
//        "ground": the things lie on the forest floor at the places below.
// piles  One per tree. `start` is where the pile begins: x and z are the foot
//        of its tree (metres; scene.js frames the first tree) and y is
//        the height above the foot of the lowest sheet's bottom edge. Things
//        are put one above another up the trunk in the order listed, and past
//        2.4 m they start again on its far side. A thing wider than its trunk
//        can carry is made smaller, so none sticks out. `board: true` keeps a
//        pile flat and at full size instead. `facing` is the
//        way the pile looks, in degrees: 0 toward +z, 90 toward +x. A start
//        with no tree within 2 m of it still works; the pile stands there alone.
//        `around: true` spreads the pile round the trunk instead, at eight
//        set places from 0.25 to 1.5 m above `start.y`: the first thing in
//        front at eye level, the second just above it, the seventh on the
//        far side of the trunk, the rest below and round the sides.
//        A thing is listed by name, or as { name, width, height, list } to
//        give it another size (in desk em) here than on the desk, or to show
//        it only as far as the end of its list.
//        A bookmark names a cut-out to tuck into the top of a sheet.
//        `hang: true` hangs the pile's things from the tree's branches instead,
//        each on its own thread: `start.y` is then the height above the ground
//        of the lowest one's bottom edge, and the rest are staggered above it.
//        Pages in such a pile are not hung but pinned to the trunk.
// ground Each thing's place on the floor: x metres right of the middle of the
//        clearing, z metres toward the visitor, turn in degrees (keep pages
//        within -45 to 45 so they can be read). Kept while the piles are on
//        the bark, so switching `lay` back restores it.
module.exports = {
  lay: "bark",
  piles: [
    // The tree the visitor faces on arriving: the pages round its trunk, the
    // first in front at eye level, and Writing, last, on its far side.
    {
      start: { x: -3.8, y: 0.6, z: -14.48 }, facing: 15, around: true,
      things: ["beliefs", "research", "places", "friends", "writing"],
    },
    // The aspen seen looking up and sunward from under the pine's western
    // boughs (/?x=-8.76&z=-11.49&yaw=3.652&pitch=0.537): the bookshelf
    // and, above it, the Tools sheet, showing the name and the list of links
    // that open src/sections/tools.md and not the note on how the site is
    // made. They start high, where that upward look finds the clean trunk.
    {
      // Half again the size of the other pages, so their text reads from the
      // spawn, 2.5 m away; the top stays under the bough that leaves at 3.9 m.
      // To raise or lower them change y (metres up the trunk); x and z are the
      // foot of the tree and must stay on it.
      start: { x: -8.27, y: 1.9, z: -9.04 }, facing: -169, board: true,
      things: [
        { name: "shelves", width: 31, height: 24, bookmark: "feather-dark" },
        { name: "tools", width: 31, height: 22, list: true, bookmark: "feather-red" },
      ],
    },
    {
      start: { x: 1.1, y: 0.6, z: -25 }, facing: -20,
      things: ["quote-1", "quote-3"],
    },
    {
      start: { x: -18.87, y: 0.6, z: 10.59 }, facing: 119,
      things: ["quote-4", "quote-5", "quote-6", "slip"],
    },
    {
      start: { x: -13.2, y: 0.6, z: 9.44 }, facing: 126,
      things: ["anna", "integrated-circuits", "mountains-drift", "cathedral", "bazaar", "sisyphus", "absurd", "solder"],
    },
    {
      start: { x: -19.7, y: 0.6, z: 2.35 }, facing: 97,
      things: ["pc", "train", "friendship", "desk", "internet", "borsch", "tolstoy", "bittorrent-swarm"],
    },
    {
      start: { x: 3.12, y: 0.6, z: 14.2 }, facing: -168,
      things: ["compass", "crow", "feather-dark", "feather-red", "ginkgo-yellow", "ginkgo-rainbow", "kite-phoenix", "kite-swallow", "antikythera", "lycurgus-cup"],
    },
    {
      start: { x: -11.5, y: 1.3, z: -20.5 }, facing: 43, hang: true,
      // The quote about hexagons is pinned to their tree.
      things: ["quote-2", "hex-aerial", "hex-bee", "hex-blob-3", "hex-nut", "hex-mesh", "hex-ceramic", "hex-pcb", "hex-snowflake", "hex-webtorrent", "hex-blob-2"],
    },
  ],
  ground: {
    // Pages
    "writing": { x:  0.37, z: -0.26, turn:  -7 },
    "beliefs": { x: -1.09, z: -0.63, turn:  43 },
    "research": { x:  1.29, z: -0.89, turn:  32 },
    "places": { x: -1.12, z:  0.84, turn: -26 },
    "shelves": { x:  0.45, z:  0.77, turn:  30 },
    "friends": { x: -0.18, z:  0.72, turn:  20 },
    "tools": { x:  0.98, z:  0.36, turn:  32 },
    "quote-1": { x:   1.4, z:  0.88, turn:  19 },
    "quote-2": { x: -0.41, z: -0.47, turn: -29 },
    "quote-3": { x: -0.73, z:  0.26, turn:  15 },
    "quote-4": { x:  0.64, z: -0.92, turn: -32 },
    "quote-5": { x: -1.22, z: -0.04, turn:  24 },
    "quote-6": { x:  1.42, z: -0.28, turn: -25 },
    "slip": { x:  0.91, z: -0.35, turn: -15 },
    // Pictures
    "anna": { x: -1.29, z: -1.49, turn:  15 },
    "integrated-circuits": { x:  1.33, z: -1.49, turn: -25 },
    "mountains-drift": { x:  -1.2, z: -1.74, turn: -19 },
    "cathedral": { x:  1.31, z: -1.58, turn:  11 },
    "bazaar": { x: -1.15, z: -1.51, turn: -29 },
    "sisyphus": { x:  1.15, z: -1.53, turn:  38 },
    "absurd": { x: -1.06, z:  -1.6, turn: -27 },
    "solder": { x:  1.27, z: -1.71, turn:  41 },
    "pc": { x: -1.23, z:  -1.8, turn: -20 },
    "train": { x:  1.17, z: -1.55, turn: -19 },
    "friendship": { x: -1.14, z: -1.76, turn: -18 },
    "desk": { x:  1.47, z: -1.48, turn: -41 },
    "internet": { x: -1.24, z: -1.69, turn:  22 },
    "borsch": { x:  1.36, z: -1.62, turn:  16 },
    "tolstoy": { x: -1.26, z: -1.65, turn:  41 },
    "bittorrent-swarm": { x:  1.41, z: -1.69, turn: -31 },
    // Cut-outs
    "compass": { x: -1.85, z: -0.83, turn: -33 },
    "crow": { x:   1.8, z: -0.64, turn: -41 },
    "feather-dark": { x:  0.05, z: -2.35, turn: -19 },
    "feather-red": { x: -1.99, z: -0.64, turn:   5 },
    "ginkgo-yellow": { x:  1.85, z: -0.74, turn: -14 },
    "ginkgo-rainbow": { x:  0.14, z:  -2.3, turn: -39 },
    "kite-phoenix": { x: -1.77, z:  -0.9, turn:  38 },
    "kite-swallow": { x:  2.05, z: -0.67, turn: -15 },
    "hex-aerial": { x: -0.03, z: -2.16, turn:  23 },
    "hex-bee": { x: -1.99, z: -0.68, turn:  27 },
    "hex-blob-3": { x:  1.79, z: -0.72, turn:   0 },
    "hex-nut": { x:  0.05, z: -2.32, turn:   5 },
    "hex-mesh": { x:  -1.8, z: -0.67, turn:   0 },
    "hex-ceramic": { x:  1.83, z: -0.76, turn:  22 },
    "hex-pcb": { x:  0.01, z: -2.44, turn:  -3 },
    "hex-snowflake": { x: -1.95, z:  -0.6, turn:  45 },
    "hex-webtorrent": { x:  1.84, z: -0.59, turn:  36 },
    "hex-blob-2": { x:  0.05, z: -2.38, turn:  -1 },
    "antikythera": { x: -1.99, z: -0.76, turn:  -2 },
    "lycurgus-cup": { x:  1.97, z:  -0.7, turn: -18 },
  },
};
