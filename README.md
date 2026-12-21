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
- To check background music, open the homepage and click a sheet if autoplay
  is blocked. The lower-left speaker pauses or resumes the loop. The player
  (`templates/ambient.njk`, `src/js/ambient.js`, `src/css/ambient.css`) uses
  `src/assets/ambient.mp3` and saves position and pause state in the tab.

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

### Dusk video tests

On the NVIDIA GB10, run `bash scripts/dusk.sh`. First launch installs ComfyUI
and downloads about 18 GB of Wan 2.2 weights. It uses the site's field image
unless you put a full-size JPEG at `.dusk/field.jpg` before setup.
Open [ComfyUI](http://127.0.0.1:8188) and select
`dusk` in Workflows. The launcher copies [the graph](scripts/dusk.json) once
and preserves edits saved in ComfyUI. Keep the server running.

In another terminal, queue two silent 1024 × 640 drafts with the same seed.
The first uses the saved prompt. The second asks for a meadow reveal. Once both
finish, compare six frames from each five-second clip.

```sh
uv run scripts/dusk.py both --seed 413
uv run scripts/dusk-review.py .dusk/output/tests/*.mp4
```

Use `reeds` or `meadow` instead of `both` for one render, optionally with
`--prompt "…"`. The runner reads the saved graph's settings. Run structural
changes directly in ComfyUI. Clips and `.dusk/review.jpg` stay local.

```text
scripts/
├── dusk.sh          Install and start ComfyUI
├── dusk.json        Editable Wan workflow
├── dusk.py          Queue shots through the local API
├── dusk-review.py   Check duration and compare frames
├── dusk-scenes.py   Queue the four scenes after Meadow
└── dusk-cut.py      Assemble the sequence and music preview
```

For the 15-second cut, place the four PNGs in `.dusk/ComfyUI/input/` as
`dusk-grass.png`, `dusk-rainbow.png`, `dusk-surf.png` and `dusk-river.png`.
Run `uv run scripts/dusk-scenes.py` once for all four or append a scene name
to rerender its saved graph. When the queue finishes, run
`uv run scripts/dusk-cut.py`. It uses `examples/dusk-meadow.mp4` and the
latest render of each scene. Find the silent sequence, listening copy and
three-second shots in `examples/`. Use `--start` to change the music cue
in seconds and `--out` to save another cut separately.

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

Homepage:
The active homepage is `src/index.html`, built with the original 11ty pipeline
from `homepage-map`. Homepage-only notes (intro, writing,
technologies, places, quotes, blog roll, bookshelf, service) live in `src/sections/`;
About is `src/about.md`. The Tools sheet shares `src/sections/tools.md` with `/tools/`. Which file feeds which sheet is set in
`data/sources.json` (paths from the repo root): edit it to move or swap a note. Every sheet is Markdown; the one template,
`templates/writing-index.njk`, generates the list of notes under Writing.
The homepage is a desk: seven sheets of paper (one per section) scattered among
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
A paper slip under the intro card (`.slip`), "grokking the continents", opens a templated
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
