import { passage } from "./passages.js";
import { drawMagpie } from "./plumage.js";
import { drawSolo } from "./solo.js";
import { pulse, pulseCount } from "./score.js";

const button = document.querySelector("#magpies button");
const move = document.querySelector("#move");
const canvas = document.querySelector("#magpies canvas");
const ctx = canvas.getContext("2d");
const audio = document.querySelector("#canto");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

// Enter once all three birds are visible, 3.75 seconds into the film cue.
const opening = 106.63 + 3.75;
audio.volume = 0.2;
audio.currentTime = opening;
let position = opening;
let lastFrame = 0;
let offset = 0;
let frame;

function paint(beat) {
  const { width, height } = canvas;
  const portrait = Math.max(0, Math.min(1, 1.45 - width / height));
  const scale = Math.min((width / 1024) * (1 + 0.48 * portrait), height / 355);
  ctx.clearRect(0, 0, width, height);
  for (const bird of passage(beat)) {
    if (bird.plumage) {
      bird.x *= width / 1024;
      bird.y = height * (0.5 + (bird.y - 320) / 675);
      const limit = bird.plumage === "solo" ? 355 : 665;
      bird.size *= Math.min(scale, height / limit);
    } else {
      bird.light = Math.exp(-(((bird.x - 485) ** 2 + (bird.y - 289) ** 2) / 46000));
      const lateral = (bird.x - 512) / 1024;
      bird.x = width * (0.53 + lateral * (0.93 - 0.13 * portrait));
      bird.y = height * (0.415 + portrait * [0, 0.065, 0.02][bird.index]) + ((bird.y - 200) * height) / 675;
      bird.size *= scale;
    }
    if (bird.plumage === "solo") drawSolo(ctx, bird);
    else drawMagpie(ctx, bird, bird.light);
  }
}

// Hold the last pose across resizes and playback changes while Move is off.
function render(now) {
  if (move.checked) {
    const silent = position + (now - lastFrame) / 1000;
    const t = audio.paused ? silent % (audio.duration || Infinity) : audio.currentTime;
    if (position - t > audio.duration / 2) offset += pulseCount;
    position = t;
    lastFrame = now;
    frame = requestAnimationFrame(render);
  }
  paint(pulse(position, audio.duration) + offset);
}

function refresh() {
  cancelAnimationFrame(frame);
  lastFrame = performance.now();
  render(lastFrame);
}

function resize() {
  const ratio = Math.min(2, devicePixelRatio);
  canvas.width = Math.round(canvas.clientWidth * ratio);
  canvas.height = Math.round(canvas.clientHeight * ratio);
  refresh();
}

function toggleMusic() {
  if (audio.paused) audio.play().catch(updateMusic);
  else audio.pause();
}

function updateMusic() {
  button.querySelector("u").textContent = audio.paused ? "play" : "pause";
}

button.addEventListener("click", toggleMusic);
canvas.addEventListener("click", toggleMusic);
move.addEventListener("change", refresh);
audio.addEventListener("play", updateMusic);
audio.addEventListener("pause", updateMusic);
window.addEventListener("resize", resize);
resize();
if (!reduced.matches) audio.play().catch(updateMusic);
