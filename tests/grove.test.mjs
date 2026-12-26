import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { treesNear } from "../src/js/woodland/stand.js";
import * as THREE from "three";
import { CELL, heightAt } from "../src/js/grove/relief.js";
import { pin } from "../src/js/grove/bark.js";
import { sway } from "../src/js/grove/hang.js";
import { arrange, heap } from "../src/js/grove/heap.js";
import { sheetTexture } from "../src/js/grove/sheet.js";
import { wornSheet, wrapped } from "../src/js/grove/weather.js";

const grove = createRequire(import.meta.url)("../data/grove.js")();
const items = grove.piles.flatMap(pile => pile.things);

test("every desk graphic with a picture or a text is on the ground", () => {
  assert.ok(items.length > 30);
  for (const kind of ["print", "paper", "object"]) assert.ok(items.some(item => item.kind === kind), kind);
  for (const item of items) assert.ok(item.kind === "paper" ? item.text : item.src, item.name);
});

test("everything has a stored place, turned no more than 45 degrees", () => {
  for (const item of items) {
    assert.ok(item.at, `${item.name} is missing from data/positions-3d.js`);
    assert.ok(Math.abs(item.at.turn) <= 45, item.name);
    assert.ok(Math.hypot(item.at.x, item.at.z) < 4, item.name);
  }
});

test("a thing without a stored place is given one, the same each visit", () => {
  const bare = items.map(({ at, ...item }) => item);
  const placed = arrange(bare);
  assert.deepEqual(arrange(bare), placed);
  for (const item of placed) assert.ok(Math.abs(item.at.turn) <= 45 && Math.hypot(item.at.x, item.at.z) < 4, item.name);
});

test("pages are spread out: no page hides the middle of another", () => {
  const pages = heap(items).filter(pose => pose.item.kind === "paper");
  for (const a of pages) for (const b of pages) {
    if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.3, `${a.item.name} over ${b.item.name}`);
  }
});

test("overlapping things never share a height or cut through each other", () => {
  const poses = heap(items);
  assert.equal(poses.length, items.length);
  for (const pose of poses) {
    const lift = (pose.width / 2) * (Math.abs(pose.pitch) + Math.abs(pose.roll));
    assert.ok(lift < 0.01 && lift < pose.y, pose.item.name);
  }
});

test("the ground is level under the pages and rises from the basin to the eastern ridge", () => {
  for (let i = 0; i < 200; i++) assert.equal(heightAt(Math.cos(i) * 2.9, -1.5 + Math.sin(i) * 2.9), 0);
  let [low, high, steepest] = [0, 0, 0];
  for (let x = -400; x < 400; x += 1.7) for (let z = -400; z < 400; z += 1.7) {
    const here = heightAt(x, z);
    [low, high] = [Math.min(low, here), Math.max(high, here)];
    steepest = Math.max(steepest, Math.abs(heightAt(x + 0.5, z) - here) / 0.5, Math.abs(heightAt(x, z + 0.5) - here) / 0.5);
  }
  assert.ok(heightAt(-50, -20) < -4 && heightAt(20, 60) > 7);
  assert.ok(high < 12 && low > -7 && steepest < 0.35, `walkable: ${low} to ${high}, slope ${steepest}`);
  assert.ok(Number.isFinite(heightAt(1e6, -1e6)));
});

test("the drawn floor passes through heightAt everywhere, not only at its corners", () => {
  const shape = new THREE.PlaneGeometry(120 * CELL, 120 * CELL, 120, 120).rotateX(-Math.PI / 2);
  const at = shape.getAttribute("position");
  for (let i = 0; i < at.count; i++) at.setY(i, heightAt(at.getX(i), at.getZ(i)));
  const floor = new THREE.Mesh(shape);
  for (let i = 0; i < 200; i++) {
    const [x, z] = [Math.sin(i * 1.7) * 55, Math.cos(i * 2.3) * 55];
    const [hit] = new THREE.Raycaster(new THREE.Vector3(x, 9, z), new THREE.Vector3(0, -1, 0)).intersectObject(floor);
    assert.ok(Math.abs(hit.point.y - heightAt(x, z)) < 1e-4, `${x}, ${z}`);
  }
});

test("each pile has a stored start at the foot of a tree of its own", () => {
  const feet = grove.piles.map(({ start }) => {
    for (const key of ["x", "y", "z"]) assert.equal(typeof start[key], "number");
    let near = 0;
    treesNear(start.x, start.z, 0.1, () => near++);
    assert.equal(near, 1, `no tree at ${start.x}, ${start.z}`);
    return `${start.x},${start.z}`;
  });
  assert.equal(new Set(feet).size, grove.piles.length);
});

