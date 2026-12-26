# Context

## Continuous walking without WebGL, 2026-12-25

- **Initial state** The six-stop route forced the visitor's position and gaze at every step.
- **Goal state** Keep the same motion, ground clicks, tree collisions and shoreline as the live scene.
- **Obstacle** Software WebGL stalled on the full scene. The 2D canvas instead receives a
  depth-tested image of the terrain and meshes. Trees, plants and birds use textured planes.
- **Scale** Local Chromium at 1366 × 768 with GPU and WebGL disabled reached roughly 60 fps
  over short walks at three starting angles. This was a development machine. Test physical
  low-power laptops and phones before treating this as a consumer benchmark.

## Lake trail without WebGL, 2026-12-25

- **Initial state** Chromium with GPU acceleration disabled reproduced the public walking error.
- **Goal state** Keep the lake accessible on the same devices that can display the landing.
- **Obstacle** Free movement needs geometry. Six fixed viewpoints reuse the CSS cube, with
  one image decoded before each swap. The direct lake link defers the papers until the return.
- **Scale** Each 3072 × 2048 AVIF holds six 1024 px faces. The route totals 3.33 MB compressed.
  Check both the software compositor and hardware walking after changes to the entry point.

## Desktop graphics selection, 2026-12-25

- **Initial state** Pointer type distinguished the phone layout but said little about GPU speed.
- **Goal state** Select tree ranges, grass density and shadow sizes before constructing the scene,
  then tune resolution from frame times without rebuilding geometry.
- **Obstacle** Drivers can hide adapter names. Start conservatively when identification fails.
  Exclude intentional idle frames, background gaps and isolated stalls from the timing signal.
- **Scale** Use the median of 45 consecutive movement intervals and a 60% minimum linear scale.
  Chromium on the GB10 selected full. Balanced mode was exercised by override on that same GPU.
  A physical integrated laptop remains untested.

## Laptop landing, 2026-12-25

- **Initial state** The pre-rendered view already deferred walking models. A 631 KB paper texture
  and three 3072 px faces dominated the initial transfer. The air canvas scaled with the display.
- **Goal state** Get the print and hit targets ready within 500 ms on the simulated laptop.
- **Obstacle** Keep the projected paper dimensions constant as its source changes. Exact edges
  also matter. With GPU acceleration disabled, Chromium lost large parts of a face at 10 of 11
  tested angles with a one-pixel overlap. With matching edges all 11 were clear. Cap the moving
  overlay at about 1.2 million pixels and 30 fps, and stop it while reading or hidden.
- **Scale** Five cold Chromium loads per version at 1366 × 768, 1×, 3× CPU slowdown, GPU and WebGL
  disabled, 10 Mbps, 60 ms latency and Brotli on text. Median print and target readiness fell
  from 840 to 452 ms, measured by the first face request after both resolved. Median largest
  contentful paint fell from 1,036 to 520 ms and completion of the three visible faces from
  2,535 to 1,364 ms. These local simulations exclude the first walk and real hardware variation.

## Gerstner waves and caustics, 2026-12-24

- **Initial state** — A tiled height map lifted the mesh vertically. The gravel had steady light.
- **Goal state** — Round the troughs, sharpen the crests and refract sunlight onto the bed.
- **Obstacle** — The eye and the sun see the same gravel through different points on the water.
  Trace from the bed toward the morning sun and sample the wave slope at that second point.
- **Scale** — Three wavelengths from 2.2 to 4.8 m on a 25 cm grid. Caustics fade out by 16 m.

## Pond surface and shallows, 2026-12-24

- **Initial state** — The lake reflected a cached map of the banks through fixed noise.
- **Goal state** — Move waves and cattails together and let the renderer sleep in a calm.
- **Obstacle** — Fine waves would need a dense mesh over the whole lake. The near mesh
  samples height while the shader samples slopes at three scales for the reflections.
  The plants refresh their own local height map each time the ground cover is sown.
- **Scale** — A 128 × 128 tile spans 16 m. The mesh flattens by 24 m.
  Cattails grow from 32 cm below the waterline to 12 cm above it.

## Columbia Lake terrain, 2026-12-24

- **Initial state** — Low, nearly level ground and ground taps aimed at a horizontal plane.
- **Goal state** — Recall the UW disc golf course through a rolling meadow, gravel,
  sparse rocks and open water, with readable pages at the landing.
- **Obstacle** — An independent mesh for the road would diverge from the floor at
  changes in detail. The ground shader and vegetation sample the same distance
  field. Water reflects a cached approximation of the banks and crowns, so it
  needs no second scene render. Ripples stay fixed while the camera rests.
