# Changelog

## 2026-12-26 · Opening pictures with the new links

- **Initial state** The baked papers held an old Rate Your Music address and the views lacked the lidar trails.
- **Goal state** The grove and lake pictures match the live forest, and each printed link opens its address.
- **Obstacle** Links are baked with the pictures, so an edit to `tools.md` needs `pnpm bake:woodland`.
- **Scale** 22 links on 14 sheets; the 12 on the two landing papers were clicked in a browser.

## 2026-12-26 · Geese defend the bank

- **Initial state** Geese at the lake looked up at a visitor and stayed where they were.
- **Goal state** They stare, threaten and hiss; a bold one [charges](examples/59-goose-charge.mp4), stops short and walks home.
- **Obstacle** The pack has no threat, hiss or bill bone. The threat is posed over its alert loop
  (`saccade.js`), and its run and walk are made to go on the spot, played in step with the ground.
- **Scale** Two bold birds, 4 m at most from home, one charge at a time. `goose.glb` grew 71 KB; the hiss is 18 KB.

## 2026-12-26 · Gravel ways from lidar

- **Initial state** One hand-drawn gravel loop, 3.4 m wide throughout.
- **Goal state** The real trail, causeway, creek path, farm road and pond embankment, each at its own width.
- **Obstacle** A road bed levelled at 1 m sank under the lake in the distance, where the ground is drawn
  every 4 m. Banks are raised on the 4 m points that every level shares.
- **Scale** 1.2 km of ways from 0.5 m lidar, 5 KB of centre lines. Same distance texture and shader as before.

## 2026-12-25 · Continuous walking

- **Initial state** The software fallback advanced through six fixed photographs.
- **Goal state** Walk freely from the grove or lake with the original movement controls.
- **Obstacle** Browsers without WebGL need their own drawing surface. Load it on the
  first movement request and share the camera controls, footing and paper interaction.
- **Scale** Removed five intermediate views and kept one preview at the lake. The CPU
  renderer uses a 280,000 pixel movement budget and resolves up to 850,000 pixels at rest.

## 2026-12-25 · Lake trail

- **Initial state** A failed graphics check left visitors at the papers with no way to see the geese.
- **Goal state** Reach the shore from the landing or open `/?lake=1` directly.
- **Obstacle** Preserve the active view through a slow or failed image request, and restore the
  interactive papers on return.
- **Scale** Six on-demand panoramas. The shore image is 501 KB. Hardware walking remains available.

## 2026-12-25 · Adaptive graphics

- **Initial state** Walking started the same live renderer on every desktop.
- **Goal state** Keep the quick panorama and switch to live graphics where supported.
- **Obstacle** Check the actual WebGL context before requesting models. Keep the view and
  any held keys through the transition, including when a walk interrupts background loading.
- **Scale** Full and balanced modes adjust pixel density during motion. Phones and software
  renderers keep the interactive panorama. Automatic downloads respect Data Saver and 2G.

## 2026-12-25 · Laptop landing

- **Initial state** The landing requested the largest print and cube faces on every screen.
- **Goal state** Make the papers usable sooner on a laptop with software rendering.
- **Obstacle** Overlapping CSS planes dropped a face in Chromium. The planes now meet at their edges.
  The viewer preloads its small modules, chooses images by screen density and defers the moving air.
  A bounding sphere rejects most missed paper hits before the triangle tests.
- **Scale** Rebuilt the panorama from the current sheets and added seven smaller images.
  At 1366 × 768 the opening transfer fell from 2.54 MB to 1.18 MB.
  [Software-rendered landing](examples/54-laptop-landing.jpg).

## 2026-12-24

- The geese are heard near the lake (`honk.js`): three minutes of a recording, looped, silent past
  82 m from the middle of the water and full at the near bank.

- [Geese keep their shadows](examples/51-goose-shadows.jpg) when the visitor turns round to them
  (each is culled by a ball of its own, `fauna.js`), the shadows follow their movements within
  24 m, and a soft contact shade lies under each one ashore (`ANIMAL` in `umbra.js`).

- Geese move in jumps and holds, rattle their feathers and wag their tails, timed from footage
  (`saccade.js`), in place of drifting through their loops; [their eyes](examples/50-goose-eye.jpg)
  mirror the sky (`eye.js`).

- Three Gerstner waves move the pond surface sideways and vertically.
  [Sunlight on the gravel](examples/49-pond-caustics.jpg) moves with the waves and dims under the reeds.

- [Common reeds](examples/48-lake-reeds.jpg) stand along the lake between the cattails, clear of the
  geese (`reeds.js`). The water reflects them. Built by `examples/scripts/woodland-reed.mjs`.

- Geese at the lake: eight where the path first meets the water and three on the south bank,
  on the grass and afloat (`FLOCK` in `habitat.js`). They are placed from the waterline, so
  they keep to the shore if the basin changes. [Preview](examples/47-lake-geese.jpg)
- The [pond and lake](examples/46-pond-cattails.jpg) ripple with the wind.
  Gravel shows through the shallows, where cattails grow in patches and shade the water.

- A [gravel road](examples/43-columbia-lake.jpg) winds around the lake and
  [smaller pond](examples/45-pond.jpg). Columbia Lake elevations shape the hills.
  Ground taps follow slopes, and walkers skirt large stones and stop in the shallows.

- Outside the fixed grove, [lakeside grass and foxtails](examples/44-lakeside-grass.jpg)
  follow the shoreline. Aspens and cedars gather along the banks, with pines
  higher up. Trunks leave a 60 cm margin beside the gravel.

- [Notes and pictures](examples/42-wrapped-notes.jpg) wrap round their trunks and lean with them (`bark.js`, `weather.js`); before, flat
  sheets wider than the trunk stuck out into the air. Bookshelf and Tools stay flat (`board: true`).

- Bark outlines trace trunks only, not boughs, and show only 6 to 9 m from the eye (`NEAR`, `REACH` in
  `silhouette.glsl.js`): close up they stood off thin boughs and aspen trunks as loose strips.

- The first walk fetches 4.64 MB of pine and aspen models, down from 7.40 MB.
  Eleventy generates Meshopt and gzip copies. The original models remain available
  if a browser cannot decode one. The panorama loads neither the models nor the decoder.

- Tall grass and its seed heads glow gold against the sun, as the foxtails do: `backlit` in
  `SETTINGS` (`sward.js`), `BACKLIT` in `foliage.js`. [Before and after](examples/41-backlit-grass.jpg)

