// Shot 1, from relief/moonlit.cu and relief/swoop.hpp. Distances use the
// original 1024 × 640 frame. One bass pulse advances about 0.97 film seconds.
const trio = [
  { delay: 0, speed: 243, height: 169, depth: 3.8, rate: 0.211, seed: 4.2, size: 78.25, start: 0.21 },
  { delay: 1.45, speed: 226, height: 202, depth: 3.25, rate: 0.187, seed: 1.3, size: 68.32, start: 0.48 },
  { delay: 3.05, speed: 228, height: 132, depth: 4.25, rate: 0.17, seed: 0.8, size: 99.92, start: 1.38 },
];

const { sin, cos, PI, exp, hypot } = Math;
const clamp = (t) => Math.max(0, Math.min(1, t));
export function ease(t) {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
}

function velocity(x, y, z) {
  return [10 * (y - x), x * (28 - z) - y, x * y - (8 * z) / 3];
}

// The birds follow the same orbit at different rates. Save every hundredth
// midpoint step so seeking is reproducible without storing the entire orbit.
const checkpoints = [[1, 1, 1, 0]];
function advance([x, y, z, distance], dt) {
  const [a, b, c] = velocity(x, y, z);
  const [dx, dy, dz] = velocity(x + (a * dt) / 2, y + (b * dt) / 2, z + (c * dt) / 2);
  return [x + dx * dt, y + dy * dt, z + dz * dt, distance + dt * hypot(dx, dy, dz)];
}

function lorenz(t) {
  const step = Math.floor(1000 * t);
  const block = Math.floor(step / 100);
  const start = Math.min(block, checkpoints.length - 1);
  let point = checkpoints[start];
  for (let i = 100 * start; i < step; i++) {
    point = advance(point, 0.001);
    if ((i + 1) % 100 === 0) checkpoints.push(point);
  }
  return advance(point, t - step / 1000);
}

function position(bird, index, second) {
  const { rate, height, depth, speed, delay } = bird;
  const age = second - delay;
  const t = Math.max(0, age * rate);
  const [x, y, z, distance] = lorenz(t);
  const climb = Math.max(0, age - 0.415 / rate);
  const lift = 23 * (climb - 0.4 * (1 - exp(-climb / 0.4)));
  const recovery = clamp(((t - 0.42) * 3.05) / (rate * 6));
  const travel = 29 + 0.8 * speed * age + 1.7 * distance - 138 * ease(recovery);
  const altitude = height + depth * (z - 0.52 * y - 0.48);

  // Track the flock after the opening swoop. Take out the forward drift
  // and unbounded climb, retaining the later turns and arc-length surges.
  const follow = ease((second - 3.55) / 2.3);
  const drift = sin(distance / 105 + index * 2.3);
  const across = 772 - index * 249 + 2.6 * x + 23 * drift;
  const rise = 47 + 38 * sin(distance / 82 + index * 3);
  return {
    x: travel + follow * (across - travel),
    y: altitude - (1 - follow) * (lift + 28 * (1 - cos(PI * recovery))) - follow * rise,
    t,
    age,
    follow,
    travel,
    distance,
  };
}

// Counts 1, 3 and 5 of the ten-note figure carry the downstrokes.
export function motion(beat) {
  const count = ((beat + 2) % 2) * 5;
  const strokes = Math.min(2.5, count / 2) + Math.max(0, (count - 9) / 2);
  const glide = ease((count - 4.23) / 0.67) * ease((10 - count) / 0.55);
  const swing = sin(PI * clamp((count - 5) / 5)) ** 2;
  return { phase: PI * (1.5 + 2 * strokes), glide, swing };
}

function pose(bird, index, beat) {
  const second = 0.035 + 0.968 * beat;
  const p = position(bird, index, second);
  const next = position(bird, index, second + 0.01);
  const { t, age, follow } = p;
  const fall = ease((t - 0.19) / 0.12) * (1 - ease((t - 0.34) / 0.085));
  const vx = (next.travel - p.travel) * 100;
  const vy = (next.y - p.y) * 100 * (0.56 + 0.23 * fall);
  const clock = age + bird.start + 45 / bird.speed;
  const size = bird.size * (0.95 + 0.12 * sin(clock * 0.94 + bird.seed));

  const m = motion(beat - index * 0.043);
  const glide = ease((t - 0.153) / 0.032) * (1 - follow * (1 - m.glide));
  const phase = t < 0.18 ? PI * (1.5 + 5.8 * (age - 0.18 / bird.rate)) : m.phase;
  const spread = 0.95 - 0.65 * fall + 0.1 * sin(bird.seed) - 0.46 * ease((t - 0.42) / 0.36);
  const bank = 0.49 + 0.32 * cos(2.35 * clock + bird.seed) + 0.24 * sin(bird.seed + clock * 1.2);
  return {
    x: p.x,
    y: p.y + 2.6 * cos(phase) * (1 - glide),
    bank: bank + glide * (spread - bank) + 0.22 * follow * sin(age * 1.4),
    size,
    phase,
    glide,
    angle: Math.atan2(vy, vx),
    pitch: 0.15 * fall,
    distance: p.distance,
    index,
  };
}

export function flock(beat) {
  const birds = trio.map((bird, i) => pose(bird, i, beat));
  const drift = 94 * sin((birds[0].distance - 154) / 13) * ease((beat - 4) / 3);
  for (const bird of birds) bird.x += drift;
  return birds;
}