test("on the bark everything hangs once, upright, in columns that do not overlap", () => {
  const poses = pin(grove.piles);
  assert.equal(poses.length, items.length);
  grove.piles.forEach(pile => {
    const hung = poses.filter(pose => pile.things.includes(pose.item) && !pose.hanging);
    for (const pose of hung) {
      assert.ok(Math.hypot(pose.x - pile.start.x, pose.z - pile.start.z) < 1.6, pose.item.name);
      assert.ok(pose.y > 0 && pose.y < 3.6, pose.item.name);
    }
    for (const a of hung) for (const b of hung) {
      if (a === b || a.yaw !== b.yaw || Math.hypot(a.x - b.x, a.z - b.z) > (a.width + b.width) / 2) continue;
      assert.ok(Math.abs(a.y - b.y) >= (a.cell.height + b.cell.height) / 2, `${a.item.name} over ${b.item.name}`);
    }
  });
});

test("the hexagons hang from branches on threads, apart, around eye level, and barely sway", () => {
  const hung = pin(grove.piles).filter(pose => pose.hanging);
  assert.equal(hung.length, 10);
  for (const pose of hung) {
    assert.match(pose.item.name, /^hex-/);
    const above = pose.y - heightAt(pose.x, pose.z);
    assert.ok(above > 1.2 && above < 2.6, `${pose.item.name} at ${above}`);
    assert.ok(pose.bough.y - pose.y - pose.width / 2 >= 0.4, `${pose.item.name} has no thread`);
    for (const other of hung) if (other !== pose) assert.ok(Math.hypot(pose.x - other.x, pose.z - other.z) >= 0.25);
    for (let seconds = 0; seconds < 60; seconds += 0.7) {
      const now = sway(pose, seconds);
      const lean = Math.hypot(now.x - pose.bough.x, now.z - pose.bough.z) / (pose.bough.y - pose.y);
      assert.ok(lean < 0.07, "more than four degrees");
    }
  }
});

test("the tree the visitor faces has pages round it at different heights, the first at eye level", () => {
  const [pile] = grove.piles;
  assert.ok(pile.around);
  const pages = pin([pile]);
  assert.equal(pages.length, pile.things.length);
  const eye = pages[0].y - heightAt(pile.start.x, pile.start.z);
  assert.ok(eye > 1.3 && eye < 1.8, `first page at ${eye}`);
  assert.ok(new Set(pages.map(pose => pose.y.toFixed(2))).size >= 3, "heights differ");
  for (const a of pages) for (const b of pages) {
    if (a === b) continue;
    const turn = Math.abs(Math.atan2(Math.sin(a.yaw - b.yaw), Math.cos(a.yaw - b.yaw)));
    assert.ok(turn > 1 || Math.abs(a.y - b.y) >= (a.cell.height + b.cell.height) / 2, `${a.item.name} crosses ${b.item.name}`);
  }
});

test("the aspen carries the bookshelf and, above it, Tools with its links, high on the trunk", () => {
  const pile = grove.piles.find(pile => pile.things.some(thing => thing.name === "tools"));
  const [shelves, tools] = pin([pile]);
  assert.equal(shelves.item.name, "shelves");
  assert.equal(tools.item.name, "tools");
  const hosts = tools.item.links.map(link => new URL(link.href).hostname);
  const [name, ...list] = tools.item.text.split("\n");
  assert.equal(name, "Yoyo");
  assert.equal(list.length, tools.item.links.length);
  for (const line of list) assert.ok(line.startsWith("• "), `"${line}" is not part of the list`);
  for (const host of ["curius.app", "are.na"]) assert.ok(hosts.includes(host), host);
  for (const link of tools.item.links) assert.ok(tools.item.text.includes(link.label), `${link.label} is not written on the sheet`);
  assert.ok(tools.yaw === shelves.yaw && tools.y - shelves.y >= (tools.cell.height + shelves.cell.height) / 2, "Tools is above the bookshelf");
  // The view that finds them looks up 31 degrees, so they sit above head height.
  for (const pose of [shelves, tools]) {
    const up = pose.y - heightAt(pile.start.x, pile.start.z);
    assert.ok(up > 1.8 && up < 4, `${pose.item.name} at ${up}`);
  }
});

test("the quote about hexagons is pinned to the hexagons' tree", () => {
  const pile = grove.piles.find(pile => pile.hang);
  const quote = pin([pile]).find(pose => pose.item.kind === "paper");
  assert.match(quote.item.text, /hexagons/);
  assert.ok(!quote.hanging && Math.hypot(quote.x - pile.start.x, quote.z - pile.start.z) < 1.5);
});

