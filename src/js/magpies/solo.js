// The rainbow solo from A Time of Gifts, relief/attitude.py and relief/plumage.py.
const { PI, sin, cos, max, min, hypot } = Math;
const ink = [23, 22, 28];
const cream = [245, 216, 165];
const teal = [35, 88, 77];
const roll = [1, 0, 0];
const yaw = [0, 1, 0];
const pitch = [0, 0, 1];
const add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
const scale = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
const unit = (v) => scale(v, 1 / max(1e-8, hypot(...v)));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = ([x, y, z], [i, j, k]) => [y * k - z * j, z * i - x * k, x * j - y * i];
const mix = (a, b, t) => add(scale(a, 1 - t), b, t);
const series = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

function spin(axis, angle, v) {
  const tilted = add(scale(v, cos(angle)), cross(axis, v), sin(angle));
  return add(tilted, axis, dot(axis, v) * (1 - cos(angle)));
}

function rotation(p, u) {
  const axes = [roll, yaw, pitch].map((v) => {
    const extra = spin(unit([1, 0.38, 0]), 2 * PI * u * u * (3 - 2 * u), v);
    const bank = spin(roll, p.bank, extra);
    const turn = spin(yaw, PI + 0.48 * sin(1.48 * (p.note - 14)), bank);
    return spin(pitch, p.angle - PI, turn);
  });
  return ([x, y, z]) => add(add(scale(axes[0], x), axes[1], y), axes[2], z);
}

function surface(rows, color, paint) {
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      b = rows[i];
    for (let j = 1; j < a.length; j++) {
      paint([a[j - 1], a[j], b[j], b[j - 1]], color(i - 1, j - 1));
    }
  }
}

function body(paint) {
  const stations = [
    [-0.52, 0.02, 0.02, 0, 0],
    [-0.37, -0.05, 0.06, 0.064, 0],
    [-0.25, -0.113, 0.095, 0.1, 0.86],
    [-0.12, -0.114, 0.128, 0.115, 1.05],
    [0.035, -0.115, 0.14, 0.118, 0.49],
    [0.12, -0.115, 0.136, 0.106, 0],
    [0.22, -0.11, 0.087, 0.089, 0],
    [0.31, -0.07, -0.07, 0, 0],
  ];
  const shell = stations.map(([x, top, bottom, width, seam]) =>
    series(17, (j) => {
      const a = j <= 4 ? seam * (j / 2 - 1) : seam + ((PI - seam) * (j - 4)) / 6;
      return [x, (top + bottom + (bottom - top) * cos(a)) / 2, width * sin(a)];
    }),
  );
  surface(shell, (_, j) => (j < 4 ? scale(cream, 0.84) : ink), paint);
  const head = series(9, (i) => {
    const a = (i * PI) / 8;
    return series(13, (j) => [
      0.316 + 0.148 * cos(a),
      -0.069 + 0.123 * sin(a) * sin((j * PI) / 6),
      0.118 * sin(a) * cos((j * PI) / 6),
    ]);
  });
  surface(head, () => ink, paint);
  const bill = [
    [0.405, -0.068, 0.052, 0.045],
    [0.49, -0.052, 0.034, 0.03],
    [0.6, -0.035, 0, 0],
  ];
  surface(
    bill.map(([x, y, h, w]) => series(9, (i) => [x, y + h * cos((i * PI) / 4), w * sin((i * PI) / 4)])),
    () => ink,
    paint,
  );
  for (const side of [-1, 1]) {
    paint(
      series(10, (i) => [0.38 + 0.012 * cos((i * PI) / 5), -0.095 + 0.012 * sin((i * PI) / 5), side * 0.111]),
      cream,
    );
  }
}

function feather(paint, root, ray, width, color, thin) {
  const bands = [0, 0.38, 0.78, 1.014];
  const taper = [0.02, 1, 0.86, 0.14];
  const rows = bands.map((t, i) => {
    const center = add(root, ray, t);
    return [-1, 1].map((s) => add(center, width, s * taper[i]));
  });
  const shades = thin ? [[26, 42, 51], scale(color, 0.84), color] : [color, color, color];
  for (let i = 0; i < 3; i++) {
    paint([...rows[i], rows[i + 1][1], rows[i + 1][0]], shades[i], thin, true);
  }
}

