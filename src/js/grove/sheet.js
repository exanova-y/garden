// A homepage sheet as a texture: the opening lines of its Markdown, links
// underlined, on the desk's paper colour (--sheet in src/css/garden.css).
import { seedOf, wearEdges } from "./weather.js";

const PAPER = "#e6d9b8";
const INK = "#1a1508"; // darker than the desk's ink: sunlit paper in the scene washes thin strokes out
const SERIF = '"CMU Serif", Georgia, serif';

function wrap(pen, text, width) {
  const lines = [];
  let offset = 0;
  for (const paragraph of text.split("\n")) {
    let start = 0;
    for (const word of paragraph.matchAll(/\S+/g)) {
      const end = word.index + word[0].length;
      if (word.index > start && pen.measureText(paragraph.slice(start, end)).width > width) {
        lines.push({ start: offset + start, line: paragraph.slice(start, word.index).trimEnd() });
        start = word.index;
      }
    }
    lines.push({ start: offset + start, line: paragraph.slice(start) });
    offset += paragraph.length + 1;
  }
  return lines;
}

// Match links before wrapping. A long title can span several lines, each
// with its own underline and hit rectangle.
function ranges(text, links) {
  let cursor = 0;
  const spans = [];
  for (const { label, href } of links) {
    const start = text.indexOf(label, cursor);
    if (start < 0 || !label) continue;
    cursor = start + label.length;
    spans.push({ start, end: cursor, href });
  }
  return spans;
}

export function sheetTexture(THREE, { name, text, width, height, links = [], bookmark, full }, paper) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = Math.round((640 * height) / width);
  const pen = canvas.getContext("2d");
  pen.fillStyle = PAPER;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = INK;
  const margin = bookmark ? 40 : 46;
  let y = margin + 26;
  const available = canvas.width - margin * 2;
  const base = bookmark ? 28 : 27;
  let size = base;
  let lines, leading;
  // Measure in the visitor's serif font. A long URL can be wider than a whole line.
  for (; ; size--) {
    pen.font = `${size}px ${SERIF}`;
    lines = wrap(pen, text, available);
    leading = bookmark && lines.length <= 9 ? 41 : 36;
    if (!full) break;
    leading = Math.round(leading * size / base);
    const last = y + (bookmark ? 8 + 46 - leading : 0) + (lines.length - 1) * leading;
    if (size === 1 || (last <= canvas.height - margin && lines.every(({ line }) => pen.measureText(line).width <= available))) break;
  }
  const body = pen.font;
  // Outlined as well as filled: the serif's hairlines otherwise blur into the
  // paper when the sheet is drawn small on screen.
  pen.strokeStyle = INK;
  pen.lineWidth = 0.9;
  // Where each link was written, as fractions of the sheet from its top left,
  // so a tap on the sheet can find the link under it (piles.js linkAt).
  const spans = ranges(text, links);
  const spots = [];
  for (const { start, line } of lines) {
    const end = start + line.length;
    const title = bookmark && start === 0;
    if (title) {
      y += 8;
      pen.font = `italic 40px ${SERIF}`;
    }
    if (y > canvas.height - margin) break;
    pen.fillText(line, margin, y);
    pen.strokeText(line, margin, y);
    for (const span of spans) {
      if (span.start >= end || span.end <= start) continue;
      const left = margin + pen.measureText(line.slice(0, Math.max(0, span.start - start))).width;
      const right = margin + pen.measureText(line.slice(0, span.end - start)).width;
      pen.fillRect(left, y + 5, right - left, 2);
      const top = y - Math.min(size, 27);
      spots.push({
        href: span.href, left: left / canvas.width, right: right / canvas.width,
        top: top / canvas.height, bottom: (top + leading) / canvas.height,
      });
    }
    if (title) pen.font = body;
    y += title ? 46 : leading;
  }
  // Fibres and creases go through the writing (paper.js), then the edges wear.
  paper?.press(canvas, seedOf(name));
  wearEdges(pen, name);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.userData.links = spots;
  return texture;
}
