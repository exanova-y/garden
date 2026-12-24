const { existsSync, readFileSync } = require("node:fs");
const desk = require("./desk");
const homepage = require("./homepage");

// Everything on the front page's desk, as a flat list for the forest floor at
// / (src/js/grove/piles.js lays it out in heaps). It is derived from the
// active desk edition, so a graphic added to or taken off the desk follows on
// the forest without a second list to keep. Where each thing goes comes from
// data/positions-3d.js: which pile it belongs to, where that pile starts, and
// its place on the ground. A thing no pile lists joins the last pile.

// Which homepage text a sheet carries. A sheet shows its Markdown and nothing
// more: no heading is added above it.
const SHEETS = {
  intro: "intro",
  beliefs: "beliefs",
  writing: "writing",
  research: "technologies",
  places: "places",
  shelves: "shelves",
  friends: "friends",
  tools: "tools",
  slip: "service",
};

// Sizes on the desk are in em; anything else (vw, calc) falls back to a
// middling print.
const ems = (length, fallback) => (/^[\d.]+em$/.test(length || "") ? parseFloat(length) : fallback);

// A sheet in the scene is a small canvas, so it carries only its opening lines.
const plain = html =>
  html.replace(/<li>/g, "• ").replace(/<\/(p|li|h\d)>|<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "’").replace(/&quot;/g, "”").replace(/&[a-z]+;/g, " ")
    .replace(/\n\s*\n+/g, "\n").trim().slice(0, 700);

module.exports = function () {
  const { items } = desk();
  const texts = homepage();
  // Loaded afresh on every build, so `pnpm start` picks up an edit without a restart.
  delete require.cache[require.resolve("./positions-3d")];
  const places = require("./positions-3d");
  // editions.html draws cut-outs as <img class="object name">; every other picture is a print.
  const cutouts = new Set([...readFileSync("src/editions.html", "utf8").matchAll(/class="object ([\w-]+)/g)].map(m => m[1]));
  const ground = [];
  for (const [name, at] of Object.entries(items)) {
    const width = ems(at.width, 14);
    const quote = /^quote-(\d+)$/.exec(name);
    if (SHEETS[name] || quote) {
      const html = quote ? (texts.quotes[quote[1] - 1] || {}).html : texts[SHEETS[name]];
      if (!html) continue;
      // The links written on the sheet, by their text, so they can be tapped in the forest;
      // the whole of the sheet goes too, for reading when the sheet is tapped (reader.js).
      const links = [...html.matchAll(/<a href="(https?:[^"]+)"[^>]*>(.*?)<\/a>/g)].map(([, href, label]) => ({ label: plain(label), href }));
      ground.push({ name, kind: "paper", width, height: ems(at.height, width * 0.75), text: plain(html), links, html });
      continue;
    }
    const src = at.src || `assets/desk/${name}.webp`;
    if (!existsSync(`src/${src}`)) continue; // strings, labels and the plaque have no picture
    const kind = at.kind === "object" || cutouts.has(name) ? "object" : "print";
    ground.push({ name, kind, width, src: `/${src}` });
  }
  const things = ground.map(item => (places.ground[item.name] ? { ...item, at: places.ground[item.name] } : item));
  // A pile lists a thing by name, or as { name, ...} to give it another size
  // in the forest than it has on the desk, or (`list`) to show it only as far
  // as the end of its list, however long the list grows.
  const named = entry => (typeof entry === "string" ? { name: entry } : entry);
  const opening = ({ list, ...thing }) => {
    if (!list) return thing;
    const lines = thing.text.split("\n");
    return { ...thing, text: lines.slice(0, lines.findLastIndex(line => line.startsWith("• ")) + 1).join("\n") };
  };
  const piles = places.piles.map(pile => ({
    ...pile,
    things: pile.things.map(named).flatMap(({ name, ...size }) => things.filter(thing => thing.name === name).map(thing => opening({ ...thing, ...size }))),
  }));
  const listed = new Set(places.piles.flatMap(pile => pile.things.map(entry => named(entry).name)));
  piles.at(-1).things.push(...things.filter(thing => !listed.has(thing.name)));
  return { lay: places.lay, piles };
};