function wing(paint, p, side, effort) {
  const lift = effort * cos(p.phase);
  const flex = max(0, lift);
  const arm = 0.24 + 0.83 * effort * sin(p.phase);
  const hand = arm - 0.32 * lift - 0.4 * flex;
  const wrist = [0.16 - 0.13 * flex, -0.42 * sin(arm), side * 0.42 * cos(arm)];
  const span = [0.21 - 0.23 * flex, -0.62 * sin(hand), side * 0.62 * cos(hand)];
  for (let i = 0; i < 16; i++) {
    const u = i / 15;
    const root = add(scale(wrist, 1 - 0.84 * u * u), roll, -0.18 * u);
    const length = 1.12 - 0.72 * u ** 1.4 - 0.19 * max(0, 1 - 4 * u);
    const ray = add(scale(span, length), roll, -0.05 - 0.54 * sin(1.83 * u));
    const across = unit([0.62 * length, ray[0] * sin(hand), -side * ray[0] * cos(hand)]);
    const tint = mix(teal, [235, 155, 37], 0.5 + 0.5 * sin(p.phase * 0.6 + 5.4 * u));
    const base = u < 0.61 ? scale(cream, 0.72) : [24, 49, 69];
    const color = scale(mix(base, tint, p.shine), 0.91 + 0.09 * cos(i));
    feather(paint, root, ray, scale(across, 0.86 / 16), color, true);
  }
  const chord = [
    [0.13, 0.17, -0.04, -0.04, -0.32],
    [0.32, 0.13, 0.09, -0.21, -0.35],
    [0.71, 0.07, 0.035, -0.15, -0.37],
    [0.86, 0.04, -0.045, -0.12, -0.37],
    [1, 0, -0.12, -0.12, -0.37],
  ];
  for (const side of [-1, 1]) {
    const patch = chord.map(([t, ...xs]) =>
      xs.map((x) => add(scale(wrist, t), [x, side * (0.038 - 0.032 * t), 0])),
    );
    surface(patch, (i, j) => (i < 3 && j === 1 ? cream : ink), paint);
  }
}

function gild(points, color, light, thin) {
  const [a, b, c, d] = points;
  const n = unit(cross(add(c, a, -1), add(d, b, -1)));
  const lit = -Math.sign(n[2]) * dot(n, [0.8, 0.4, -0.45]);
  const barb = min(0.85, (color[0] + color[1] + color[2]) / 240) ** 1.5;
  const warmth = thin ? (0.25 + 0.75 * Math.abs(lit)) * barb : 0.12 * max(0, lit);
  const shade = scale(color, 0.86 + 0.14 * lit);
  const rgb = add(shade, [255, 158, 44], warmth * light * light * (3 - 2 * light));
  return `rgb(${rgb.map(Math.round).join(",")})`;
}

export function drawSolo(ctx, p) {
  const u = min(1, max(0, (p.note - 14.55) / 2.65));
  const rotate = rotation(p, u);
  const faces = [];
  function paint(vertices, color, thin = false, shaft = false) {
    const points = vertices.map(rotate);
    const depth = points.reduce((sum, v) => sum + v[2], 0) / points.length;
    faces.push({ points, depth, shaft, fill: gild(points, color, p.light, thin) });
  }
  body(paint);
  const fan = 0.051 + 0.019 * sin(p.phase - 0.5);
  for (let i = -3; i <= 3; i++) {
    const root = [-0.27, 0.025 + 0.004 * i * i, 0.03 * i];
    const tip = [-1.34 + 0.033 * i * i, 0.018 + 0.008 * i * i, fan * i];
    const color = mix(ink, teal, 0.49 + 0.24 * sin(i + 2 * p.bank));
    feather(paint, root, add(tip, root, -1), [0, 0, 0.067], color, false);
  }
  const effort = (1 - p.glide) * (1 - 0.92 * sin(PI * u));
  for (const side of [-1, 1]) wing(paint, p, side, effort);

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.lineJoin = "round";
  const focal = (max(ctx.canvas.width, ctx.canvas.height) * 1140) / 1024;
  for (const face of faces.sort((a, b) => b.depth - a.depth)) {
    const points = face.points.map(([x, y, z]) => {
      const k = p.size / (1 + (p.size * z) / focal);
      return [x * k, y * k];
    });
    ctx.beginPath();
    for (const v of points) ctx.lineTo(...v);
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = face.fill;
    ctx.lineWidth = 0.7;
    ctx.fill();
    ctx.stroke();
    if (face.shaft) {
      const [a, b, c, d] = points;
      ctx.beginPath();
      ctx.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      ctx.lineTo((c[0] + d[0]) / 2, (c[1] + d[1]) / 2);
      ctx.strokeStyle = "rgba(15,24,31,0.6)";
      ctx.lineWidth = max(0.6, p.size * 0.008);
      ctx.stroke();
    }
  }
  ctx.restore();
}
