# Changelog

## 2026-12-24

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
