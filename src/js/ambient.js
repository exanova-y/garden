const audio = document.querySelector("#ambient");
const button = document.querySelector(".ambient-toggle");
const controls = [button];
const reader = document.querySelector("#reader");
// A modal makes controls outside it inert.
if (reader) controls.push(reader.appendChild(button.cloneNode(true)));

audio.volume = 0.2;
let paused = false;
function restore() {
  try {
    paused = sessionStorage.getItem("ambient-paused") === "true";
    audio.currentTime = Number(sessionStorage.getItem("ambient-time")) || 0;
  } catch {
    // Storage may be disabled.
  }
  if (paused) audio.pause();
  else play();
}

function save() {
  try {
    sessionStorage.setItem("ambient-paused", String(paused));
    sessionStorage.setItem("ambient-time", String(audio.currentTime));
  } catch {
    // Playback still works within this page.
  }
}

function render() {
  for (const control of controls) {
    control.classList.toggle("playing", !audio.paused);
    control.setAttribute("aria-label", audio.paused ? "Play background music" : "Pause background music");
  }
}

function play() {
  audio.play().catch(render);
}

for (const control of controls) {
  control.hidden = false;
  control.addEventListener("click", () => {
    paused = !audio.paused;
    if (paused) audio.pause();
    else play();
    save();
  });
}

function unlock(event) {
  if (paused || event.target.closest?.(".ambient-toggle")) return;
  if (event.type === "keydown" && event.key !== "Enter" && event.key !== " ") return;
  if (audio.paused) play();
}

audio.addEventListener("playing", () => {
  render();
  document.removeEventListener("click", unlock, true);
  document.removeEventListener("keydown", unlock, true);
});
audio.addEventListener("pause", render);
window.addEventListener("pagehide", save);
window.addEventListener("pageshow", event => {
  if (event.persisted) restore();
});
document.addEventListener("click", unlock, true);
document.addEventListener("keydown", unlock, true);
restore();
