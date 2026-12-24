import { flock, ease, motion } from "./flight.js";

const { PI, sin, cos, exp, atan2 } = Math;
const bell = (x) => exp(-x * x);

// Both pairs in the final cut use the orbit in magpies/flight.hpp.
// The second pair comes closer and catches the valley's golden light.
function duet(beat, u, finale) {
  const m = motion(beat);
  return [0, 1].map((side) => {
    const angle = 2.47 * u + side * PI;
    const x = 539 - 106 * u - 64 * u ** 3 + 184 * cos(angle);
    const y = 311 + 139 * sin(angle) - 15 * u;
    const vx = -106 - 192 * u * u - 184 * 2.47 * sin(angle);
    const vy = 139 * 2.47 * cos(angle) - 15;
    return {
      ...m,
      x,
      y,
      angle: atan2(vy, vx),
      size: (120 + 26 * cos(angle)) * 1.38 * exp(-0.105 * u * u) * (finale ? 1 : 0.74),
      bank: 0.9 + 0.32 * cos(2 * u + side * PI) + (side ? -0.28 : 0.28) * m.swing,
      light: 0.94 * exp(-0.5 * u * u),
      plumage: finale ? "gold" : "emerald",
    };
  });
}

// relief/distant.cu projects the solo right to left, receding as it rolls.
function solo(beat, age) {
  const m = motion(beat + 0.052);
  const s = age * 0.97;
  const speed = 1240 / (6.8 * 0.97);
  const d = -84 + speed * s;
  const u = d / 1024;
  const y = 262 - 92 * u + 38 * sin(2.6 * u + 0.5) + 5 * sin(2.1 * s + 0.4);
  const vy = ((-92 + 98.8 * cos(2.6 * u + 0.5)) * speed) / 1024 + 10.5 * cos(2.1 * s + 0.4);
  return {
    ...m,
    note: 12.7 + age,
    x: 1024 - d,
    y: y - 4 * m.swing,
    size: 2.08 * (27 - 9 * Math.min(1, Math.max(0, u))),
    angle: atan2(vy, -speed),
    bank: 0.42 + 0.3 * sin(1.7 * s + 0.4) + 0.25 * m.swing,
    shine: 0.2 + 0.55 * bell((u - 0.42) / 0.2),
    light: ease((d - 524) / 230),
    plumage: "solo",
  };
}

// The seven returning paths sampled with seed 19 in magpies/flight.hpp.
const line = [
  [17.651576, 4.232597],
  [24.457376, 5.300949],
  [27.64488, 3.695885],
  [20.303663, 3.126917],
  [29.720731, 6.219196],
  [19.506816, 0.237422],
  [29.484125, 5.052825],
];

function train(beat, elapsed) {
  return line.map(([size, seed], k) => {
    const age = elapsed - 0.39 * k;
    const d = 380 * age - 158;
    const a = 0.0057 * d - 0.98,
      b = 2.8 * age + seed;
    const slope = 0.456 * cos(a) + ((24 * 2.8) / 380) * cos(b);
    const m = motion(beat - 0.043 * k);
    return {
      ...m,
      x: 1024 - d,
      y: 286 + 80 * sin(a) + 24 * sin(b) + 16 * cos(4 * k),
      angle: atan2(slope, -1),
      size: 30 + 1.29 * size + 7 * sin(a),
      bank: 0.46 + 0.34 * cos(a) + 0.23 * sin(b) + 0.22 * m.swing,
      light: 0.85 * bell((d - 372) / 265),
      plumage: "gold",
    };
  });
}

// Give the wave's birdless measures to the opening Lorenz flight. Entries
// overlap offscreen so a new formation can arrive as the last one leaves.
export function passage(pulse) {
  const beat = ((pulse % 32) + 32) % 32;
  const birds = [];
  if (beat < 14 || beat > 30.5) {
    const t = beat < 14 ? beat : beat - 32;
    const exit = Math.max(0, t - 9.85);
    for (const bird of flock(t)) {
      bird.x += 315 * (exit - 0.6 * (1 - exp(-exit / 0.6)));
      birds.push(bird);
    }
  }
  if (beat >= 12 && beat < 17) birds.push(...duet(beat, beat - 14.5, false));
  if (beat >= 15.75 && beat < 23) birds.push(solo(beat, (beat - 15.75) * 0.94));
  if (beat >= 21.7 && beat < 28.5) birds.push(...train(beat, (beat - 21.7) * 0.9));
  if (beat >= 27) birds.push(...duet(beat, beat - 29.5, true));
  return birds.filter((p) => p.x > -320 && p.x < 1344).sort((a, b) => a.size - b.size);
}