- Dust drifts in the sunlight (`air.js`), brightest toward the sun by the phase function of
  GPU Gems 2, chapter 16. The wind shakes a maple leaf loose every few seconds (`flutter.js`), none
  in a calm. The opening picture and the live forest share one wind (`gale.js`).
- Pines keep their needles at a distance instead of closing up into fronds (`FULL` in `foliage.js`).

- [Weathered pages](examples/39-weathered-pages.jpg): the desk's Paper shader now runs through the writing on each sheet;
  edges are uneven, corners curl, and sheets cast contact shadows on the bark behind them.

- The forest is the front page (`src/index.njk`); `/garden/` redirects to it. The desk that was
  there is at `/editions/` (`src/editions.html`). `/dusk/` is gone; its pictures and pipeline are
  in [a-time-of-gifts](https://github.com/exanova-y/a-time-of-gifts), where the directory's link now goes.

- [Backlit grass and foxtails](examples/38-backlit-foxtails.jpg) catch warm sunlight
  through blade tips and seed heads. Each foreground tuft now uses 238 triangles
  instead of 476. The existing tree shadows and root colours are unchanged.

- The [landing panorama](examples/37-panorama-glow.jpg) now renders each face at
  3072 × 3072 with the live Gaussian glow. The papers load first at twice their
  previous width and height. Turning brings in the remaining faces on demand.

- Desktop opens on the panorama and starts the live forest on movement, keeping
  the current gaze. Phones fetch [4K ground detail](examples/35-phone-ground.jpg)
  in visible 1024 px tiles after a downward turn. Rebuild both with `pnpm bake:woodland`.

- A photographed sky with high cloud over the painted one, after GPU Gems 2, chapter 1 (1.6.1):
  `CLOUDS` in `haze.js`, built by `examples/scripts/woodland-sky.mjs`. Its luminous mask is
  `SKY_GLOW` there, for `glow.js`. [Preview](examples/34-sky-dome.jpg)

- Faint Gaussian glow over the woodland (`src/js/woodland/glow.js`), after GPU Gems 2,
  chapter 1: about 1 ms a frame at 1920 × 1200. The photographed sky's own mask of
  glare and bright cloud says where it blooms.
  [Without and with](examples/33-woodland-glow.jpg)

- Far trees match near ones: their cards keep colour and facing and are lit live (`detail.js`),
  where they used to carry full sun from one side. Light through leaves is less orange
  (`foliage.js`). No measurable frame cost. [Before and after](examples/32-far-trees.jpg)

- The [phone landing](examples/31-phone-panorama.jpg) pans through six pre-rendered
  views without fetching the forest models. A sharper inset preserves the print.
  `pnpm bake:woodland` refreshes the images, sheets and link targets together.

- With maples hidden, the grove's piles are on aspens. Pinned columns follow a
  leaning, forking trunk without sinking into it, and hexagons keep clear of
  the quote measured from the leaning trunk, not the foot of the tree.

- [Progressive loading](examples/29-progressive-loading.jpg) brings up the pine,
  aspen and their readable sheets while the rest of the woodland downloads.
  Walking reuses nearby turf and leaf placements in a fixed amount of memory.

- A tree house 14 m from the landing, with Claude on the porch: `treehouse.js`, its plot and
  trunks in `homestead.js`. One fixed maple (cell 2,-2) made room. [Preview](examples/27-treehouse.jpg)
- Fallen leaves lie under whichever broadleaved kinds stand (`SHED` in `litter.js`): gold under
  aspens while maples are hidden, with a tenth red maple leaves among them (`STRAY`). The tree house's canopy is gold too.
- Past where turf is sown the ground takes the grass's colours (`MEADOW` in `terrain.js`), so
  from the tree house the meadow no longer ends in bare dirt. [Preview](examples/30-far-meadow.jpg)
- Its ladder climbs and its decks, stairs, bridges and rooms can be walked (`footing.js`). [Preview](examples/28-bunk-room.jpg)

- Lush grass is now the default at `/garden/`. Compare it with the original
  grass from the path using `?lush=1` and `?lush=0`.

- Golden foxtails grow beside the aspen and in glades. Low olive blades
  give way to crossed grass cards over 4–7 m. [Preview](examples/24-foxtails.jpg)

- Grove pages open on a click: the whole Markdown of the page on a paper
  sheet over the forest (`src/js/grove/reader.js`). The aspen's two pages
  start 0.3 m lower.

- The bookshelf and Tools sheets moved from the spawn pine to an aspen at
  (now at −8.27, −9.04), high on its trunk and half again as large, for the view up through the pine's
  needles; the pine keeps the other five section pages.

- Meadow grass from photographs: near blades wear ambientCG scans; further off, turf is a
  picture of many blades on three crossed cards (GPU Gems, chapter 7); tall grass (a Quixel
  Megascan), dry tussocks (Poly Haven) and seed heads stand where the canopy is open.

- Grove pages are written on the desk's shaded paper: the paper-texture
  shader is drawn once at load and laid under each sheet (`src/js/grove/paper.js`).

- The landing frames both Tools and Bookshelf. Their curved sheets share
  one mesh and use the desk's red and blue feathers. Wrapped links respond
  on every visible line. Phones can pinch to zoom.

- On the spawn pine the bookshelf and Tools swapped places: bookshelf at eye
  level, Tools above it.

- Wind (`wind.js`, after GPU Gems 3, chapter 6): it comes and goes by itself, in light
  winds of half a minute with calms between. Branches swing by how they face it, leaves
  shake, plants bend. Trunks and the boughs the hexagons hang from stay still.
- Mossy rocks lie in patches on the forest floor (Poly Haven "rock_moss_set_01", `sward.js`).

- Grove pages are a quarter larger in the forest and their text is outlined,
  so it reads from the spawn; on a stout trunk the side pages sit on the
  flanks. A pile whose tree has gone no longer takes the other piles down.
  The first quote pile follows its maple to (1.1, −25).

- Grove pages on a slender trunk stack front and back instead of round the
  sides; a slice of trunk that takes in low boughs no longer pushes a sheet
  into the air; hexagons keep clear of the quote pinned to their tree; darker ink.

- Taller hills: the ground rises and falls by up to 1.5 m, from 0.4 m (`TALL` in
  `relief.js`), still level under the front page's sheets.

- The forest floor is a geometry clipmap (GPU Gems 2, chapter 2): three nested grids with
  points 1, 2 and 4 m apart round the eye (`terrain.js`, `rings.js`), heights read from a
  texture in the vertex shader and blended between levels. It replaces the cached 384 m
  tiles with points 3 m apart. The dirt's bumps fade out by 60 m (`falloff.js`). The ground has finer unevenness (`ROUGH` in `relief.js`).
  Dissolving plants now dissolve in the occlusion's depth picture too.

- The Tools sheet in the forest shows the whole list of links however long it
  grows (`list: true`), and on slender trunks a pile's columns stand side by
  side facing the visitor instead of wrapping onto the flanks.

- Cached the repeating terrain and the clearing in `/garden/`. The two shadow maps
  refresh independently, offscreen motion pauses and the renderer sleeps after two
  seconds of stillness.

- Added silhouette clipping to nearby bark in `/garden/`. The shader traces the bark
  colour texture along the view direction. Shadow maps still use the original trees.

- On the spawn maple the bookshelf is now in front, just above Tools, and
  Writing is on the far side of the trunk.

- Grove pages show their Markdown only: the headings added above them
  ("Tools", "Writing", …) are gone.

- Fallen leaves through the whole forest (`litter.js`): thick under maples, in the colour
  of the tree that shed them, dried brown in drifts, dissolving like the grass. The floor's
  plants are now sown one kind a frame, so walking does not hitch.

- The sticky note on the spawn maple is replaced by the Tools sheet itself, at
  eye level, showing the name and seven links of `src/sections/tools.md`;
  links written on any sheet are underlined and open on a tap. The quote about
  hexagons is pinned to the hexagon tree.

- Grass after GPU Gems 2, chapter 1: each tuft is tinted by noise from green to straw
  over a grey blade texture (`tint.js`), and ground plants dissolve through Perlin noise
  toward a vanishing distance of their own instead of popping (`dissolve.js`). Dandelion
  and fern leaves are lit from above, so their undersides are no longer black.

- The visitor arrives facing the maple at (−3.80, −14.48): a sticky note with
  the Curius and Are.na links from `src/sections/tools.md`, and the seven
  section pages round its trunk at different heights (`around` and `sticky` in
  `data/positions-3d.js`). The hexagons follow their tree to (−11.5, −20.5).

- Ground plants: far more grass and dandelions (`SETTINGS` in `sward.js`). The meadow
  pack's grass photographs showed as pale stalks, so the grass is now made tufts of solid
  blades (`examples/scripts/woodland-understory-grass.mjs`), with a lighter turf out to
  60 m. Dandelions went from 0.3 to 2 a square metre, at half the triangles each.

- The ten hexagons hang from a maple's branches on threads (`src/js/grove/hang.js`,
  `hang: true` on their pile in `data/positions-3d.js`); the other six piles
  stay pinned to bark. The page pile that was on that maple moved to the one
  at (−18.87, 10.59).