- **Scale** — The 16 × 16 samples cover a 960 m period compressed into 384 m.
  The major contours follow the 4 m outer grid. The road is about 3.4 m wide.

## Columbia Lake vegetation, 2026-12-24

- **Initial state** — The tree and grass distributions ignored elevation.
- **Goal state** — Open the shoreline and keep the fixed grove intact.
- **Obstacle** — The same canopy controls tree density and light for grass.
  Blend the change in ground cover over two cells outside the grove, and
  use the road distance and water level directly for tree placement.
- **Scale** — The home grove is 64 m across. Checked over 5,000 trunks within
  768 m of the origin for clearance from the water and gravel.

## First walk compression, 2026-12-24

- **Initial state** — Walking needed 7.40 MB of pine and aspen models before the
  live camera could take over. Their vertices were already quantized.
- **Goal state** — Shorten the wait after a movement request while preserving the
  trees, their attached pages and the lightweight panorama.
- **Obstacle** — Gzip alone gave 5.29 MB and Meshopt alone gave 5.38 MB.
  Combining the existing Meshopt encoder with gzip gave 4.64 MB. Inflate while
  Three.js downloads and keep the raw GLBs available for each fallback. The
  index codec can rotate a triangle's corner order while keeping its winding.
- **Scale** — Three alternating cold runs per version in local Chromium at
  20 Mbps and 60 ms latency with Brotli on text gave a median of 4.68 s before
  and 3.65 s after, from W to the end of the panorama fade. The packed models
  preserve all 120,411 triangles and the six original texture images.

## Backlit grass and foxtails, 2026-12-24

- **Initial state** — The foreground mesh repeated every triangle in reverse
  to keep the skyward normals on the back of each blade.
- **Goal state** — Keep diffuse light consistent on both sides and let sunlight
  through bent blades and foxtail bristles. Preserve the original root colours.
- **Obstacle** — Three.js flips the normal on back faces. Undo that flip for
  diffuse shading and use the bent surface normal for transmission. The brush
  occupies the first 160 columns of the 256 px foxtail texture. Keep the added
  light inside that region and use the sun's existing shadow factor.
- **Scale** — At the lush landing, 4,826 tufts fell from 2,297,176 triangles
  to 1,148,588 per pass. The geometry change alone gave identical pixels in
  four 1440 × 900 Chromium views. The lighting adds no draw or shadow pass.
  Median GPU draw time across three 80-frame runs was 4.19 ms before and
  4.08 ms after, a difference smaller than the variation between runs.

## Higher-resolution landing, 2026-12-24

- **Initial state** — The 1536 px faces sampled smaller views and missed the live glow.
- **Goal state** — Keep the glow consistent when walking starts and the lettering sharp.
- **Obstacle** — A Gaussian needs pixels beyond each edge. Draw each view directly
  with 4% extra on every side, scale the blur to the lens and crop after shading.
  Fetch the preview and papers before the visible faces to keep reading fast.
- **Scale** — Six 3072 px faces and a 1536 × 1920 print. Opening images total
  1.73 MB in portrait and 2.36 MB at 16:9. At 20 Mbps and 60 ms simulated latency
  in Chromium, the print downloaded in 0.4 s and the visible faces finished
  decoding in about 1.1 s on an emulated phone and 1.5 s on desktop.

## Pre-rendered desktop landing and phone ground, 2026-12-24

- **Initial state** — Desktop loaded the live scene before anyone could read.
  Ground detail on phones was limited to a 1536 px face.
- **Goal state** — Make the papers usable immediately, start walking on demand
  and resolve the fallen leaves when someone looks down on a phone.
- **Obstacle** — The eye and held keys can change during the model download.
  Pass their latest state to the walker and wait until any open sheet closes.
  Bake the entire ground in one exposure to keep shadows continuous. After
  120 ms of rest, request tiles intersecting the view over the smaller face.
- **Scale** — Five Chromium loads at 20 Mbps and 60 ms simulated latency gave
  median times to the decoded landing and sheet targets of 491 ms on desktop
  (479–712 ms) and 386 ms in phone emulation (378–398 ms). The panorama used
  1.39 MB before ground detail. A portrait glance fetched 5 of 16 tiles, 1.02 MB
  of 3.65 MB. The first walk still required about 5 seconds on that connection.
  These measurements are local. A physical phone remains untested.

## Woodland startup and walking, 2026-12-24

- **Initial state** — Five species delayed the first frame. Each turf or leaf refresh
  recomputed every visible plant, even after a short step.
