// Articulated wings and tail from A Time of Gifts, scripts/magpies/feathers.hpp.
// Geometry is in body lengths, with the shoulder at the origin.
const { sin, cos, max, min, hypot } = Math;
const ink = "#16172d";
const blue = "#20375b";
const teal = "#216172";

function mix(a, b, t) {
  const rgb = [1, 3, 5].map((i) => {
    const start = parseInt(a.slice(i, i + 2), 16);
    return Math.round(start + t * (parseInt(b.slice(i, i + 2), 16) - start));
  });
  return `rgb(${rgb.join(",")})`;
}

export function drawMagpie(ctx, p, light) {
  const white = p.plumage ? "#ffe4aa" : "#e8dfed";
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.scale(p.size, p.size);

  function paint(color, ...points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.fill();
  }

  function oval(color, x, y, w, h) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function feather(x, y, dx, dy, width, tone, shine = 0) {
    const scale = width / max(0.025, hypot(dx, dy));
    const wx = -dy * scale,
      wy = dx * scale;
    const a = x + dx * 0.38,
      b = y + dy * 0.38;
    const c = x + dx * 0.78,
      d = y + dy * 0.78;
    const u = x + dx,
      v = y + dy;
    paint(
      tone,
      x,
      y,
      a + wx,
      b + wy,
      c + 0.83 * wx,
      d + 0.83 * wy,
      u + 0.36 * wx,
      v + 0.36 * wy,
      u + 0.014 * dx,
      v + 0.014 * dy,
      u - 0.36 * wx,
      v - 0.36 * wy,
      c - 0.92 * wx,
      d - 0.92 * wy,
      a - wx,
      b - wy,
    );
    paint(
      "#0b112c40",
      x,
      y,
      a + 0.3 * wx,
      b + 0.3 * wy,
      c + 0.45 * wx,
      d + 0.45 * wy,
      u,
      v,
      c - 0.43 * wx,
      d - 0.43 * wy,
      a - 0.42 * wx,
      b - 0.42 * wy,
    );
    if (shine > 0) {
      ctx.globalAlpha = shine;
      paint(
        highlight,
        a,
        b,
        c + 0.65 * wx,
        d + 0.65 * wy,
        u,
        v,
        u - 0.08 * dx - 0.46 * wx,
        v - 0.08 * dy - 0.46 * wy,
        c - 0.55 * wx,
        d - 0.55 * wy,
      );
      ctx.globalAlpha = 1;
    }
    paint("#10162b99", x, y, u, v, c - 0.12 * wx, d - 0.12 * wy);
  }

  const axis = 0.056 + 0.025 * sin(p.phase - 0.5);
  const emerald = p.plumage === "emerald";
  const highlight = emerald ? "#95f6db" : mix("#91d9ff", "#ffe19c", light);
  for (const j of [-3, 3, -2, 2, -1, 1, 0]) {
    const tone = mix(ink, teal, 0.49 + 0.27 * sin(j + 2 * p.bank));
    feather(-0.27, 0.03 * j, -1.07 + 0.038 * j * j, (axis - 0.03) * j + 0.018, 0.067, tone);
  }

  function wing(side) {
    // The wrist lags the shoulder on the upstroke and locks on a glide.
    const lift = (1 - p.glide) * cos(p.phase);
    const flex = max(0, lift);
    const angle = 0.24 + 0.83 * (1 - p.glide) * sin(p.phase) + side * p.bank;
    const x = 0.16 - 0.13 * flex,
      y = -0.42 * sin(angle);
    const span = -0.62 * sin(angle - 0.32 * lift - 0.4 * flex);
    const lit = (0.5 + 0.45 * light) * min(1, Math.abs(span) * 1.86);
    const tip = 0.21 - 0.23 * flex;
    paint(ink, 0.17, 0, x, y, x + 0.43 * tip - 0.16, y + 0.43 * span, x - 0.37, y, -0.32, 0.01);
    for (let j = 15; j >= 0; j--) {
      const u = j / 15,
        reach = 1 - 0.84 * u * u;
      const rx = x * reach - 0.18 * u,
        ry = y * reach;
      const length = 1.12 - 0.72 * u ** 1.4 - 0.19 * max(0, 1 - 4 * u);
      const dx = tip * length - 0.05 - 0.54 * sin(1.83 * u),
        dy = span * length;
      const hue = 0.5 + 0.5 * sin(p.phase + u * 5.4);
      const base = p.plumage ? "#287772" : "#7384bf";
      const tone = mix(u < 0.61 ? base : blue, emerald ? "#3affcc" : "#ffba49", light * lit * hue);
      feather(rx, ry, dx, dy, 0.054, tone, lit * 0.64);
      const k = 0.32 + 0.32 * u;
      feather(rx, ry, dx * k, dy * k, 0.043, mix(ink, blue, 0.43 + 0.27 * sin(9 * u)));
    }
    paint(ink, 0.12, 0, x, y, x - 0.17, y, -0.29, 0.02);
    paint(white, 0.1, 0, x * 0.72, y * 0.72, x * 0.84 - 0.07, y * 0.84, x * 0.7 - 0.15, y * 0.7, -0.2, 0.02);
  }

  wing(-1);
  wing(1);
  paint(
    ink,
    -0.52,
    0.02,
    -0.25,
    -0.113,
    0.2,
    -0.115,
    0.31,
    -0.07,
    0.25,
    0.078,
    0.1,
    0.143,
    -0.12,
    0.128,
    -0.38,
    0.055,
  );
  paint(white, -0.37, 0.038, -0.18, -0.018, 0.035, 0.065, 0.07, 0.14, -0.09, 0.14, -0.26, 0.09);
  ctx.translate(0.16, -0.04);
  ctx.rotate(p.pitch ?? 0);
  ctx.translate(-0.16, 0.04);
  oval(ink, 0.316, -0.069, 0.148, 0.123);
  paint(ink, 0.41, -0.102, 0.535, -0.07, 0.6, -0.035, 0.45, -0.019, 0.406, -0.036);
  paint(highlight, 0.2, -0.16, 0.31, -0.198, 0.379, -0.185, 0.31, -0.18);
  oval(white, 0.38, -0.095, 0.012, 0.012);
  ctx.restore();
}