test("the bookshelf and Tools sheets have feather bookmarks and keep their printed UVs when bent", () => {
  for (const sheet of grove.piles.flatMap(pile => pile.things).filter(thing => ["shelves", "tools"].includes(thing.name))) {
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

test("on a slender trunk, or one with low boughs, the pages still sit on the bark without crossing", () => {
  const [pile] = grove.piles;
  // A 25 cm trunk whose slices above 1.9 m take in boughs, as a thinned pine's do.
  const trunkAt = (tree, y) => ({ x: tree.x, z: tree.z, y: heightAt(tree.x, tree.z) + y, radius: y > 1.9 ? 2 : 0.25 });
  const pages = pin([pile], { trunkAt });
  assert.equal(pages.length, pile.things.length);
  for (const a of pages) {
    assert.ok(Math.hypot(a.x - pile.start.x, a.z - pile.start.z) < 0.4, `${a.item.name} hangs in the air`);
    for (const b of pages) {
      if (a === b || a.yaw !== b.yaw) continue;
      assert.ok(Math.abs(a.y - b.y) >= (a.cell.height + b.cell.height) / 2, `${a.item.name} crosses ${b.item.name}`);
    }
  }
});

test("a pile whose tree has gone stands on a post and leaves the other piles alone", () => {
  const moved = grove.piles.map((pile, i) => (i === 1 ? { ...pile, start: { x: 0, y: 0.6, z: 0 } } : pile));
  // As the scene's measure does, this one fails for anything that is not a tree of the forest.
  const trunkAt = (tree, y) => {
    if (!tree.kind) throw new Error("not a tree of the forest");
    return { x: tree.x, z: tree.z, y: heightAt(tree.x, tree.z) + y, radius: 0.3 };
  };
  const poses = pin(moved, { trunkAt });
  assert.equal(poses.length, items.length);
});

test("on a tree that leans and bows, sheets clear the bark and nothing hangs before the quote", () => {
  // Leans 0.4 m back by 2 m, bows toward the visitor in between, and thickens as it forks.
  const lean = facing => (tree, y) => {
    const back = -0.2 * y + 0.15 * Math.sin(y);
    return { x: tree.x + back * Math.sin(facing), z: tree.z + back * Math.cos(facing), y: heightAt(tree.x, tree.z) + y, radius: 0.28 + 0.06 * y };
  };
  for (const pile of grove.piles.filter(pile => !pile.around)) {
    const facing = (pile.facing * Math.PI) / 180;
    const trunkAt = lean(facing);
    const ahead = p => p.x * Math.sin(facing) + p.z * Math.cos(facing);
    const aside = p => p.x * Math.cos(facing) - p.z * Math.sin(facing);
    let tree;
    treesNear(pile.start.x, pile.start.z, 2, found => { tree = found; });
    const poses = pin([pile], { trunkAt });
    for (const pose of poses.filter(pose => !pose.hanging && Math.abs(pose.yaw - facing) < 0.01)) {
      const bark = trunkAt(tree, pose.y - heightAt(tree.x, tree.z));
      assert.ok(ahead(pose) >= ahead(bark) + bark.radius, `${pose.item.name} is inside the trunk`);
    }
    const quote = poses.find(pose => pose.item.kind === "paper");
    for (const pose of poses.filter(pose => pose.hanging)) {
      assert.ok(ahead(pose) < ahead(quote) || Math.abs(aside(pose) - aside(quote)) > (pose.width + quote.width) / 2, `${pose.item.name} hangs before the quote`);
    }
  }
});

test("nothing pinned to a trunk sticks out past it or stands off it, but for the two flat sheets", () => {
  // As slender as the thinnest aspen that carries things, leaning a quarter of a metre per metre.
  const trunkAt = (tree, y) => ({ x: tree.x + 0.25 * y, z: tree.z, y: heightAt(tree.x, tree.z) + y, radius: 0.2 });
  const spot = new THREE.Vector3();
  for (const pile of grove.piles.filter(pile => !pile.board)) {
    let tree;
    treesNear(pile.start.x, pile.start.z, 2, found => { tree = found; });
    for (const pose of pin([pile], { trunkAt }).filter(pose => !pose.hanging)) {
      const sheet = new THREE.Mesh(wrapped(THREE, pose.width, pose.bend));
      sheet.position.set(pose.x, pose.y, pose.z);
      sheet.rotation.set(pose.pitch, pose.yaw, pose.roll, "YZX");
      sheet.scale.set(pose.width, 1, pose.cell.height);
      sheet.updateMatrixWorld();
      const { position } = sheet.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        spot.fromBufferAttribute(position, i).applyMatrix4(sheet.matrixWorld);
        const bark = trunkAt(tree, spot.y - heightAt(tree.x, tree.z));
        const off = Math.hypot(spot.x - bark.x, spot.z - bark.z) - bark.radius;
        assert.ok(off > -0.01 && off < 0.04, `${pose.item.name} is ${off} m off the bark`);
      }
    }
  }
});

test("pages are worn each in its own way, the same on every visit, with their lower corners lifted", () => {
  const lifts = grove.piles.flatMap(pile => pile.things).filter(thing => thing.kind === "paper").map(page => {
    const { position } = wornSheet(THREE, page, 0.6).attributes;
    assert.deepEqual([...wornSheet(THREE, page, 0.6).attributes.position.array], [...position.array]);
    const corner = position.getY(position.count - 1);
    assert.ok(corner > 0 && corner < 0.06, `${page.name} curls ${corner}`);
    return corner.toFixed(4);
  });
  assert.ok(new Set(lifts).size > lifts.length * 0.8);
});
