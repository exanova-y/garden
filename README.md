Layout:
- `src/` — only what is published (11ty input): pages, notes, homepage
  sections, styles, scripts and assets; `_site/` is the output
- `templates/` — layouts and includes; `data/` — site data, including the Curius
  bookmark files written by `scripts/`
- `lib/`, `.eleventy.js` — build code and configuration
- `scripts/` — Curius bookmark fetching and embedding
- `examples/` — screenshots and standalone layout studies
- `originals/` — full-size source art; web-sized copies live in `src/assets/desk/`

Run:
- `git lfs pull` once after cloning: images, GIFs and PDFs are stored in Git LFS
  (`.gitattributes`), and without it they are 130-byte pointer files that
  browsers show as broken images
- `pnpm install` once, to fetch dependencies
- `pnpm start` serves the site at http://localhost:3000 and rebuilds on save
- To check the desk music, open [the desk](http://localhost:3000/editions/) and click a sheet if autoplay
  is blocked. The lower-left speaker pauses or resumes the loop. The player
  (`templates/ambient.njk`, `src/js/ambient.js`, `src/css/ambient.css`) uses
  `src/assets/ambient.mp3` and saves position and pause state in the tab.

### Woodland: the front page

Run `pnpm start` and open [the garden](http://localhost:3000/). It is an
endless fall forest of the Waterloo Region's maples, eastern white pines, white
spruces, northern white cedars and quaking aspens over
dirt, with grass, dandelions and ferns, thickest in the glades. No text is drawn.
Controls follow the Shenzhen walking simulator: W/S walk, A/D sidestep, arrow keys or
a drag turn the head, Shift or a double-tapped W runs, Space jumps. A tap or click on
the ground walks there.
[Preview](examples/05-woodland.jpg)

Open [Woodland light](examples/53-woodland-light.html) directly in a browser or
view the [four-page PDF](examples/53-woodland-light.pdf). Each pair shows the
earlier view on the left and the lighting change on the right.

The [automatic view](http://localhost:3000/) opens on the panorama. After the visible
faces decode, a desktop browser with hardware WebGL 2 can load the live forest behind it.
The switch preserves the current gaze and waits for an open sheet or drag to finish.
WASD, Space or a ground click can enter early. Data Saver and 2G connections wait for
that input. [Start beside the geese](http://localhost:3000/?lake=1) to walk from the shore.

Touch devices and browsers without accelerated WebGL load the [software view](examples/57-software-walk.jpg)
on a ground tap or movement key. It uses the same walker with simpler vegetation,
still geese and baked lighting. Try [software mode](http://localhost:3000/?quality=software)
with W, A, S, D or a ground click. Drag to look around.
Run `pnpm bake:woodland --lake` to regenerate the shore preview. Run
`node examples/scripts/woodland-surface.mjs` after terrain changes and
`node examples/scripts/woodland-cards.mjs` with `pnpm start` running after model changes.

Compare [full](http://localhost:3000/?quality=full), [balanced](http://localhost:3000/?quality=balanced)
and [panorama](http://localhost:3000/?quality=panorama). Hardware limits still apply.
Inspect `document.documentElement.dataset.graphics` for the active mode. Balanced mode
uses lighter grass, a 2048 px wide shadow map and a 320 m tree range. Both live presets
adjust resolution during movement. Run `node --test tests/graphics.test.mjs` to check selection and scaling.

For the immediate renderer and fixed-resolution captures open [the live view](http://localhost:3000/?live=1).
The pine, aspen and their sheets appear while the other species, ground plants and tree house load.
[Compare the first sheets with the completed view](examples/29-progressive-loading.jpg).

`pnpm build` and `pnpm start` pack the first two tree models with Meshopt and gzip.
When the live forest starts loading, look for `pine.glb.gz`, `aspen.glb.gz` and `meshopt.js` in
DevTools. The browser can fall back to each original GLB independently.
Run `node --test tests/first-walk.test.mjs` to compare both detail levels and textures.

Walking reuses turf and fallen leaf placements in a fixed grid, about 5 MiB
with lush grass. Phones skip that allocation. Run `node --test tests/streaming.test.mjs`
to compare cached and fresh placements and check that staged loading preserves every sheet.

To check idle rendering, stop walking for two seconds, then turn or tap the ground.
Offscreen grove animation pauses immediately. The frame loop sleeps once visible
motion settles and wakes on input, resize, texture loads or tab return.

The trees are built from models downloaded to `~/Downloads` (sources, authors and
licences in `src/assets/woodland/SOURCES.md`; the cedar is CC BY and needs its credit
kept, as do the maple and aspen). To rebuild one:
`node examples/scripts/woodland-source.mjs maple` (or `pine`, `spruce`, `cedar`,
`aspen`). A new species is an entry in that script's config and in
`species.js`.

- Outside the landing, `stand.js` uses the terrain to leave a grassy shore,
  group cedars and aspens on the banks and favour pines on higher slopes.
  With `pnpm start` running, open [the lakeside bend](http://localhost:3000/?x=-72&z=40&yaw=1.4&pitch=-0.10&wind=0).
  [Preview](examples/44-lakeside-grass.jpg)
  Run `node --test tests/vegetation.test.mjs` to check the planting and road clearance.
- The trees in the 64 m square around the landing are written down in
  `home.js`, so the pages and hexagons hung on them (`src/js/grove/`) keep their
  trees when the rest of the forest is retuned. Edit a tree there to change it.
- Levels of detail (`bands.js`): as downloaded within 45 m, simplified to 130 m,
  two crossed flat cards to 420 m, where fog closes. The cards are photographed
  from the simplified model in the browser at load: colour and facing, not light, so
  the sun lights a card where it stands. [Before and after](examples/32-far-trees.jpg)
- The [pre-rendered panorama](examples/37-panorama-glow.jpg) opens on desktop and touch.
  A preview and the papers load first. A [1366 × 768 laptop](examples/54-laptop-landing.jpg)
  at 1× uses an 832 × 1040 crop and 1792 px faces. Higher pixel densities and
  touch screens can use the 1536 × 1920 crop and 3072 px faces. Each face loads
  as it approaches the screen. [On phones](examples/31-phone-panorama.jpg),
  drag to turn, pinch to zoom and tap a page or an underlined link.
  [Look down](examples/35-phone-ground.jpg) and pause for 120 ms to load the
  visible tiles of the 4096 × 4096 ground. The smaller image stays underneath.
  Custom positions and grass samples still use the renderer.
- With `pnpm start` running, use `node examples/scripts/woodland-laptop.mjs` to check
  the landing with GPU acceleration and WebGL disabled. It checks the image requests,
  verifies movement, jumping, touch, reading and idle suspension, and checks six views for missing faces.
  To regenerate just the smaller images, run `node examples/scripts/woodland-compact.mjs`.
- After changing the forest, lighting, colour grade or sheets, run `pnpm bake:woodland`
  from the project root. If Chromium is missing, install it once with
  `pnpm exec playwright-core install chromium --only-shell`. The baker uses a
  temporary Eleventy build. Run `pnpm start` and reload `/` in touch
  emulation to check that no GLBs or Three.js are fetched. Filter the Network
  panel by `ground-` to check tile requests. Run `node --test tests/phone.test.mjs`
  to check tile coverage, camera alignment and printed links.
- Sunlight (`sunlight.js`): direction, colour and strength are in `sun.js` and `BEAM`, the light in the
  shade in `FILL`, and how much a shadow takes away in `SHADE`. Shadows are sharp within
  24 m, softer to 130 m, then fade to an even shade. [Before and after](examples/08-sunlight.jpg)
  Following [SpeedTree §4.3.2](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-4-next-generation-speedtree-rendering),
  the two maps refresh independently. The near map follows every 2 m and tracks
  swinging paper at up to 8 Hz. A tree census every 4 m refreshes both maps.
- Sky, haze and colour: sky colours, the photographed clouds over them (`CLOUDS`; rebuild with
  `node examples/scripts/woodland-sky.mjs`), the sun's glow and how thick the air is are at the
  top of `haze.js`; exposure, contrast, saturation and warmth at the top of `grade.js`.
  `MAP` there is the colour map over the finished picture. [Before and after](examples/21-kodachrome.jpg)
  [Before and after](examples/13-haze.jpg)
- Leaves (`foliage.js`): `THROUGH` is the sun coming through a leaf, `GLOSS` its shine
  near by, `REGAIN` how much far foliage is thickened. [Before and after](examples/11-leaf-light.jpg)
- [Bark outlines](examples/12-bark-silhouette.png) use a WebGL 2 adaptation of
  [GPU Gems 3 §4.2](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-4-next-generation-speedtree-rendering).
  The shader estimates height from bark brightness. Detail comes in 6 to 7 m
  from the eye, is gone by 9 m, and receives shadows. The original trees cast them. With `pnpm start` running, open
  [the close maple view](http://localhost:3000/?x=-3.77&z=-24.65&yaw=0&pitch=0.03).
- Glow (`glow.js`): a Gaussian-blurred copy laid thinly over the finished picture, a
  little stronger round bright sky. `DIFFUSE`, `BLOOM` and `SIGMA` there set how much and
  how wide. The baker renders beyond each edge so the glow crosses the seams.
  Open `/?glow=0` to turn it off in the live view.
  [Without and with](examples/33-woodland-glow.jpg)
- Ambient occlusion (`occlusion.js`): darkens the fill light, never the sun, in creases,
  crowns and tufts within 38 m. `SPREAD` is how far things shade each other, `STRENGTH`
  how much. [Without, with, and alone](examples/09-ambient-occlusion.jpg)
- Contact shadows (`umbra.js`): a soft shade at each trunk's foot within 130 m and
  under each sheet, print and cut-out lying on the ground. Darkness and width are `depth`, `reach` and `spread` in
  `TREE` and `SHEET` at the top; `ANIMAL` is the shade under each goose ashore
  ([before and after](examples/51-goose-shadows.jpg)). [Without and with](examples/06-contact-shadows.jpg)
- Wind (`wind.js`): follows [GPU Gems 3, chapter 6](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-6-gpu-generated-procedural-wind-animations-trees),
  without its branch skeletons or trunk sway. It comes and goes by itself (`SPELL` in `gale.js`).
  `FORCE` sets how hard; `/?wind=0` is still, `?wind=2` twice as hard.
- Air (`air.js`): dust in the sunlight, and a leaf now and then while the wind blows.
  [Twenty moments of one gust, stacked](examples/40-drifting-leaves.jpg)
- [Tree house](examples/27-treehouse.jpg), where Claude lives: [see it](http://localhost:3000/?x=-5&z=-1&yaw=-1.25&pitch=0.25).
  Walk into its ladder to climb, and into the gap at the top to come down.
  `HOUSE` in `homestead.js` places it, `LAMPS` and `PORCH` in `treehouse.js` light it and place Claude.
  Rebuild: `node examples/scripts/woodland-treehouse.mjs` (needs `tree-house.zip` in `~/Downloads`).
- Gravel ways follow the real tracks, traced from half-metre lidar at 1 : 2.5 and drawn at life width
  ([trace and views](examples/58-lidar-trails.jpg)). To move or add one, edit `WAYS` in
  `examples/scripts/columbia-trails.py` and run `uv run examples/scripts/columbia-trails.py`, then
  `node examples/scripts/woodland-surface.mjs`. The south shore and the join across the land's repeat are invented.
- Run `pnpm start` and open [the trail](http://localhost:3000/?x=2&z=-80&yaw=2.8&pitch=-0.12&wind=0),
  [the causeway](http://localhost:3000/?x=-60&z=-131&yaw=2.7&pitch=-0.2&wind=0)
  or [the pond](http://localhost:3000/?x=-7&z=-108&yaw=1.59&pitch=-0.13&wind=0).
  [Trail preview](examples/58-lidar-trails.jpg) · [Pond preview](examples/45-pond.jpg)
  Run `node --test tests/outcrops.test.mjs` to check shore access, the road and boulder collisions.
- With `pnpm start` running, [stand among the cattails](http://localhost:3000/?x=-20&z=-101&yaw=1.25&pitch=-0.18).
  Three gentle Gerstner waves carry a tiled height map and finer ripples, following
  [GPU Gems, chapter 1](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models).
  [Look down into the shallows](http://localhost:3000/?x=-20&z=-101&yaw=1.25&pitch=-0.53)
  to see sunlight refract onto gravel. The caustics adapt
  [chapter 2](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-2-rendering-water-caustics)
  to the morning sun. Add `&wind=0` for the [still view](examples/49-pond-caustics.jpg).
  Run `node --test tests/pond.test.mjs` to check the wave mesh, seams, wind and planting depth.
- [Common reeds](examples/48-lake-reeds.jpg): `reeds.js` sets where they stand and their colour. Rebuild with
  `node examples/scripts/woodland-reed.mjs`; [stand behind them](http://localhost:3000/?x=-28&z=-18&yaw=1.5&pitch=0).
- [Foxtails beside the aspen](examples/24-foxtails.jpg) grow in sunlit patches.
  Open [the still view](http://localhost:3000/?x=-8.76&z=-11.49&yaw=3.652&pitch=-0.28&wind=0)
  or drop `wind=0` to see them bend. [Backlighting](examples/38-backlit-foxtails.jpg)
  follows the bends in the double-sided blades and the bristles on each seed head.
  Both receive tree shadows and stay out of the shadow maps.
  Crossed grass cards fade in from 4 to 7 m.
- [The garden](http://localhost:3000/) opens facing the aspen with lush grass by default.
  With `pnpm start` running, compare [lush grass](http://localhost:3000/?lush=1)
  and [original grass](http://localhost:3000/?lush=0) from the same spot.
  Both links face the path unless you set `yaw` or `pitch`.
  [Preview](examples/26-lush-grass.jpg)
- To rebuild `understory.glb`, run `node examples/scripts/woodland-understory.mjs`.
  It fetches Poly Haven models and expects the Foliage001, 002, 003 and 006 PNG archives,
  `tall_grass_rbekp_high.zip` and `rudbeckia-flower.zip` in `~/Downloads`.
- To frame a picture: `/?x=20&z=-60&yaw=2.2&pitch=0.12`.

```
src/
├── index.njk              The page: one canvas
├── first-walk.11ty.js     Builds the two packed trees and the browser decoder
├── css/woodland.css
├── assets/woodland/       maple, pine, spruce, cedar, understory, treehouse (.glb), dirt*.webp, leaves/, SOURCES.md
│   ├── cards.webp         Tree, plant and goose photographs for software rendering
│   ├── surface.avif       Ground colour and shade for software rendering
│   └── panorama/           Six AVIF faces, 16 ground tiles, preview.jpg, print.webp and sheets.json
│       ├── compact/        Smaller versions of the six faces and foreground print
│       └── lake.avif       Opening view for the lake link
└── js/
    ├── vendor/three/      three.js 0.187 and its glTF loader (MIT)
    └── woodland/
        ├── scene.js       Entry: renderer, loading, frame loop
        ├── loading.js     Landing trees and pages first, then the remaining species
        ├── first.js       Starts the first tree downloads and handles decompression and fallback
        ├── vantage.js     Landing and grass preview angles, debug camera coordinates
        ├── species.js     The trees: file, heights, leaf colours, shares
        ├── stand.js       Tree placement and canopy cover by elevation
        ├── home.js        The fixed trees around the landing
        ├── homestead.js   The tree house's plot and trunks (no three.js)
        ├── footing.js     What feet stand on and walk into: ground, decks, walls, ladder
        ├── treehouse.js   The tree house, its lamplight, and Claude
        ├── bands.js       Distances of the three levels of detail
        ├── detail.js      Photographs trees onto far cards
        ├── census.js      Draws every tree in sight at its level
        ├── stem.js        A trunk's foot, centre and radius at any height
        ├── sward.js       Grass, dandelions, ferns, logs, rocks: density and reach of each ([preview](examples/19-meadow.jpg))
        ├── outcrops.js    Sparse boulders and their footprints for walkers
        ├── lake.js        Refraction, caustics and reflections of sky, banks, trees and cattails
        ├── waves.js       Gerstner displacement, surface tangents and tiled ripples
        ├── cattails.js    Curved leaves, seed heads and a height map of nearby clumps
        ├── reeds.js       Where common reeds stand and how far they have turned
        ├── placement.js   Bounded cache of turf and fallen leaf transforms and colours
        ├── litter.js      Fallen leaves: under which kinds they lie and their colours (SHED, FALL, BLOWN)
        ├── wind.js        Branches, leaves and plants in the wind (FORCE, LONG, BRANCH, SHAKE)
        ├── gale.js        When it blows and which way, for the forest and the air
        ├── air.js         Dust catching the sun, over the picture (DUST, STIR)
        ├── flutter.js     Leaves the wind shakes loose (LEAF: `every` is how rare)
        ├── tint.js        Grass colour: patches from green to straw (AGES, JITTER)
        ├── dissolve.js    Plants fade through noise with distance (ONSET, PATCH)
        ├── ground.js      Floor, sky and fog
        ├── terrain.js     The floor: a geometry clipmap of levels 0, 1, 2 (LEVELS), heights on the GPU; grass-coloured far off (MEADOW)
        ├── rings.js       The flat blocks, seams and trims the levels are laid from
        ├── sunlight.js    The sun, its two shadow maps, and the fill light
        ├── sun.js         Where the sun stands (no three.js)
        ├── haze.js        The sky, the sun in it, and distance fading into both
        ├── grade.js       Colour balance over the lit scene
        ├── foliage.js     Light through leaves, grass blades and foxtail bristles
        ├── viewer.js      CSS panorama, gestures and sheet interaction
        ├── graphics.js    WebGL capability checks, rendering presets and frame timing
        ├── controls.js    Keys and turning rates shared with the walker
        ├── enter.js       Transition from panorama to continuous walking
        ├── software.js    On-demand CPU rendering and frame scheduling
        ├── raster.js      Textured triangles, clipping and depth buffer
        ├── objects.js     Tree house and interactive paper meshes
        ├── landscape.js   Terrain patches, trees, plants and birds
        ├── tiles.js       Ground tile layout and visibility
        ├── cube.js        Face angles, camera projection and sheet hit testing
        ├── panorama.js    Offscreen views for live phone previews
        ├── falloff.js     How a detail leaves with distance (GPU Gems 3, figure 4-8)
        ├── silhouette.js  Shared bark geometry for nearby trees
        ├── silhouette.glsl.js  Find and clip the outline (WIDTH, NEAR, REACH, TOP)
        ├── occlusion.js   Ambient occlusion on the fill light
        ├── glow.js        Faint Gaussian glow over the finished picture
        ├── horizon.glsl.js  Its shaders
        ├── umbra.js       Contact shadows under trunks, sheets and animals
        ├── models.js      Reads tree and meadow files
        └── walk.js        WASD, arrows, run, jump, drag and tap
examples/scripts/
├── woodland-source.mjs    Download → species file: unpack, convert, assign maps
├── woodland-leaves.mjs    Maple leaf card from CC0 scans; thickens or thins crowns
├── woodland-models.mjs    Writes the two levels of detail
├── woodland-treehouse.mjs  Builds the tree house from its download
├── woodland-sky.mjs       Builds the sky's photograph and glow mask (fetches Poly Haven)
├── woodland-understory.mjs  Builds the ground plants, leaves and rocks
├── woodland-understory-grass.mjs  Builds double-sided ribbons for the foreground
├── woodland-panorama.mjs  Bakes the landing, ground tiles and tap targets from the live scene
├── woodland-compact.mjs   Derives smaller images from the same bake
├── woodland-laptop.mjs    Checks the landing and software walk in Chromium
├── woodland-cards.mjs     Photographs tree, plant and goose models
├── columbia-trails.py     Traces the gravel ways from lidar
├── woodland-surface.mjs   Bakes terrain colours and shadows
└── woodland-understory-foxtail.mjs  Generates foxtail stems, leaves and bristled seed heads
```

Run `node --test tests/*.test.mjs` to check placement, bark geometry, terrain seams,
shadow updates and animation visibility.

### Animals in the woodland

Eleven more are at the lake, on the bank and afloat (`FLOCK` in `habitat.js`:
a bearing from the middle of the water and metres up the bank from its edge;
[Preview](examples/47-lake-geese.jpg)). Five Canada geese stand on the tree house at `/` (three on the porch, one
on the tent platform, one by the rope bridge), moving while in view.
[Preview](examples/21-woodland-geese.jpg). Come within
3.5 m and the standing ones look up and watch you with one eye.

They move as geese do on film: the head is held dead still, then jumps to a new angle in
0.1 to 0.4 s after a pause of 2 to 11 s (shorter while grazing), and every 7 to 24 s the bird rattles its feathers or wags its tail (`saccade.js`:
`MANNERS` for holds and glances, `SWINGS` for the rattle). Their eyes mirror the sky
(`eye.js`). [Preview](examples/50-goose-eye.jpg), [video](examples/52-goose-rattle.mp4)

The five standing at the lake defend their ground (`territory.js`). They stare from 5 m, and within
3.5 m lay the neck low, open the wings and hiss. Two `bold` ones then run at whoever stays, stop about
a metre short and walk home. `RANGE`, `PATIENCE` and `LEASH` set how touchy they are; none keeps
its ground on phones or with reduced motion. [Video](examples/59-goose-charge.mp4)

To move one, edit its entry
in `src/js/woodland/habitat.js` (places are in the house's own frame); to add a
kind, add its file to `FILES` in `fauna.js`. `robin.glb` is built but not placed yet.
The goose pack is by Astra under the store's standard licence, as reported by the
user; see `src/assets/woodland/SOURCES.md`.

```
src/js/woodland/
├── habitat.js    Where each animal stands and which loop it plays (no three.js)
├── fauna.js      Loads the animals and moves those in view
├── territory.js  When a goose stares, threatens, charges and goes home (no three.js)
├── saccade.js    How a goose moves: holds, jumps, rattles
├── honk.js       The flock heard near the lake (EARSHOT, LOUDEST), and a goose's hiss
└── eye.js        The sky mirrored in its eye
examples/scripts/
├── woodland-fauna.mjs        Download → goose.glb, robin.glb
└── woodland-fauna-clips.mjs  Merges animation files onto one skeleton
```

Run `node --test tests/fauna*.test.mjs tests/saccade.test.mjs` to check the
places, the looking up and the timing of the movements.

### Grove: the front page in the forest

Every print, sheet and cut-out of the active desk edition is in the forest at
`/` (the woodland scene, `src/js/woodland/`), in eight piles, each on a
tree of its own near the start.

- Run `pnpm start` and open [the grove](http://localhost:3000/).
  The visitor arrives under a pine's boughs, looking up and sunward through
  its needles at an aspen at (−8.27, −9.04). High on the aspen's trunk are
  the bookshelf (blue feather) and, above it, [Tools](examples/56-tools.jpg)
  (red feather), which shows all of `src/sections/tools.md`. Run `pnpm bake:woodland`
  after editing the file to refresh the opening picture and its links.
  They are half again the size of the other pages, to be read from the
  spawn, 2.5 m away. Tap a link to open it or pinch to enlarge the print.
- The pine, behind and to the right on arrival, has five section pages round
  its trunk at different heights: Beliefs in front at eye level, Technologies
  above, Places below, Blog roll on a flank, Writing on the back.
- Tap a page to read it: the whole of its Markdown opens on a sheet over
  the forest (`src/js/grove/reader.js`, `src/css/grove-reader.css`); Escape,
  the close button or a tap outside puts it down. A tap on a link on a page
  still opens the link.
- A page shows its Markdown and nothing more; no heading is added above it.
- The pages are weathered. Fibres and creases are the Paper paper-texture
  shader the desk uses, run once over each written sheet at load
  (`src/js/grove/paper.js`; without WebGL2 the sheets stay flat). Uneven edges
  and curled corners are drawn from the page's name (`weather.js`), so each is
  worn its own way. Their shadows fall only where there is bark behind them
  (`contact.js`).
- Five more piles run up their trunks: two of quotes, two of pictures, one of
  cut-outs. Everything on a trunk but Bookshelf and Tools is wrapped round it, made
  small enough that nothing sticks out, and leans as it leans.
- The ten hexagons hang from the branches of the tree behind and to the
  left, each on its own thread at staggered heights around eye level, swaying
  a few degrees. The quote about hexagons is pinned to that tree's trunk.

[Desktop](examples/18-spawn-feathers.jpg), [phone](examples/19-spawn-mobile.jpg),
[hexagons](examples/06-grove-hexagons.jpg), [aspen](examples/20-grove-aspen.jpg)

`data/positions-3d.js` holds where everything goes:

- `lay`: `"bark"` (piles on trees) or `"ground"` (things on the forest floor).
- `piles`: one per tree, each with its `start` coordinate, `facing` and the
  `things` it holds. `start: { x: -3.8, y: 0.6, z: -14.48 }` is the foot of the
  tree and the height at which the pile
  begins. Things go up the trunk in the order listed; past 2.4 m they
  start again on its far side. `board: true` keeps a pile flat and full size. Move a thing between piles by moving its name.
  `hang: true` hangs the pile from the tree's branches instead; `start.y` is
  then the height above the ground of the lowest thing.
  `around: true` spreads the pile round the trunk at different heights, in the
  order listed: the first in front at eye level, the second just above it,
  the fifth below, the seventh on the far side at eye level. On a stout trunk
  the rest go on its flanks; on a slender one (under 0.32 m radius) they
  stack on the far side. Pages in a hanging pile are pinned to the trunk, not
  hung, and nothing hangs in front of them. A pile whose tree has gone from
  the forest stands on a plain post at its `start` until it is given another.
  A thing is listed by name or as an object. For example, Tools uses
  `{ name: "tools", width: 31, height: 26, full: true, bookmark: "feather-red" }`.
  Size is in desk em. `full` fits the text to the paper. The bookmark reuses
  a cut-out from another tree.
- `ground`: each thing's place on the floor, `{ x, z, turn }` in metres from
  the middle of the clearing and degrees (pages within ±45° so they can be
  read). Kept while the piles are on the bark; set `lay: "ground"` to go back.

The list of things follows `data/positions.json`: a new desk graphic that no
pile lists joins the last pile, and one removed from the desk disappears.

The terrain takes its broad slopes from Columbia Lake in Waterloo. `columbia.js` holds
averaged elevations at 60 m intervals. `relief.js` brings them 24 m apart, bends the
contours and adds a saddle between the lake and pond. The ground spans roughly
16 m vertically and repeats every 384 m. The clearing stays level for the pages.
The [three grids](examples/11-terrain-levels.png), camera, trees and grass share
`heightAt(x, z)`. For smaller bumps, paint `originals/heightmap.png` (3 m per pixel,
128 level) and run `node examples/scripts/woodland-ground.mjs` to rebuild `heightmap.js`.

The scene calls `layGround(THREE, { centre: [0, -1.5], radius: 4 })`, adds the
returned group and calls its `update(seconds, camera)` during motion. Other options:
`scale` (metres per desk em, 0.02), `leaves` (700), `seed`, and `trunkAt(tree, y)`,
and `boughsOf(tree)`, the forest's measures of a trunk's centre and radius and
of points on its branches (`woodland/stem.js`).

```
data/positions-3d.js   Piles, their start coordinates, and ground places
data/grove.js          Desk edition + positions → piles of things
src/grove.njk          Publishes that list as /grove.json
src/js/grove/
├── piles.js           layGround: the one entry point
├── bark.js            Piles up tree trunks, each sheet fitted to the bark (no three.js)
├── hang.js            A pile hung from branches on threads, and its sway (no three.js)
├── motion.js          Runs sway and flutter while their groups are in view
├── heap.js            Things on the ground: places, stacking and tilt (no three.js)
├── relief.js          Terrain heights shared by plants, walkers and the drawn floor
├── columbia.js        Elevation samples around the UW disc golf course
├── trails.js          Centre lines and widths of the gravel ways, built from lidar
├── roads.js           Draws them into one distance grid
├── shore.js           Water level and distance to the nearest gravel way
├── heightmap.js       The height map as data, built from originals/heightmap.png
├── sheet.js           A text sheet drawn to a canvas texture
├── reader.js          A tapped page opened in full over the scene
├── weather.js         Uneven edges and curled corners
├── contact.js         Shadows of sheets on the bark behind them
├── paper.js           The desk's paper shader, run once over each written sheet
└── leaves.js          Instanced maple leaves and their flutter
```

Run `node --test tests/grove.test.mjs tests/sheet.test.mjs` to check placement,
stacking, printed text and links.

### Magpies directory

Run `pnpm start` and open [the directory](http://localhost:3000/desk/).
The address above the title is decorative. The picture directory uses images
already in the garden. Edit `data/homeLinks.json` to rearrange the links.
Add an entry to `badges` for each new 88 × 31 button below the pictures, in
the form `["Label", "destination URL", "/assets/images/icon.png"]`.
The two initial buttons use [WebTorrent’s icon](https://webtorrent.io/favicon-32x32.png)
and link to the project and its desktop app.

```
data/homeLinks.json
src/
├── desk.html
├── css/home.css
└── assets/images/webtorrent.png
examples/02-home-page.jpg
```

### Magpies

Run `pnpm start` and open the [directory](http://localhost:3000/desk/).
The magpies start still on each load. Check **Move** to animate them or
uncheck it to hold the current pose. Click the birds or the music button to
toggle *Canto Ostinato* separately. Flight follows the music while it plays
and continues silently when paused. [Preview](examples/03-move.jpg)

The transparent canvas opens 3.75 seconds into the film cue, at 1:50.38 in
the recording. The opening Lorenz flight takes the time of the birdless wave.
The meadow pair, rolling solo, line of seven and closing pair follow in film
order. The cycle repeats every 32 bass pulses. The music continues through
the recording, using 711 measured attacks including the film's 33 cues.

```
src/
├── desk.html
├── assets/ambient.mp3
├── css/magpies.css
└── js/magpies/
    ├── scene.js       Playback and canvas sizing
    ├── score.js       Recorded piano attacks
    ├── flight.js      Lorenz trajectory and wingbeats
    ├── passages.js    Formations and timing
    ├── plumage.js     Articulated wings, tail and body
    └── solo.js        Rainbow solo in 3D
```

Run `node --test tests/magpies.test.mjs` to check timing, poses and the cycle.
[Opening frame](examples/01-magpies.png) shows the birds on transparency.

### Marble smoke

After `pnpm start`, open the [directory](http://localhost:3000/desk/). The smoke behind the
page comes from Pavel Dobryakov's MIT-licensed
[WebGL Fluid Simulation](https://github.com/PavelDoGreat/WebGL-Fluid-Simulation), slowed
down and fed with colours measured from the marble room photograph. The photograph itself
shows in the round window behind the magpies. The smoke starts as
a still image. Check **Smoke** to run it; the pointer then stirs it.

- Look: `SPEED`, `FADE`, `CURL` and `COLOURS` at the top of `src/js/marble/scene.js`.
- Round window: `X`, `Y` and `RADIUS` in `scripts/marble-plate.py`, then run
  `uv run ../garden/scripts/marble-plate.py` in `../a-time-of-gifts`.
- After changing the look, run `uv run scripts/marble-still.py` to renew the still image.
- `examples/marble-photo-smoke/` keeps the earlier version that moved the photo's own smoke.

```
src/
├── assets/marble/  window.webp (round photo), room.webp (still smoke)
├── css/marble.css
└── js/             marble/scene.js (sources, colours, pointer), vendor/webgl-fluid-simulation/ (solver)
```

Build:
- `pnpm run build` writes the static site to `_site/`
- to look at exactly what was built, `npx serve _site`

Deploy:
- Cloudflare Pages project `adiabatic-garden` builds every push to GitHub
  (`wrangler.toml` names the project and `_site` as its output). `main` is
  production: `git push` updates adiabatic.garden about a minute after the
  build finishes. Any other branch gets a preview at
  `https://<branch-with-dashes>.adiabatic-garden.pages.dev`.
- Before pushing, run `git status`. Cloudflare only sees committed files, and
  `git commit -a` skips new ones, so `git add` anything listed as untracked
  under `src/`, `data/` or `templates/`; a missing file fails the build.
- Check a build without the dashboard:
  `gh api repos/exanova-y/garden/commits/main/check-runs --jq '.check_runs[] | .name + ": " + .conclusion'`
- Files that are missing on Pages come back as the homepage with status 200,
  so a broken image or script does not show up as a 404.

Walk:
- `/walk/` is the Huaqiangbei walking street, a three.js app built in
  `../walking-street`. `walk/` here is its built output, copied through as is.
  To update it: in that repo run `pnpm exec vite build --base=/walk/`, replace
  `walk/` with its `dist/`, commit and push.

Feed:
- `/feed/` lists the items of `data/reads.xml` as plain black-on-white text
  (`src/feed.njk`, parsed by `data/reads.js`). `data/reads.xml` is a copy of
  `reads.xml` from the digest repo (`go run ./scan reads`); copy it over and
  push to update the page.

### Desk

Run `pnpm start` and open [the desk](http://localhost:3000/). The active edition
opens with the Hydra print and a Beliefs sheet. About remains available at `/about/`.
Scroll down on desktop to see WebTorrent beside the snowflake.

```
data/
├── positions.json    Placement and print captions
└── sources.json      Sheet content
src/
├── editions.html
├── sections/beliefs.md
└── assets/desk/      hydra.webp, hex-webtorrent.webp
originals/            hydra.png, hex-webtorrent.png
```

Desk notes (beliefs, writing,
technologies, places, quotes, blog roll, bookshelf, service) live in `src/sections/`;
About is `src/about.md`. The Tools sheet shares `src/sections/tools.md` with `/tools/`. Which file feeds which sheet is set in
`data/sources.json` (paths from the repo root): edit it to move or swap a note. Every sheet is Markdown; the one template,
`templates/writing-index.njk`, generates the list of notes under Writing.
The desk has seven sheets of paper (one per section) scattered among
prints and instruments over a frosted `open-world.jpg`. Scrolling down, the frost
breaks up along a watercolour edge and the map itself appears. 11ty renders the Markdown
straight into each sheet in `src/editions.html`. A sheet on the desk shows only its
first page, folded by the Paper `paper-texture` shader (`src/js/sheet-shader.js`,
settings at the top of that file); clicking it opens the full note in a paged
reading sheet (`src/js/reader.js`, arrow keys turn pages). The Technologies
sheet is plain Markdown from `src/sections/technologies.md`. Its Projects
list is pictures: any Markdown list whose items are images lies as a grid of
small tilted prints (the `.prose` rules in `src/css/garden.css`). The tiles are
400px square WebPs in `src/assets/images/technologies/`; `examples/technologies-grid.jpg`
shows the opened sheet.
A paper slip under Links (`.slip`), “am I a robot?”, opens a templated
email; its text and email link are in `src/sections/service.md`.
The `end-of-2026` desk places `crocodile-street` below “request proof of humanity” at 30% of the desk width.
Run `pnpm start` to preview its position in `data/positions.json` and the centred
illustration in the narrow layout.
Feathers bob in place and gusts of extra ones drift across (`src/js/drift.js`,
timing constants at the top of that file). In the 2027 edition cranes fly across
instead (`src/js/cranes.js`): flocks of five to nine, mirrored to face their heading,
flying from any height on the page to any other along a sine wave; sizes, speed and wave shape are constants at the top.
The desk comes in editions (`end-of-2026`, `2027`), each a layout in
`data/positions.json`; `ACTIVE_EDITION` in `data/desk.js` picks the one built (now
`end-of-2026`, with a light wash over void's RE:ERA tower view covering the desk and
fading along a soft curve into the rhizome soil, where a flowing brown grain shader
runs beneath the roots on desktop (`src/js/rhizome-transition.js`), and
anything on the desk the active edition does not list is hidden, so deleting
an entry removes that graphic. The desk carries an
`edition-<name>` class; styles for one edition live in `src/css/editions.css`
(2027: thin white print edges, Cambria, palette colours). An edition's `"ground"`
key in `data/positions.json` names a picture for the foot of the page (2027: a salt-marsh
painting, `marsh.webp`, spanning the width); the background fades into it, and `"clouds": true` adds a band of drifting clouds
(`assets/desk/clouds.svg`, speeds in `editions.css`). `data/reeds.json` plants a reed bed
along the foot of the page per edition: each entry is a plant (`bulrush`, `reed`,
`reed-grass`, `reed-plume`, or `heron`), its centre `x` in percent, `height` in vw,
`flip`, and `still` (stands without swaying). Later entries stand in front.
Under the marsh is a band of soil (`--underground` in `editions.css`) holding the memes,
with rhizomes behind them: `data/rhizomes.js` draws meandering roots between plants
15-60vw apart, in back, middle and front layers (counts, widths, depths and palette
colours at the top of that file), from the plant positions in `reeds.json`.
In 2027 the six section sheets sit on a circle around the window of the background
(`data/positions.json`). An edition can also name a background photo (its `"background"` key in
`data/positions.json`), shown plain (`src/js/backdrop-shader.js` can draw it through the paper shader, but is not called now), in place of both the
frosted desk and the map (which stays as an invisible spacer);
2027 uses void's RE:ERA tower view (`re-era-tower.webp`, the top 1.4:1 band of the
portrait, above its signature; the earlier `vintage-journey.webp` and Levitan's
`above-eternal-peace.webp` are kept), shown whole
at full width; `"backgroundTitle"` names it in a Cambria plaque, placed as `"plaque"`. The quote
sheets are `quote-1`, `quote-2`, … in the same file, one per passage of
`src/sections/quotes.md`; a passage without an entry stays hidden until it has one.
Clicking a quote opens its own page, `/quotes/<source>/` (`src/quote.njk`, `src/css/quote.css`).
The address is made from the passage's last line, its source in *italics* (`lib/quotes.js`), so
changing that line changes the link; reordering passages from different sources does not.
Colours: `data/palette.json` (Ancient Greek) becomes CSS variables such as
`--sage-green-grey`; 2027 uses it for the ink and the page colour. To start a new edition, copy the last
one under a new name and point `ACTIVE_EDITION` at it. Per graphic: `x` from the left
edge (or `right` from the right edge), `y` from the top, `width`, `height` (sheets
only) as CSS lengths, and `tilt` in degrees (negative turns it counter-clockwise);
`calc(80vh + …vw)` puts it on the map below the desk, which ends at 71vw. Paper,
shadows and hover effects live in `src/css/garden.css`; images are in
`src/assets/desk/`.
To add a picture: drop the file into `originals/` and give the edition an entry naming it,
`"<name>": {"image": "<file>", "alt": "…", "x": "40%", "y": "40%", "width": "18em", "tilt": 0}`
(add `"kind": "object"` for a cut-out without a paper edge). The build
(`lib/desk-images.js`, with ImageMagick) writes `src/assets/desk/<name>.webp` when it is missing
or older than the original; commit that WebP too, since Cloudflare cannot make it.
To take a graphic off the desk without losing its entry, comment out its line with `//`:
`positions.json` is read as JSON with comments and trailing commas (`lib/jsonc.js`).
The `phoenix-string` and `swallow-string` entries follow their kites. Each
`anchor` gives the distance right and down from the bird’s top left in fractions
of its width. Set `x` and `y` for the lower end. Preview with `pnpm start`.
An optional `"z"` sets a graphic's z-index. An edition's `"wave"`
(`{"amplitude": "1.2vw", "seconds": 10, "members": […]}`) bobs the listed graphics up and
down on sine curves, each with its own period and phase (`lib/desk-wave.js`, `src/css/wave.css`).
A quote entry with `"bubble": true` is drawn as a white-outlined speech bubble instead of a
sheet (`src/css/bubble.css`).
Below 1100px wide, or in portrait, the sheets become a plain
scrolling column (`src/css/garden-stacked.css`) with no shader. Earlier layout
studies are in `examples/desk-sketch*.html`.
All Markdown articles, Forester layouts, stable note addresses, the archive graph,
and Curius related-bookmark data from `homepage-map` are retained. Writing links
use their existing 11ty URLs, with `.md` sources beside the rendered articles.

Notes:
press option + 8 for dot.

To write a new post, create a file in markdown.
Afterwards, run ./generator.sh [filename.md]