- Ground: the relief is now a height map (`originals/heightmap.png`, built into
  `src/js/grove/heightmap.js` by `examples/scripts/woodland-ground.mjs`), read along
  the floor mesh's own triangles so nothing floats or sinks. The floor is Poly Haven
  dirt (`forest_ground_06`) in place of leaf litter, and the scattered ginkgo leaves
  are scanned maple leaves (ambientCG LeafSet027).

- Grove piles moved from the ground to tree bark, for now: seven piles, one
  tree each, in ruled columns (`src/js/grove/bark.js`). `data/positions-3d.js`
  stores each pile's start coordinate and keeps the ground places; `lay`
  switches between `"bark"` and `"ground"`.

- Walking in `/garden/` hitches less: after the trees are recounted, the contact shadows
  and the shadow maps are each redrawn on a frame of their own (`scene.js`). The shine
  on ferns and dandelions is a quarter of what it was (`GLOSS.dull` in `foliage.js`).

- Phones draw the forest once, into a panorama of 23 plates (`panorama.js`), and a drag
  turns that picture: under 50 triangles a frame instead of 1.6 million. It is made again
  whenever the forest changes.

- On phones a drag looks every way from the landing, straight up and down included
  (`walk.js`), so they now load the floor's plants too.

- On phones the page behind an open paper no longer slides, the paper's text moves only
  up and down, and a sign says the site is best viewed on a computer (`woodland.css`,
  `grove-reader.css`).

- Phone view of the woodland (`HANDHELD` in `src/js/woodland/bands.js`): the landing's
  view, fixed, fitted to any screen and drawn only when something changes. Nearer
  simplified trees, and no floor plants when the view is above the horizon.
  [Portrait, landscape, tablet](examples/25-phone.jpg)

- Colour map over the woodland, "Kodachrome, open shade" (`MAP` in
  `src/js/woodland/grade.js`), with the tools of GPU Gems 1, chapter 22. Chosen from
  [six candidates](examples/20-colour-maps.jpg); [before and after](examples/21-kodachrome.jpg)

- The woodland's sun moved from azimuth 232, elevation 46 to azimuth 150, elevation 34
  (`src/js/woodland/sunlight.js`), so it lights the trunk and notes the visitor lands
  facing. [Before and after](examples/15-morning-sun.jpg)

- Bark outlines follow the silhouette falloff function of GPU Gems 3, figure 4-8
  (`src/js/woodland/falloff.js`): full width to 55% of their reach, then a straight
  line to nothing at 7 m.

- Woodland lighting, step 5, haze and grade (`src/js/woodland/haze.js`, `grade.js`): the
  sky has a sun and a glow round it, and distance fades to the sky behind each thing
  instead of one flat colour. The grade follows the Shenzhen simulator's, more gently.

- Woodland lighting, step 4, leaves (`src/js/woodland/foliage.js`), after GPU Gems 3,
  chapter 4: sunlight comes through leaves, a soft highlight fades out between 12 and
  36 m, and alpha to coverage smooths their edges. The canvas is now opaque, which
  the smoothed edges need. The chapter's V-shaped leaf normal map is not done.

- Woodland lighting, step 3, ambient occlusion (`src/js/woodland/occlusion.js`,
  `horizon.glsl.js`): ground-truth occlusion at half resolution from a depth picture
  with leaves cut out, applied to the fill light only, with the Shenzhen simulator's
  radius and strength. Pages on bark no longer get a painted contact shadow.

- Woodland lighting, step 2, the sun (`src/js/woodland/sunlight.js`, moved out of
  `ground.js`): warmer and stronger, with a warm fill so shade is readable, a sharp
  shadow map near the eye and a wide one to 130 m, redrawn when trees are recounted.
  This removes the line at 45 m where tree shade stopped.

