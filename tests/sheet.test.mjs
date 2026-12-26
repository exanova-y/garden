import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import grove from "../data/grove.js";
import * as THREE from "three";
import { heightAt } from "../src/js/grove/relief.js";
import { pin } from "../src/js/grove/bark.js";
import { sheetTexture } from "../src/js/grove/sheet.js";
import { wornSheet } from "../src/js/grove/weather.js";

const { piles } = grove();
const items = piles.flatMap(pile => pile.things);

test("the aspen carries the bookshelf and, above it, Tools with its links, high on the trunk", () => {
  const pile = piles.find(pile => pile.things.some(thing => thing.name === "tools"));
  const [shelves, tools] = pin([pile]);
  assert.equal(shelves.item.name, "shelves");
  assert.equal(tools.item.name, "tools");
  const source = readFileSync("src/sections/tools.md", "utf8").trim();
  const text = source.replace(/^- /gm, "• ").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\n+/g, "\n");
  assert.equal(tools.item.text, text);
  const urls = [...source.matchAll(/\]\(([^)]+)\)/g)].map(match => match[1]);
  assert.deepEqual(tools.item.links.map(link => link.href), urls);
  assert.ok(urls.every(url => /^https?:$/.test(new URL(url).protocol)));
  assert.ok(tools.yaw === shelves.yaw && tools.y - shelves.y >= (tools.cell.height + shelves.cell.height) / 2, "Tools is above the bookshelf");
  // The view that finds them looks up 31 degrees, so they sit above head height.
  for (const pose of [shelves, tools]) {
    const up = pose.y - heightAt(pile.start.x, pile.start.z);
    assert.ok(up > 1.8 && up < 4, `${pose.item.name} at ${up}`);
  }
});

test("the panorama includes every Tools link inside the paper", () => {
  const pages = JSON.parse(readFileSync("src/assets/woodland/panorama/sheets.json", "utf8"));
  const { links } = pages.find(page => page.name === "tools");
  const printed = new Set(links.map(link => link.href));
  const tools = items.find(item => item.name === "tools");
  assert.deepEqual([...printed], tools.links.map(link => link.href));
  for (const { left, right, top, bottom } of links) {
    assert.ok(0 < left && left < right && right < 1);
    assert.ok(0 < top && top < bottom && bottom < 1);
  }
});

test("the bookshelf and Tools sheets have feather bookmarks and keep their printed UVs when bent", () => {
  for (const sheet of items.filter(thing => ["shelves", "tools"].includes(thing.name))) {
    assert.ok(items.some(item => item.name === sheet.bookmark && item.kind === "object"));
    const { position, uv } = wornSheet(THREE, sheet).attributes;
    assert.ok(position.count > 4);
    for (let i = 0; i < position.count; i++) {
      assert.ok(Math.abs(position.getX(i) + 0.5 - uv.getX(i)) < 0.02);
      assert.ok(Math.abs(0.5 - position.getZ(i) - uv.getY(i)) < 0.03);
      // The feather lies on the upper right corner, so that one stays down.
      if (uv.getX(i) > 0.75 && uv.getY(i) > 0.75) assert.ok(position.getY(i) < 0.005);
    }
  }
});

test("a wrapped link is tappable on each line without linking adjacent text", t => {
  // Every stroke of the pen but the measuring of text is let pass.
  const canvas = { getContext: () => pen };
  const pen = new Proxy({ canvas, measureText: text => ({ width: text.length * 40 }) }, { get: (own, key) => own[key] ?? (() => {}) });
  globalThis.document = { createElement: () => canvas };
  t.after(() => { delete globalThis.document; });
  const link = { label: "one two three", href: "https://example.org/" };
  const page = sheetTexture(THREE, { text: "•  one two three end", width: 20, height: 15, links: [link] });
  const [first, second] = page.userData.links;
  assert.equal(first.href, link.href);
  assert.equal(second.href, link.href);
  assert.ok(first.bottom <= second.top);
  assert.equal(first.left * canvas.width, 46 + 3 * 40);
  assert.equal(second.right * canvas.width, 46 + 5 * 40);
});

test("pages are worn each in its own way, the same on every visit, with their lower corners lifted", () => {
  const lifts = items.filter(thing => thing.kind === "paper").map(page => {
    const { position } = wornSheet(THREE, page, 0.6).attributes;
    assert.deepEqual([...wornSheet(THREE, page, 0.6).attributes.position.array], [...position.array]);
    const corner = position.getY(position.count - 1);
    assert.ok(corner > 0 && corner < 0.06, `${page.name} curls ${corner}`);
    return corner.toFixed(4);
  });
  assert.ok(new Set(lifts).size > lifts.length * 0.8);
});
