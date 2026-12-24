// A homepage sheet as a texture: the opening lines of its Markdown, links
// underlined, on the desk's paper colour (--sheet in src/css/garden.css).
import { layPaper } from "./paper.js";

const PAPER = "#e6d9b8";
const INK = "#1a1508"; // darker than the desk's ink: sunlit paper in the scene washes thin strokes out
const SERIF = '"CMU Serif", Georgia, serif';

// The two foreground sheets share one grid. Keep the printed coordinates
// intact so a ray through the curled corner still reaches the correct word.
export function curvedSheet(THREE) {
  const sheet = new THREE.PlaneGeometry(1, 1, 8, 12).rotateX(-Math.PI / 2);
  const p = sheet.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const curl = Math.max(0, (x + z - 0.7) / 0.3) ** 2;
    p.setXYZ(i, x - 0.015 * curl, -0.11 * x * x + 0.045 * curl, z - 0.02 * curl);
  }
  sheet.computeVertexNormals();
  return sheet;
}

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

export function sheetTexture(THREE, { name, text, width, height, links = [], bookmark }, paper) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = Math.round((640 * height) / width);
  const pen = canvas.getContext("2d");
  pen.fillStyle = PAPER;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  if (paper) {
    // The desk's shaded paper (paper.js), a different piece of it for each sheet.
    layPaper(pen, paper, [...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0));
  } else {
    // Foxing: a few hundred faint specks keep the sheet from reading as flat colour.
    pen.fillStyle = "rgba(90, 64, 26, 0.07)";
    for (let i = 0; i < 500; i++) {
      const x = (i * 197) % canvas.width;
      const y = (i * 331) % canvas.height;
      pen.fillRect(x, y, 2 + (i % 3), 2 + (i % 2));
    }
  }
  pen.fillStyle = INK;
  const margin = bookmark ? 40 : 46;
  let y = margin + 26;
  const body = `${bookmark ? 28 : 27}px ${SERIF}`;
  pen.font = body;
  // Outlined as well as filled: the serif's hairlines otherwise blur into the
  // paper when the sheet is drawn small on screen.
  pen.strokeStyle = INK;
  pen.lineWidth = 0.9;
  // Where each link was written, as fractions of the sheet from its top left,
  // so a tap on the sheet can find the link under it (piles.js linkAt).
  const spans = ranges(text, links);
  const spots = [];
  const lines = wrap(pen, text, canvas.width - margin * 2);
  const leading = bookmark && lines.length <= 9 ? 41 : 36;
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
      spots.push({
        href: span.href, left: left / canvas.width, right: right / canvas.width,
        top: (y - 27) / canvas.height, bottom: (y - 27 + leading) / canvas.height,
      });
    }
    if (title) pen.font = body;
    y += title ? 46 : leading;
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.userData.links = spots;
  return texture;
}