- Woodland lighting, step 1, contact shadows (`src/js/woodland/umbra.js`), after the
  Shenzhen simulator's `Umbra.tsx`: soft shades at the foot of trunks, sized from
  each model's trunk and laid along the relief, and under the grove's sheets.

- Relief (`src/js/grove/relief.js`): the ground swells by up to 0.4 m, level
  under the pages. Grove leaves and piles follow `heightAt`; the woodland
  floor, trees and camera are wired to it by the forest session.

- A third of the evergreens are thinned out of the computed forest (`stand.js`
  FELLED); aspens and the fixed trees round the landing are kept.

- The forest grows no maples by itself for now (`species.js` HIDDEN), for a green
  to gold palette. Ten young summer-green maples, 8-14 m, are planted by hand
  round the landing (`home.js`); page trees that were maples are drawn as aspens.

- The pine's needle sprays no longer repeat overhead: one photographed spray is
  recomposed into four, and each of the 1,558 cards has its own side, length and
  twist (`examples/scripts/woodland-needles.mjs`).

- Standing geese look up when a visitor comes within 3.5 m and settle again past
  5 m (`fauna.js`); the sitting one stays put.

- Animals (`src/js/woodland/fauna.js`, places in `habitat.js`): five Canada geese
  stand, feed and sit on the tree house's decks, each playing an idle loop while
  in view; still on phones and with reduced motion. `goose.glb` and `robin.glb`
  are built by `examples/scripts/woodland-fauna.mjs`. The goose pack is by Astra,
  under the store's standard licence as reported by the user (`SOURCES.md`).
  Debug mode `/garden/?debug` writes the view into the address (`vantage.js`);
  the visitor now lands looking up through the pine at an aspen that carries
  Bookshelf and Tools; a tap on a sheet is offered to it before walking.

- Maples are now a purchased SpeedTree sugar maple (CGTrader, royalty free, not
  CC; source files kept out of the repo): each leaf its own photographed card,
  two shapes (the tree and its mirror image). Spruce needles are a photographed
  fir spray (Poly Haven); all bark has 2048 px colour and a relief map. Around
  the landing, three aspens and a young spruce were planted by hand and the
  maple that grew through the faced pine's crown was moved to (1.1, -25)
  (`home.js`). `stand.js` remembers trees between counts.

- Maples are now Jagobo's "Maple Trees" (Sketchfab, CC BY) in place of the
  textureless CGTrader mesh, with no recolouring; quaking aspen (same author)
  joins as a fifth tree. The visitor lands 1.8 m from a pine at (-3.80, -14.48)
  that carries the links note; three trees toward the sun were felled and one
  shortened for light (`home.js`). A tap on a link opens it (`walk.js`).

- The trees around the landing are fixed in `src/js/woodland/home.js` (22
  trees, a 64 m square), so things hung on them keep their trees. `stem.js`
  also gives points on a tree's boughs. Ground plants (`sward.js`,
  `understory.glb`) and the floor passed to the ground session.

- Woodland trees are now realistic models built from downloads
  (`examples/scripts/woodland-source.mjs`): sugar maple (CGTrader OBJ with
  ambientCG LeafSet027 leaves and Poly Haven bark), white pine and spruce
  (CGTrader), northern white cedar (Sketchfab, CC BY). The floor follows a
  gentle relief (`src/js/grove/relief.js`), and `stem.js` reports where a
  trunk's bark is. New dev dependencies: `node-unrar-js`, `assimpjs`.

- Woodland controls now follow the Shenzhen walking simulator (`walk.js`): W/S
  walk at 6 m/s, A/D sidestep, arrows turn the head, Shift or double-tapped W
  runs, Space jumps 0.9 m. Lighting is left to another session.

