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
- To check the desk music, open [the homepage](http://localhost:3000/) and click a sheet if autoplay
  is blocked. The lower-left speaker pauses or resumes the loop. The player
  (`templates/ambient.njk`, `src/js/ambient.js`, `src/css/ambient.css`) uses
  `src/assets/ambient.mp3` and saves position and pause state in the tab.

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

### Dusk preview

After `pnpm start`, open [Dusk](http://localhost:3000/dusk/). Drag the slider
to hold a blend or press play for a 36-second loop. Moving the pointer or
tapping reveals the controls. Reduced motion starts paused.

```
src/
├── dusk.njk
├── assets/dusk/   field.png, light.png
├── css/dusk.css
└── js/            dusk.js, dusk-shader.js
```

The Dusk rendering pipeline, source paintings, example studies and notes now live in
[a-time-of-gifts](https://github.com/exanova-y/a-time-of-gifts). Its `.dusk/` cache is
linked from `garden/.dusk` so running ComfyUI servers keep their paths.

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
├── index.html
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
straight into each sheet in `src/index.html`. A sheet on the desk shows only its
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
