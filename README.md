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
About is `src/about.md`. Which file feeds which sheet is set in
`data/sources.json` (paths from the repo root): edit it to move or swap a note. Every sheet is Markdown; the one template,
`templates/writing-index.njk`, generates the list of notes under Writing.
The homepage is a desk: six sheets of paper (one per section) scattered among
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
Feathers bob in place and gusts of extra ones drift across (`src/js/drift.js`,
timing constants at the top of that file).
Positions, tilts and hover effects live in `src/css/garden.css`; images are in
`src/assets/desk/`. Below 1100px wide, or in portrait, the sheets become a plain
scrolling column (`src/css/garden-stacked.css`) with no shader. Earlier layout
studies are in `examples/desk-sketch*.html`.
All Markdown articles, Forester layouts, stable note addresses, the archive graph,
and Curius related-bookmark data from `homepage-map` are retained. Writing links
use their existing 11ty URLs, with `.md` sources beside the rendered articles.

Notes:
press option + 8 for dot.

To write a new post, create a file in markdown.
Afterwards, run ./generator.sh [filename.md]