- Woodland (`/garden/`, `src/garden.njk`, `src/js/woodland/`): an endless fall
  forest of sugar maples and eastern white pines (the two most-observed of the
  trees asked for in iNaturalist's Waterloo Region list) at three levels of
  detail, over Poly Haven leaf litter with the Shenzhen simulator's meadow plants.
  The tree models are stylised CC0 stand-ins; realistic ones are still to come.
  three.js 0.187 is checked in under `src/js/vendor/three/`. New dev
  dependencies (three, gltf-transform, meshoptimizer, sharp) serve
  `examples/scripts/woodland-models.mjs`. `node_modules` was reinstalled with
  the pinned pnpm 10 (it had been linked by pnpm 11).

- Grove (`src/js/grove/`, `data/grove.js`, `/grove.json`): the front page's prints,
  sheets and cut-outs lie in heaps on the forest floor of `/garden/`, among
  scattered ginkgo leaves. Each thing's place (x, z, turn) is in
  `data/positions-3d.js`; pages are spread out and turned at most 45° so they
  can be read. The woodland scene calls `layGround`; nothing else
  of the forest is touched here.

- Restored the desk at `/` and moved the magpies directory to `/desk/`.
  The active desk has a captioned Hydra print and Beliefs in place of About,
  and the WebTorrent heart joins the hexagons.

- The homepage magpies start still. The Move checkbox controls flight independently of the music.
- Added the 1994-style home page with an illustrated directory, a gallery
  of linked pictures and WebTorrent badges. Edit the links in `data/homeLinks.json`.

## 2026-12-23

- Added slow smoke behind the homepage with a vendored copy of Pavel Dobryakov's WebGL
  Fluid Simulation, in the colours of `marble-room.jpg`, and a round window onto the
  photograph behind the magpies. It stays still until the Smoke checkbox is ticked.

## 2026-12-22

- Moved the Dusk rendering scripts, CUDA renderers, source paintings,
  example studies and their notes to
  [a-time-of-gifts](https://github.com/exanova-y/a-time-of-gifts).

## 2026-12-19

- Every quote on the homepage links to its own page, `/quotes/<source>/`, instead
  of opening in the reader (`lib/quotes.js`, `src/quote.njk`, `src/css/quote.css`).

## 2026-12-16

- `walkv2/`, a second built copy of `../walking-street` (~39 MB), is gone
  with its passthrough line in `.eleventy.js`. `/walk/` stays.

## 2026-12-15

- `data/positions.json` accepts `//` and `/* */` comments and trailing commas
  (`lib/jsonc.js`), so a graphic can be commented out. `doorway` is back on
  the end-of-2026 desk at its old spot.
- Belikov from Chekhov's *The Man in a Case* (`man-in-a-case`) joins the
  end-of-2026 desk.
- Belikov, the BitTorrent diagram and the crow are grouped on the right, below
  the mountains; the diagram no longer runs off the page and quote-3 sits a
  little lower to make room.
- The 1959–1965 integrated-circuit dies (`integrated-circuits`), last seen on
  the unmerged `19th-century-wip` branch, are back: restored from b68946d.
  Quote-3 (“sometimes worries me”) sits under the crow beside Belikov and the
  BitTorrent diagram; the dies lie just below it, over the desk print's corner.
  Quotes 4–6 form an even row of 17em sheets at the foot of the desk.
- Prince Andrei with the standard at Austerlitz (`andrei-banner`) and an xkcd
  panel, âWatching mountains drift byâ (`mountains-drift`), join the
  end-of-2026 desk, with a BitTorrent swarm diagram (`bittorrent-swarm`)
  captioned `get it on appstorrent.ru` in its original.
- The Tolstoy speech bubble (`quote-1`) is now an ellipse with a dashed white
  outline and white text, padded further in to clear the curved edge.
  It now hangs under the portrait with its tail pointing up; the butterfly
  case moved left to make room.
- Quotes 4Ã¢ÂÂ7 were built but hidden: `quotes.md` has seven passages and the
  end-of-2026 edition placed only `quote-1`Ã¢ÂÂ`quote-3`, and a graphic without a
  `positions.json` entry is hidden. They now lie in a row under the prints.
  A new passage needs its own `quote-N` entry.
- Links on desk sheets are underlined. The sheets are drawn as SVG images,
  where a link is not `:link`, so the browser's default underline was lost;
  `.prose a` and `.slip a` now set it explicitly.
- Nikolai Ge's portrait of Tolstoy writing (`originals/tolstoy.png`, entry
  `tolstoy`) is on the desk. The top quote, from his diary, lies beside it
  (`quote-1`) as a speech bubble: a thin white outline with a tail to the
  portrait, no paper and no paper shader. Any quote becomes one with
  `"bubble": true` in its `positions.json` entry (`src/css/bubble.css`).
- Dementy Shmarinov's 1953 illustration of Pierre with Natasha
  (`originals/pierre.jpg`, entry `pierre`, cropped to the picture) lies beside
  Shelves. Shmarinov died in 1999, so it is probably still in copyright.
- The end-of-2026 soil is 50vw deep instead of 24vw, so the quotes under the
  prints lie on it rather than past the end of the page. The roots keep their
  24vw drawing at the bottom of the band (`--roots` in `editions.css`).

## 2026-12-12

- The soil now dissolves into the frosted picture: its mask fades over the outer
  30% instead of 12%, and in end-of-2026 (no reeds) the roots' ends curl up
  out of the band into that fade (`RISE` in `data/rhizomes.js`, `overflow:
  visible` in `editions.css`), so they thin out with the soil.
- Pictures go on the desk from `positions.json` alone: an entry with
  `"image": "<file in originals/>"` is drawn by `index.html`, and the build
  (`lib/desk-images.js`) makes its WebP. First use: the "Fourier in your heart"
  poster (`fourier`), on the desk under the intro card.
- Nine hexagons cut from a collage (`originals/hex-*.png`, transparent outside
  the hexagon) bob in the top of the rhizome band, each on its own sine curve
  (an edition's `"wave"` in `positions.json`, `lib/desk-wave.js`,
  `css/wave.css`). The 2027 clouds now also drift in end-of-2026, down among
  the hexagons; a graphic's new `"z"` key puts it in front of them (3) or
  behind (1).
- An Antikythera mechanism fragment (`antikythera`), cut from its museum photo
  (dark backdrop and acrylic mount removed), lies as a cut-out in the rhizome
  soil band between the buried memes.
- `"z"` on a positions.json entry sets its layer; the ladder is documented in
  `data/desk.js`. Added a Volta engraving (`volta`, a print on the left of the
  map) and the Lycurgus Cup (`lycurgus-cup`, a cut-out in the soil, `z` 3).

## 2026-12-10

- End of 2026: the tower background is frosted again, blurred and desaturated
  under a pale wash like the original desk photo (`editions.css`). The soil
  band from 2027 lies at the foot of the page with its rhizomes, the
  "rhizome" label and the buried memes (trolley-overgrown, sisyphus, absurd,
  solder, pc, copied into this edition in `positions.json`). It has no reeds
  (`"end-of-2026": []` in `reeds.json`), so `data/rhizomes.js` runs its roots
  between evenly spread points.
- The site is back on the end-of-2026 edition (`ACTIVE_EDITION` in
  `data/desk.js`). That edition now has the RE:ERA tower view as its
  background (`"background"` in `positions.json`) and uses the sharper
  internet picture. The 2027 edition is kept in `positions.json`.
- Desk: a print, sheet, object, slip or plaque shows only if the active edition
  lists it in `data/positions.json`; deleting an entry removes it. Replaces
  the "listed in another edition" and quote-only hiding (`data/desk.js` no
  longer returns `hidden`). The Lem print removed from 2027.
- 2027: all paper sheets are the original brown paper again (the palette
  colour rules are gone from `editions.css`). The six section sheets sit on a
  circle around the window in the background: radius 25vw, centre (50vw,
  33.5vw), each 19em x 14em, clockwise from the top: intro, research, places,
  shelves, friends, writing (`data/positions.json`).
- 2027: the background is void's RE:ERA view down from a tower's iron arches
  (`re-era-tower.webp`): the top 1.4:1 band of the portrait, which leaves out
  the figures at the railing and the signature and links at the bottom
  (original in `originals/re-era-tower.png`). The orrery hall is kept.
- The background painting is shown plain, without the paper shader
  (`shadeBackdrop` is no longer called from `garden.js`; `backdrop-shader.js` is
  kept).
- 2027: the background is Ermakova N.'s orrery hall (XMD contest "A Vintage
  Journey") in place of Levitan's Above Eternal Peace. The contest bar with
  logos, name and email is cropped off, and the sides are trimmed to 1.4:1
  around the orrery so the layout below still lines up
  (`src/assets/desk/vintage-journey.webp`; original in
  `originals/vintage-journey.png`).
- 2027: the soil is labelled "rhizome" in typewriter type at its bottom right, clear of
  the buried memes
  (`.rhizome-label` in `editions.css`).
- 2027: kites and their strings hidden for now (one rule at the end of
  `src/css/editions.css`); their positions are kept.
- 2027 sky: the spinning armillary sphere removed (`src/css/armillary.css`, its
  markup in `src/index.html` and its `garden-stacked.css` hide rule).
- 2027: removed the red sun from the painting again.
- 2027: a red sun, cropped from the top of the Lem print with its black sky cut
  out (`red-sun.webp`), is laid faded (0.5) over the painting's sky, placed as
  `"red-sun"` in `positions.json`. Screen and multiply blends were tried and
  did not work over the shader-drawn painting. The armillary is at 0.25
  opacity. The emerald-wires print is gone from the homepage.
- A faint armillary sphere (opacity 0.2, verdigris sampled from a bronze
  armillary) turns in the sky of any edition with a background painting
  (`src/css/armillary.css`, markup after the backdrop in `index.html`). It is
  made of wheels within wheels: an outer cage with meridians, equator, an
  engraved ecliptic band and the polar axis turns about the vertical axis in
  140s; an inner cage turns about the horizontal axis in 70s; a core turns on a
  slanted axis in 40s. Pure CSS 3D; still under reduced motion.
- Desk: the emerald-wires print removed from `src/index.html` (its image and
  original are still in `src/assets/desk/` and `originals/`).
- 2027: rhizomes in the soil under the reeds (`data/rhizomes.js`, an SVG in
  `index.html`, styles in `editions.css`). Roots leave a plant, run mostly
  sideways and either surface at a plant 15-60vw away or trail off. There are
  three layers: back (thin, dark, dimmed), middle and front (wide, light),
  each root one width, in palette colours. Drawn the same on every build.
- 2027: removed the white line behind the clouds. The sage strip that fades into
  the marsh now starts 1vw above it, solid, since rounding left a 1px row of
  the marsh's pale sky showing.
- 2027 transition: less sage between the two paintings. The 12vw clear strip
  above the soil is gone (`padding-bottom: var(--underground)`), so the marsh,
  reeds, soil and the buried memes all sit 12vw higher (meme `y` values in
  `data/positions.json` lowered by 12vw, same depth below the surface); the
  clouds band follows, and the top painting fades out from 78% to its foot
  instead of 68% to 97%.
- The "am I a robot?" slip is printed on paper by the sheet shader, like the
  sheets. The shader copy now inherits the font size from the original, so
  a relative size such as the slip's 0.85em is not applied twice.
- 2027: an underground band of soil (`--underground`, 24vw, in `editions.css`)
  lies under the marsh; the marsh and reeds stand on it, and the memes
  (trolley-overgrown, sisyphus, absurd, pc) are buried in it.
- 2027 layout: the memes and the "kind" email moved out of the reeds and the
  kite strings into empty parts of the desk (`data/positions.json`):
  `trolley-overgrown` under the red sun, `absurd` below the intro card,
  `sisyphus` and `kind` along the top right, `pc` right of Places; all but
  `trolley-overgrown` are smaller to fit.
- Paper: sheets lose their glow (the radial gradients on `.paper`, and the
  shader light that falls across them from one corner)
  and keep one shader fold, the horizontal crease, evenly lit
  (`src/js/crease-shader.js`, patched from the vendored paper texture).
  The meme prints are no longer shaded at all (`print-shader.js` and
  `data-shade` removed). In 2027 prints have no mount; only the red sun (`lem`)
  and `internet` keep the thin white edge.
- 2027 ground: `src/assets/desk/marsh.webp` re-cut from `originals/marsh.png`
  with the top 172px of painted cloud trimmed (1553ÃÂ510, so 32.8vw tall instead
  of 44vw); the seam gradient and `.clouds` band in `src/css/editions.css`
  moved down to the new top edge.
- Desk positions moved out of `src/css/garden.css` into `data/positions.json`
  (`x`/`right`, `y` per class); `src/index.html` writes them into a `<style>`
  before `garden-stacked.css`. Values unchanged. Width, height and tilt moved
  there too; `src/js/sheet-shader.js` now gives its copy of a sheet the
  measured size, since the sizes are no longer in the CSS it inlines.
- Desk: a Nicky Case print turned 15ÃÂ° counter-clockwise with a "Nicky Case fan"
  strip, and two trolley problem memes at the bottom of the map
  (`nicky`, `trolley-overgrown`, `trolley-professor`);
  full-size sources in `originals/`.
- Desk editions: `data/positions.json` now keeps named layouts, `end-of-2026`
  (the live layout from the last commit) and `2027` (the current one);
  `ACTIVE_EDITION` in `data/desk.js` picks one and hides graphics it leaves out.
  The internet print uses a sharper copy of the same image.
- 2027 edition: five new prints (`lem`, `mitrofanova`, `awa`, `chips`, `yeah`,
  sources in `originals/`) take the places of the six photos, which stay in
  `end-of-2026`; every mounted print in 2027 has a thin white edge
  (`.edition-2027 .print` in `src/css/garden.css`).
- 2027 collage: five more prints (`sunglasses`, `emerald-wires`, `absurd`, `beep`,
  `pc`); 2027 prints now sit nearly straight (tilt within ÃÂ±2ÃÂ°) in mixed sizes,
  stacked down the top corners and clustered at the lower right of the map.
- 2027: two text prints, `solder` (an email, its row of reply buttons cropped
  off) at the top edge of the desk and `kind` at the left edge of the map.
- 2027 background: a photo of ancient ruins (`src/assets/desk/ruins.webp`)
  replaces the frosted desk, drawn through the paper-texture shader
  (`src/js/backdrop-shader.js`); set per edition in `BACKDROPS`, `data/desk.js`.
  The edition class moved from the desk to `<body>` so it reaches the backdrop.
- 2027: a Sisyphus trolley meme (`sisyphus`) between `yeah` and `emerald-wires`.
- 2027: the map below the desk (`open-world.jpg`, the town with the windmill)
  is gone; the ruins background runs the full length of the page instead. The
  map stays as an invisible spacer so the page length and vw positions hold.
- Background per edition is now the `"background"` key in `data/positions.json`
  (`BACKDROPS` in `data/desk.js` is gone); 2027 uses `bronze-age.webp`.
- `quote-4` (the fourth passage of `quotes.md`, added since the last commit) had
  no position and spread across the top of the page; it now has a place at the
  lower right in 2027, with `trolley-professor` and `pc` moved below it.
- 2027: removed the Nicky Case print and its "Nicky Case fan" strip, and the
  `yeah` save-dialog print, and the `awa` painting.
- 2027: background is now Levitan's Above Eternal Peace. The Ancient Greek palette
  is stored in `data/palette.json` and written as CSS variables (`--herbalist`,
  `--sage-green-grey`, Ã¢ÂÂ¦); 2027 uses it for the ink and the page colour.
- 2027: the painting is shown whole at full width (its own proportions, a short
  fade at the foot) instead of cropped to fill the page; a plaque reads "over
  eternal peace" in Cambria (`"backgroundTitle"` and `"plaque"` in
  `positions.json`). All 2027 text is set in Cambria; the sheet shader now copies
  each sheet's own font instead of assuming Fira Code. 2027-only styles moved to
  `src/css/editions.css`.
