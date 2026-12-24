import { createFluid } from "../vendor/webgl-fluid-simulation/fluid.js";

const SPEED = .07; // Slow motion: 1 is the pace of the original demo.
const HEAD_START = 420; // Steps run while loading, so the smoke is already folded.
const STEP = 1 / 60;
const FADE = .16; // Share of the smoke that thins out per simulated second.
const LOOK = {
  DYE_RESOLUTION: 1024,
  VELOCITY_DISSIPATION: .35,
  CURL: 0,
  SPLAT_RADIUS: .45,
  BACK_COLOR: { r: 9, g: 10, b: 46 },
  BLOOM_INTENSITY: .15,
  SUNRAYS: false,
};
// Colours measured in the marble room photograph, from royal blue to violet.
const COLOURS = [[43, 61, 158], [80, 95, 215], [58, 58, 140], [105, 120, 243], [75, 76, 169], [27, 43, 125]];

const canvas = document.querySelector("#smoke");
const flow = document.querySelector("#flow");
const { sin, cos, hypot, min } = Math;

function paint([r, g, b], amount) {
  return { r: amount * r / 255, g: amount * g / 255, b: amount * b / 255 };
}

// Each source wanders on its own loop and breathes smoke along its path.
const SOURCES = 14;
let time = 0, steps = 0, breathed = 0;
function feed(fluid, dt) {
  time += dt;
  // Half-float textures round off tiny changes, which would slowly dim the smoke.
  // So smoke is added and thinned in larger amounts, on every eighth step.
  const due = ++steps % 8 === 0;
  breathed += dt;
  const span = due ? breathed : 0;
  // The same sources would crowd a narrow screen.
  const share = canvas.width < canvas.height ? .5 : 1;
  if (due) breathed = 0;
  fluid.config.DENSITY_DISSIPATION = FADE * span / dt;
  for (let i = 0; i < SOURCES; i++) {
    const a = .5 + .37 * ((i * .618) % 1), b = .5 + .37 * ((i * .414) % 1), phase = 2.4 * i;
    const x = .5 + .47 * sin(a * time + phase);
    const y = .5 + .45 * cos(b * time + 1.7 * phase);
    const turn = 1.9 * sin(.8 * time + phase) + phase;
    const force = 300 * dt * (1 + .6 * sin(1.3 * time + phase));
    const breath = .4 * share * span * (1 + .5 * sin(.9 * time + 2 * phase));
    fluid.splat(x, y, force * cos(turn), force * sin(turn), paint(COLOURS[i % COLOURS.length], breath));
  }
}

let last;
function follow(fluid, event) {
  const x = event.clientX / innerWidth, y = 1 - event.clientY / innerHeight;
  if (last) {
    const dx = x - last.x, dy = y - last.y;
    const reach = hypot(dx, dy) || 1, force = min(60, 1600 * reach) / reach;
    fluid.splat(x, y, force * dx, force * dy, paint(COLOURS[3], .02));
  }
  last = { x, y };
}

function start() {
  const fluid = createFluid(canvas, LOOK);
  for (let i = 0; i < HEAD_START; i++) {
    feed(fluid, STEP);
    fluid.step(STEP);
  }
  let before, frame;
  function render(now) {
    const dt = flow.checked ? SPEED * min(1 / 30, (now - (before ?? now)) / 1000) : 0;
    before = now;
    fluid.resize();
    if (dt > 0) {
      feed(fluid, dt);
      fluid.step(dt);
    }
    fluid.render();
    if (flow.checked) frame = requestAnimationFrame(render);
  }
  // Unticking the box holds the smoke where it is.
  function refresh() {
    cancelAnimationFrame(frame);
    before = last = undefined;
    frame = requestAnimationFrame(render);
  }
  canvas.addEventListener("webglcontextlost", () => {
    cancelAnimationFrame(frame);
    canvas.classList.remove("ready");
  });
  flow.addEventListener("change", refresh);
  addEventListener("resize", refresh);
  addEventListener("pointermove", (event) => { if (flow.checked) follow(fluid, event); });
  refresh();
  canvas.classList.add("ready");
}

// Until the box is first ticked, the page shows only the saved image.
flow.addEventListener("change", () => {
  try {
    start();
  } catch (error) {
    flow.disabled = true;
    console.warn("Showing the still image:", error);
  }
}, { once: true });
