import { ShaderMount } from "./vendor/paper-shaders/shader-mount.js";
import { fragment } from "./dusk-shader.js";

async function photo(name) {
  const image = new Image();
  image.src = `/assets/dusk/${name}.png`;
  await image.decode();
  return image;
}

const scene = document.querySelector("#dusk");
const controls = document.querySelector("footer");
const motion = document.querySelector("#motion");
const blend = document.querySelector("input[type=range]");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function animate(shader) {
  const period = 36000;
  let time = 10000;
  let playing = false;
  let previous;
  let request;

  function draw() {
    shader.setFrame(time);
    blend.value = 50 - 50 * Math.cos(time * 2 * Math.PI / period);
  }

  function tick(now) {
    request = requestAnimationFrame(tick);
    const elapsed = now - previous;
    if (elapsed < 1000 / 30) return;
    previous = now;
    time = (time + Math.min(elapsed, 100)) % period;
    draw();
  }

  function play(enabled) {
    playing = enabled;
    motion.classList.toggle("paused", !playing);
    motion.setAttribute("aria-label", playing ? "Pause animation" : "Play animation");
    cancelAnimationFrame(request);
    if (playing && !document.hidden) {
      previous = performance.now();
      request = requestAnimationFrame(tick);
    }
  }

  motion.addEventListener("click", () => play(!playing));
  blend.addEventListener("input", () => {
    play(false);
    time = period * Math.acos(1 - blend.valueAsNumber / 50) / (2 * Math.PI);
    draw();
  });
  document.addEventListener("visibilitychange", () => play(playing));
  reduced.addEventListener("change", () => play(!reduced.matches));
  motion.hidden = blend.hidden = false;
  draw();
  play(!reduced.matches);
}

let idle;
function showControls() {
  controls.classList.remove("quiet");
  clearTimeout(idle);
  idle = setTimeout(() => controls.classList.add("quiet"), 3500);
}
for (const event of ["pointermove", "pointerdown", "keydown"]) {
  document.addEventListener(event, showControls);
}
showControls();

try {
  const [u_light, u_field] = await Promise.all([photo("light"), photo("field")]);
  animate(new ShaderMount(scene, fragment, { u_light, u_field },
    { antialias: false }, 0, 0, 1, 1_600_000, ["u_field"]));
} catch (error) {
  scene.replaceChildren();
  console.warn("Showing the still field", error);
}