- 2027: the green page below the painting is a tiled circuit board, and the
  painting's lower third fades into it. The tile (`src/assets/desk/pcb.svg`) is
  the copper layer of a real FM transmitter board, "TransmitterFM-Copper.svg"
  from Wikimedia Commons (public domain; original in `originals/`), with the
  page frame removed and palette colours. Rules in `src/css/editions.css`.
- 2027: cranes fly across the desk instead of drifting leaves (`src/js/cranes.js`;
  `crane.webp` and two sandhill cranes split from `originals/cranes.png`). A flock
  of five to nine shares a heading; each bird is mirrored to face it and flies from any height to any other
  along a sine wave, banking with the slope. end-of-2026 keeps the leaves.
- 2027: silver birches (`silver-birch.webp`, the `"ground"` key in
  `positions.json`) stand at the foot of the page instead of the circuit-board
  tile, repeating sideways on very wide windows. Two layers of generated cloud
  (`src/assets/desk/clouds.svg`) drift in opposite directions over the seam where
  the painting fades out. `pcb.svg` is kept but no longer used.
- 2027: a reed bed of bulrushes, reeds and plume grass sways along the foot of the
  page, in front of the birches and behind the desk (`data/reeds.json`, styles in
  `editions.css`). The page is 12vw longer to give it a clear strip. White
  backgrounds were cut out of `bulrush` and `reed`; originals in `originals/`.
