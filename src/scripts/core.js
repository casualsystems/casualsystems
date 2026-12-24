// Shared maths and drawing shorthands. g is always a 2D canvas context, P the palette.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const hyp = Math.hypot;
// Small seeded generator, so a scene looks the same each time it is rebuilt after a resize.
export const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
  const A = hex(a),
    B = hex(b);
  return (
    "#" +
    A.map((v, i) =>
      Math.round(lerp(v, B[i], t))
        .toString(16)
        .padStart(2, "0"),
    ).join("")
  );
};
export const lum = (c) => {
  const [r, g, b] = hex(c);
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255;
};
export const on = (c, P) => (lum(c) > 0.42 ? P.ink : P.hi); // readable text colour on c
export const al = (c, a) => `rgba(${hex(c).join(",")},${a})`;

// drawing shorthands
export const disc = (g, x, y, r, c) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
  g.fill();
};
export const oval = (g, x, y, rx, ry, c, rot = 0) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU);
  g.fill();
};
// Browsers from before about 2022 have no roundRect.
export const round = (g, x, y, w, h, r) => {
  if (g.roundRect) return g.roundRect(x, y, w, h, r);
  const [a, b, c, d] = (Array.isArray(r) ? r : [r, r, r, r]).map((q) => Math.min(q, w / 2, h / 2));
  g.moveTo(x + a, y);
  g.arcTo(x + w, y, x + w, y + h, b);
  g.arcTo(x + w, y + h, x, y + h, c);
  g.arcTo(x, y + h, x, y, d);
  g.arcTo(x, y, x + w, y, a);
  g.closePath();
};
export const box = (g, x, y, w, h, r, c) => {
  g.fillStyle = c;
  g.beginPath();
  round(g, x, y, w, h, r);
  g.fill();
};
export const line = (g, pts, w, c) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = "round";
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.stroke();
};
export const vgrad = (g, y0, y1, ...stops) => {
  const k = g.createLinearGradient(0, y0, 0, y1);
  stops.forEach((c, i) => k.addColorStop(i / (stops.length - 1), c));
  return k;
};
export const glow = (g, x, y, r, c, a) => {
  const k = g.createRadialGradient(x, y, 0, x, y, r);
  k.addColorStop(0, al(c, a));
  k.addColorStop(1, al(c, 0));
  g.fillStyle = k;
  g.fillRect(x - r, y - r, r * 2, r * 2);
};
export const at = (g, x, y, rot, s, f) => {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(s, s);
  f();
  g.restore();
};
