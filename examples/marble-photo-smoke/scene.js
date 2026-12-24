import { createSmoke } from "./solver.js";

// Matches background-position in marble.css, so the canvas covers the still exactly.
const FOCUS = [.42, .5];
const canvas = document.querySelector("#smoke");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

// Lorenz derived his equations from convection between two plates, where x is
// the speed and direction of the roll. Here x turns the largest eddies.
const roll = [1, 1, 20];
function convection(dt) {
  const steps = 8, h = .07 * dt / steps;
  for (let i = 0; i < steps; i++) {
    const [x, y, z] = roll;
    roll[0] += h * 10 * (y - x);
    roll[1] += h * (x * (28 - z) - y);
    roll[2] += h * (x * y - 8 * z / 3);
  }
  return roll[0] / 12;
}

const pointer = { x: 0, y: 0, dx: 0, dy: 0, seen: false };
function follow(event) {
  const { innerWidth: w, innerHeight: h } = window;
  const ratio = w / h / (1280 / 595);
  const span = [Math.min(1, ratio), Math.min(1, 1 / ratio)];
  const x = FOCUS[0] * (1 - span[0]) + span[0] * event.clientX / w;
  const y = FOCUS[1] * (1 - span[1]) + span[1] * event.clientY / h;
  if (pointer.seen) {
    pointer.dx += (x - pointer.x) * 1280 / 595;
    pointer.dy += y - pointer.y;
  }
  Object.assign(pointer, { x, y, seen: true });
}

function push() {
  const limit = (d) => Math.max(-.012, Math.min(.012, .2 * d));
  const force = [pointer.x, pointer.y, limit(pointer.dx), limit(pointer.dy)];
  pointer.dx = pointer.dy = 0;
  return force;
}

async function start() {
  const load = async (name) => {
    const image = new Image();
    image.src = `/assets/marble/${name}.webp`;
    await image.decode();
    return image;
  };
  const smoke = createSmoke(canvas, ...await Promise.all([load("smoke"), load("objects"), load("light")]));
  let last, frame;

  function render(now) {
    const dt = Math.min(1 / 30, (now - (last ?? now)) / 1000);
    last = now;
    if (dt > 0) smoke.step(dt, convection(dt), push());
    smoke.show(FOCUS);
    if (!reduced.matches) frame = requestAnimationFrame(render);
  }
  function restart() {
    cancelAnimationFrame(frame);
    last = undefined;
    frame = requestAnimationFrame(render);
  }
  function resize() {
    const ratio = Math.min(1.5, devicePixelRatio);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    restart();
  }
  canvas.addEventListener("webglcontextlost", () => {
    cancelAnimationFrame(frame);
    canvas.hidden = true;
  });
  reduced.addEventListener("change", restart);
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", follow);
  resize();
}

start().catch((error) => {
  canvas.hidden = true;
  console.warn("Showing the still photograph:", error);
});