- Internet memes (internet, trolley-overgrown, sisyphus, absurd, pc) are
  printed on lightly folded paper by the paper shader (`src/js/print-shader.js`,
  `data-shade` in `index.html`). Each is drawn once and its picture replaced by
  the snapshot, since a page keeps only about 16 WebGL contexts and the sheets
  and backdrop already hold 12.
- 2027: deleted the mitrofanova and sunglasses prints from the homepage.
- 2027: removed the bottle and compass from the edition (still in end-of-2026).
  Deleted the trolley-professor print and the spyglass from the homepage,
  since neither edition placed them any more.
- 2027: the background painting has no paper folds. Clouds are now switched on
  per edition with `"clouds": true` in `positions.json`. Removed the chips
  print. The memes (trolley-overgrown, sisyphus, absurd, trolley-professor, pc)
  sit in one row along the bottom, with quote-4, quote-5 and emerald-wires moved
  up to make room. The reed bed has 31 plants instead of 15.
- 2027: paper sheets take turns between flat herbalist, flat honey-haven and the
  original brown paper (gradients kept on that one only). The sheet shader now copies each sheet's computed
  background, since it inlines only `garden.css`. Favourite ale was tried as a
  third colour and left out because the ink was hard to read on it.
- 2027: removed Nadia, the globe, the quill with its torn paper (it also opened
  Writing), the three feathers and both ginkgo leaves from the edition; they
  remain in end-of-2026. Removed the `beep` print from the homepage.
- 2027: a salt-marsh painting (`marsh.webp`) replaces the silver birches as the
  ground. It spans the page width and stands 44vw tall, about two-thirds of the
  birches' height; the cloud band moved down to its top edge.
  `silver-birch.webp` is kept but no longer used.
- 2027: a great blue heron stands still in the reed bed (`heron.webp`, the last,
  frontmost entry in `data/reeds.json`), and a pair of flying herons
  (`herons-flying.webp`, one picture since the birds overlap) joins the crane
  flocks in `src/js/cranes.js`.
- A quote passage with no entry in the edition is hidden instead of stretching
  across the top of the desk; `quote-5` now has a place. The sheet shader skips
  hidden sheets and catches errors per sheet.
- Fix: no sheet was paper-shaded. `![""]` on the NFC picture in
  `src/sections/technologies.md` rendered an attribute named `""`, which made the
  Technologies sheet's SVG copy invalid XML, and one failed sheet stopped all
  of them. The alt is now `![]`, and `shadeSheets` draws each sheet on its own,
  so one failure leaves only that sheet flat.

- Desk: a print of the "product of the internet" meme on the lower left of the map
  (`.internet` in `src/css/garden.css`, replacing the unused `.meme` rule); full-size
  source in `originals/product-of-the-internet.jpg`.

## 2026-12-05

- Which Markdown file feeds each homepage sheet (and the quotes) is now set in
  `data/sources.json`; `data/homepage.js` reads it on every build.

## 2026-12-03

- `/walk/`: the Huaqiangbei walking street (three.js), built in `../walking-street` and copied to
  `walk/`; `.eleventy.js` passes the folder through.

## 2026-12-01

- Desk: a paper slip under the intro card, "grokking the continents", offers a
  consultation session and opens an email with that subject and a three-question
  template (`.slip` in `src/css/garden.css`). It also appears in the stacked layout, after the intro.
- The slip's text and email link moved from `src/index.html` to
  `src/sections/service.md`.
- Desk: the intro sheet and the dark feather sit lower; the blog roll moved to the
  lower left, over the torn pages and kites.

## 2026-11-23

- `/feed/`: a plain text list of the digest's `reads.xml` items (title, date
  and categories, summary, link, source post), black on white with no bold or
  italics. Data in `data/reads.xml`, parsed by `data/reads.js` with cheerio.
- `/feed/` topic checkboxes (applied physics, lab instrumentation, ultrasound,
  engineering), all on by default; an item shows while any of its topics is
  checked. Old `physics` tags read as `applied physics`.
- `/feed/` ends with a "helpful websites" list (names and URLs in the page's
  front matter).
- Desk: a "site feed" paper strip by the spyglass eyepiece links to `/feed/`
  (`.feed-label` in `src/css/garden.css`). Like the other objects, it is
  hidden in the stacked layout.

## 2026-11-04

- Technologies: the Projects lines are now eight pictures, one per piece, set
  as a grid of small tilted prints. A Markdown list whose items are images
  becomes the grid anywhere in `.prose` (`src/css/garden.css`), three across,
  two below 600px. Tiles are 400px square WebPs in
  `src/assets/images/technologies/`.
- Dropped from Technologies: arXiv wars, arXiv RAG, Chem-0, NFC at currents.fm
  and microdrone assembly. The NYC neuromodulation notes moved to Writing,
  beside the Early May observelog.