- **Goal state** — Open the landing sheets early and reuse placements across steps.
- **Obstacle** — Each pile needs its own trunk measurements. Queue piles until
  their species arrives. Cache only intrinsic plant data and check visibility at
  the current eye position, including after a reversal or a jump.
- **Scale** — At 20 Mbps and 60 ms simulated latency the first desktop draw took
  4.7 s, down from 10.8 s. Three matched local Chromium walks with lush grass gave
  a median per-run p95 frame interval of 19.6 ms with caching and 25.8 ms without.
  The two grids use 5.0 MiB on desktop. Real phone timings remain unmeasured.

## Meadow grass, 2026-12-24

- **Initial state:** solid made tufts near the eye and sparser ones further off.
- **Goal state:** a fall meadow after GPU Gems, chapter 7. In place and drawn: `grass`, `turf`,
  `tall`, `panicle` (seed heads), `foxtail` and `tussock` in `SETTINGS` (`src/js/woodland/sward.js`), colours in
  `tint.js`, wind through `bend` (`wind.js`), fading in `dissolve.js`.
- **Rebuild:** `node examples/scripts/woodland-understory.mjs [downloads] [scratch]` writes
  `understory.glb`, about 8 s. It needs these in the downloads folder: the Foliage001, 002, 003 and
  006 PNG archives, `tall_grass_rbekp_high.zip` and `rudbeckia-flower.zip`. Poly Haven files are fetched.
  Pictures are made in `woodland-understory-blades.mjs`, near tufts in `-grass.mjs`, the Megascan in `-tall.mjs`.
- **Obstacles:**
  - Blades cut out by alpha vanish at eye height when they are thin, so near ones are solid.
  - Blades keep little of their own hue (`OWN`), or the tint turns lawn green.
  - Crossed turf cards show their star-shaped feet close up. They now fade in over 4–7 m in both colour and depth.
  - The user says the Megascan is public (2026-12-24). Its Fab terms have not been read here.
  - `woodland-understory-foxtail.mjs` generates the foxtails locally. Their roots stay 1.25 m from trunks.
- **Scale** — Three foxtail variants added 58,456 bytes to the model. A local 180-frame walk
  in headless Chromium at 1920 × 1200 had a median frame interval of 16.7 ms.
  The narrow screen check used a 390 × 844 viewport on the same machine.

## Pre-rendered forest for phones, 2026-12-24

**First version** — `pnpm bake:woodland` produced six 1536 px AVIF faces, a preview
strip, the foreground print at its original angular resolution and the triangles,
HTML and link bounds of each sheet. The phone uses CSS perspective. The original
renderer remains available to the baker, custom viewpoints, grass samples and
`?live=1`. Re-bake after changing the scene or its content.

The baked view used 1.62 MB across 14 local resources. In five Chromium phone
emulation runs at 20 Mbps with 60 ms latency, the initial upright view and its
tap targets were ready in 449–557 ms (median 459 ms). The four remaining faces
finished downloading at a median of 916 ms. A physical phone is still untested.
The figures below describe the initial design study.

- **Initial state** — A phone's visitor turns but never walks, yet it fetches 21.7 MB in 117
  requests, then draws a panorama of 23 plates itself (`panorama.js`). About 3 s on Wi-Fi.
- **Goal state** — Ship that panorama as pictures. Six 1536 px cube faces measured from the
  current scene: 3.0 MB as WebP q80, 2.3 MB q70, 1.8 MB AVIF q55. The upright landing needs
  only the faces toward yaw π and up (about 1 MB as WebP q80); the rest can follow.
- **Obstacle**
  - `garden.njk` preloads `pine.glb` and `aspen.glb`, and loads `scene.js`, for everyone. Phones
    must branch before both, or they still download the forest.
  - Taps need the sheets' places: export each sheet's corners and links when baking, and keep
    `grove/reader.js` for opening pages.
  - Text on the sheets is the softest part; the live version draws 1536 px over the first 60°.
  - Bake again whenever the trees, light, grade or sheets change, so make it one script.
  - To bake: emulate a coarse pointer, wait for `panorama.whole`, then call `panorama.render`
    with a 90° camera for each face. Colours are final; convert nothing. Send JPEG or WebP out
    of headless Chromium: PNGs of this size stalled the export.
- **Scale** — About a tenth of the download, and no forest to draw on the phone. Load time on a
  real phone is unmeasured. Once it works, `Panorama`, `release` and the `HANDHELD` branches in
  `scene.js`, `bands.js` and `walk.js` can go.