- The Focused ultrasound link pointed at `/pages/eraly-may-observelog/`; it is
  `/pages/early-may-observelog/`.

## 2026-10-15

- `/writing/long/` has no navbar: `hideNav: true` in its front matter makes
  `layouts/forest.njk` skip `forest-nav.njk`.
- The highlights section is renamed `long` throughout: `src/long/`, category
  `long`, collection `long`, title "Long", `wallpapers/long.webp`, and
  `src/writing/long.njk`. Notes are served at `/long/<slug>/`, the section at
  `/writing/long/`, and `data/related.json` is rekeyed to match. `src/_redirects` sends the old `/highlights/`, `/favs/`
  and `/writing/highlights/` addresses there with a 301.

## 2026-10-14

- `/writing/lab-notebook/` composed every note on the site; its
  `collectionName` was `notes` and is now `lab`, so it shows the 26 lab notes.
- The author is Yoyo again everywhere published (front matter, bylines,
  `data/person.json`, `post.njk`, and the scripts in `unpublished/`).
- No Markdown page (notes, highlights, about) shows the site navbar any more:
  `post.njk` no longer includes `forest-nav.njk`. Only the composed section,
  tag and archive pages keep it.
- `/writing/` no longer has the site navbar.
- Image paths: `notes-on-growing-neurons.md` pointed at `plates.png`; the file
  is `plates.jpg`. `src/assets/noesis-gallery/` is now `yoyo-gallery/` (its
  `noesis.jpg` is `yoyo.jpg`), with `unpublished/gallery.html` updated.
- The table of contents on reading pages is set in Open Sans, like the prose.
- Images were missing locally (the MEA photos among them): 311 assets were
  Git LFS pointer files that had never been downloaded. `git lfs pull` fetched
  them; the live site already had the real files.
- `\$` in Markdown is a literal dollar again: `.eleventy.js` wraps it in
  `<span class="dollar">` so KaTeX no longer turns "\$10k - \$50k" (and other
  pairs of prices) into a formula.

## 2026-10-13

- The intro card opens in the reader like the other sheets, showing all of
  `src/about.md`. The card keeps its short text; the full page rides along in
  a hidden `.sheet-full`, which `openSheet` prefers over `.sheet-body`.
- Quotes: each blank-line-separated passage in `src/sections/quotes.md` (moved
  from `src/quotes.md`, where 11ty would have published it as `/quotes/`) is a
  sheet on the map that opens in the reader. `garden.css` has places for three
  (`.quote-1` to `.quote-3`). A `meme` print and a `crow` object join them.
- Two Chinese kites (`kite-phoenix`, `kite-swallow`) fly at the left of the map
  below the desk, above the drifting leaves, with dashed strings that
  sag to one point on the left edge. They follow a 7 second `soar` cycle that
  rises, falls and leans. A yellow and a rainbow ginkgo leaf lie by the train
  and friendship prints.
- The desk's own feathers and leaves no longer bob; they float up on hover.
- A drifting leaf's shadow now stays to the lower left however the leaf turns:
  it is a blackened copy of the image at a fixed offset (`.drifter .shade`),
  not a drop-shadow that rotated with the leaf.
- The intro card is longer and sits higher, and Shelves is wider and lower,
  beside the Blog roll, so the card's last line shows.
- Three more prints (`train`, `friendship`, `desk`) lie on the lower half of
  the map below the desk. Their offsets are `80vh + N vw` so they follow the
  map, which is sized by width, on any landscape screen.
- Cleanup: every homepage sheet is now Markdown. The intro and the hand-written
  part of Writing moved to `src/sections/intro.md` and `src/sections/writing.md`;
  `writing-index.njk` keeps only the generated list of notes. Section files are
  no longer also published as pages under `/sections/`.
- `src/_includes` moved to `templates/` and `src/_data` to `data/`, so `src`
  holds only what is published.
- Six pages nothing linked to (accelerando, vibes, psychosis, join, gallery,
  pages/readlog) moved to `unpublished/` with the eleven scripts and one
  stylesheet only they and the old archive pages used. The root `archive/` and
  `src/archive/` were removed.
- `eleventy.home.cjs` merged into `.eleventy.js`; `open-world.jpg` moved to
  `src/assets/desk/`.
- Feathers bob on a 2 second sine cycle, and gusts of one to five extra
  feathers blow from the top left corner to the lower right about every 15
  seconds (`src/js/drift.js`).
- Hover groups: the quill lifts with Writing, and the compass and spyglass with
  Places traversed; a grouped object also opens its sheet. Other loose objects
  no longer react to hover; sheets and prints still do.
- The intro sheet is now a small calling card (name, Discord, email, a link to
  the about page); it no longer renders
  `src/about.md` and its links work in place instead of opening the reader.
- Writing, Technologies, Shelves, Friends and Places sit lower on the desk, with
  Friends and the spyglass running past the bottom of the first screen.
- Each feather has a `--phase` offset into the bob cycle.
- The page scrolls. The blurred wash under the desk thins to bare paper and
  breaks up along a watercolour bleed (`src/assets/desk/wash-edge.svg`), below
  which `open-world.jpg` appears sharp at full width.
- Homepage replaced: the BSP tiling workspace and icon rail gave way to a desk
  of scattered paper sheets, prints and instruments (`src/index.html`,
  `src/css/garden.css`).
- Section Markdown is rendered by 11ty directly into the sheets instead of into
  `<template>` elements.
- Sheets on the desk are redrawn through the Paper `paper-texture` shader
  (`src/js/sheet-shader.js`). The seven modules it needs from
  `@paper-design/shaders` 0.0.81 (Apache-2.0) are checked in under
  `src/js/vendor/paper-shaders/`; copying them from `node_modules` at build time
  did not survive the Cloudflare Pages build.
- Added a paged reading sheet (`src/js/reader.js`, `src/css/reader.css`) and a
  stacked layout for narrow screens (`src/css/garden-stacked.css`).
- Removed `src/js/icons.js` and `src/js/tiling.js`, which nothing uses now.
- Desk images exported at web size to `src/assets/desk/` (about 810 KB in total).
- Added a butterfly case, a bottle and to the desk objects.
- Project root tidied: the old pre-11ty site (root `index.html`, `css/`, `js/`,
  `sections/`, `content/`, `assets/`, old rendered posts) moved to
  `archive/legacy-root/`; source art moved to `originals/`.
- Technologies sheet shows plain Markdown; the tree renderer was removed.
