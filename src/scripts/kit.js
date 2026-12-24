import { al, at, box, clamp, disc, line, mix, on, oval, round, TAU, vgrad } from "./core.js";

// The desk kit: controls, cat, window, toast. Every desk is built from these.
export const PAL = {
  bg0: "#143c40",
  bg1: "#0c2529",
  l1: "#4d8f80",
  l2: "#8dbfac",
  l3: "#dedabf",
  a: "#ff4f3d",
  b: "#ffbe45",
  c: "#7be4ee",
  hi: "#f8ffee",
  ink: "#0f2428",
};
export const size = (W, H) => Math.max(0.58, Math.min(1.25, Math.sqrt(W * H) / 780));
export const tape = (g, P, s, x, y, h, o = {}) => {
  // a strip of label-maker tape, centred on x
  g.font = `700 ${h * 0.68}px "B612 Mono",monospace`;
  const w = g.measureText(s).width + h * 0.7;
  if (o.max && w > o.max) ((h *= o.max / w), (g.font = `700 ${h * 0.68}px "B612 Mono",monospace`));
  const w2 = g.measureText(s).width + h * 0.7;
  g.save();
  g.translate(x, y);
  g.rotate(o.rot || 0);
  g.fillStyle = al(P.ink, 0.25);
  g.fillRect(-w2 / 2 + 1.5, -h / 2 + 2, w2, h);
  g.fillStyle = o.c || P.a;
  g.beginPath();
  g.moveTo(-w2 / 2, -h / 2);
  g.lineTo(w2 / 2, -h / 2);
  g.lineTo(w2 / 2 - h * 0.1, -h * 0.2);
  g.lineTo(w2 / 2, h * 0.1);
  g.lineTo(w2 / 2 - h * 0.1, h / 2);
  g.lineTo(-w2 / 2, h / 2);
  g.fill();
  g.fillStyle = o.t || on(o.c || P.a, P);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, 0, h * 0.04);
  g.textBaseline = "alphabetic";
  g.restore();
};
export const cord = (g, pts, w, c) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = "round";
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const m =
      i === pts.length - 2 ? pts[i + 1] : [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
    g.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
  }
  g.stroke();
};
export const plug = (g, P, x, y, rot, u) =>
  at(g, x, y, rot, u, () => {
    box(g, 13, -7, 13, 3.4, 1, P.l3);
    box(g, 13, 4, 13, 3.4, 1, P.l3);
    box(g, -14, -11, 28, 22, [9, 4, 4, 9], P.hi);
    g.fillStyle = al(P.ink, 0.2);
    g.fillRect(4, -11, 3, 22);
  });
export const screw = (g, P, x, y, r, a = 0.6) => {
  disc(g, x, y, r, al(P.ink, 0.45));
  line(
    g,
    [
      [x - Math.cos(a) * r * 0.6, y - Math.sin(a) * r * 0.6],
      [x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6],
    ],
    r * 0.3,
    al(P.hi, 0.7),
  );
};

// A control holds a value v from 0 to 1. s is what you see: it chases v on a loose spring, so everything overshoots a little.
export const ctl = (k, label, v, o = {}) => ({
  k,
  label,
  v,
  s: v,
  w: 0,
  r: 30,
  x: 0,
  y: 0,
  ang: 0,
  press: 0,
  say: "",
  ...o,
});
// What a control says when it is used: the thing it now points at, if it points at things.
export const quip = (c) => (c.words ? c.words[Math.round(c.v * (c.n - 1))] : c.say);
export const stepCtl = (c, dt) => {
  c.w += ((c.v - c.s) * 190 - c.w * (c.k === "gauge" ? 6 : 13)) * dt;
  c.s += c.w * dt;
  c.press = Math.max(0, c.press - dt * 3.2);
};
export const drawCtl = (g, P, c, t) => {
  const { x, y, r } = c,
    s = clamp(c.s, -0.08, 1.08),
    col = c.col || P.b;
  if (c.k === "knob") {
    const n = c.n || 0,
      m = n || 11;
    for (let i = 0; i < m; i++) {
      const a = Math.PI * (0.75 + (1.5 * i) / (m - 1));
      if (n && c.icons)
        at(g, x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3, 0, r * 0.0195, () =>
          c.icons(g, P, i, Math.round(c.v * (n - 1)) === i, t),
        );
      else
        line(
          g,
          [
            [x + Math.cos(a) * r * 1.02, y + Math.sin(a) * r * 1.02],
            [x + Math.cos(a) * r * 1.17, y + Math.sin(a) * r * 1.17],
          ],
          r * 0.06,
          P.ink,
        );
    }
    const a = Math.PI * (0.75 + 1.5 * s);
    disc(g, x + r * 0.05, y + r * 0.13, r * 0.86, al(P.ink, 0.3));
    g.fillStyle = P.ink;
    g.beginPath();
    for (let i = 0; i < 40; i++) {
      const q = (i * TAU) / 40 + a,
        d = r * (i % 2 ? 0.86 : 0.8);
      g.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d);
    }
    g.fill();
    disc(g, x, y, r * 0.64, col);
    g.save();
    g.beginPath();
    g.arc(x, y, r * 0.64, 0, TAU);
    g.clip();
    disc(g, x - r * 0.12, y - r * 0.16, r * 0.6, mix(col, P.hi, 0.3));
    g.restore();
    line(
      g,
      [
        [x + Math.cos(a) * r * 0.12, y + Math.sin(a) * r * 0.12],
        [x + Math.cos(a) * r * 0.54, y + Math.sin(a) * r * 0.54],
      ],
      r * 0.15,
      P.ink,
    );
  } else if (c.k === "fader") {
    box(g, x - r * 0.08, y - r, r * 0.16, r * 2, r * 0.08, P.ink);
    for (let i = 0; i < 6; i++)
      ((g.fillStyle = al(P.ink, 0.5)), g.fillRect(x + r * 0.24, y - r + i * r * 0.4 - 1, r * 0.2, 2));
    const Y = y + r * (0.8 - 1.6 * s);
    box(g, x - r * 0.42, Y - r * 0.16, r * 0.88, r * 0.42, r * 0.09, al(P.ink, 0.35));
    box(g, x - r * 0.44, Y - r * 0.22, r * 0.88, r * 0.42, r * 0.09, col);
    g.fillStyle = P.ink;
    g.fillRect(x - r * 0.44, Y - r * 0.03, r * 0.88, r * 0.06);
  } else if (c.k === "lever") {
    box(g, x - r * 0.85, y + r * 0.42, r * 1.7, r * 0.42, r * 0.2, P.ink);
    const a = -Math.PI / 2 + (s - 0.5) * 1.7,
      X = x + Math.cos(a) * r * 1.35,
      Y = y + r * 0.6 + Math.sin(a) * r * 1.35;
    line(
      g,
      [
        [x, y + r * 0.6],
        [X, Y],
      ],
      r * 0.17,
      mix(P.hi, P.ink, 0.35),
    );
    disc(g, x, y + r * 0.62, r * 0.2, mix(P.hi, P.ink, 0.35));
    disc(g, X, Y, r * 0.33, col);
    disc(g, X - r * 0.1, Y - r * 0.11, r * 0.1, al(P.hi, 0.75));
  } else if (c.k === "flip") {
    const up = c.v > 0.5;
    box(g, x - r * 0.3, y - r * 0.5, r * 0.6, r * 1.25, r * 0.3, P.ink);
    const Y = y + r * (0.5 - 0.75 * s);
    line(
      g,
      [
        [x, y + r * 0.12],
        [x, Y],
      ],
      r * 0.24,
      mix(P.hi, P.ink, 0.3),
    );
    disc(g, x, Y, r * 0.27, P.hi);
    disc(g, x, y - r * 0.82, r * 0.17, up ? col : al(P.ink, 0.4));
    if (up) disc(g, x, y - r * 0.82, r * 0.32, al(col, 0.3));
  } else if (c.k === "button") {
    const d = c.press * r * 0.22;
    box(g, x - r * 1.05, y + r * 0.2, r * 2.1, r * 0.55, r * 0.14, P.ink);
    g.fillStyle = mix(col, P.ink, 0.3);
    g.beginPath();
    g.ellipse(x, y + r * 0.25, r * 0.86, r * 0.34, 0, 0, TAU);
    g.fill();
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x - r * 0.86, y + r * 0.2);
    g.bezierCurveTo(
      x - r * 0.84,
      y - r * 0.8 + d * 2,
      x + r * 0.84,
      y - r * 0.8 + d * 2,
      x + r * 0.86,
      y + r * 0.2,
    );
    g.quadraticCurveTo(x, y + r * 0.62, x - r * 0.86, y + r * 0.2);
    g.fill();
    oval(g, x - r * 0.3, y - r * 0.26 + d, r * 0.24, r * 0.1, al(P.hi, 0.7), -0.3);
  } else if (c.k === "gauge") {
    disc(g, x, y, r * 1.06, P.ink);
    disc(g, x, y, r * 0.94, P.hi);
    g.lineWidth = r * 0.15;
    g.lineCap = "butt";
    g.strokeStyle = P.c;
    g.beginPath();
    g.arc(x, y, r * 0.72, Math.PI * 0.8, Math.PI * 1.75);
    g.stroke();
    g.strokeStyle = P.a;
    g.beginPath();
    g.arc(x, y, r * 0.72, Math.PI * 1.82, Math.PI * 2.2);
    g.stroke();
    const a = Math.PI * (0.8 + 1.4 * s);
    line(
      g,
      [
        [x - Math.cos(a) * r * 0.16, y - Math.sin(a) * r * 0.16],
        [x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72],
      ],
      r * 0.08,
      P.ink,
    );
    disc(g, x, y, r * 0.13, P.ink);
  } else if (c.k === "crank") {
    disc(g, x, y, r, P.ink);
    disc(g, x, y, r * 0.8, col);
    for (let i = 0; i < 5; i++) {
      const a = c.ang + (i * TAU) / 5;
      disc(g, x + Math.cos(a) * r * 0.48, y + Math.sin(a) * r * 0.48, r * 0.17, P.ink);
    }
    disc(g, x, y, r * 0.17, P.hi);
    const X = x + Math.cos(c.ang) * r * 1.25,
      Y = y + Math.sin(c.ang) * r * 1.25;
    line(
      g,
      [
        [x, y],
        [X, Y],
      ],
      r * 0.2,
      P.hi,
    );
    disc(g, X, Y + 2, r * 0.34, al(P.ink, 0.3));
    disc(g, X, Y, r * 0.32, P.a);
    disc(g, X - r * 0.09, Y - r * 0.1, r * 0.1, al(P.hi, 0.7));
  }
};
// Lay controls out on screwed-down plates, no two quite straight.
export const plates = (cs, x0, y0, x1, y1, cols) => {
  const rows = Math.ceil(cs.length / cols),
    cw = (x1 - x0) / cols,
    ch = (y1 - y0) / rows;
  cs.forEach((c, i) => {
    c.pw = cw * 0.92;
    c.ph = ch * 0.9;
    c.px = x0 + ((i % cols) + 0.5) * cw;
    c.py = y0 + (((i / cols) | 0) + 0.5) * ch;
    c.tilt = Math.sin(i * 5.3 + 1) * 0.022;
    c.x = c.px;
    c.r = Math.min(c.pw * 0.36, (c.ph - 20) * (c.k === "fader" ? 0.42 : 0.38));
    if (c.icons) c.r *= 0.8;
    c.y = c.py - c.ph * 0.075;
    c.lh = clamp(Math.min(c.pw * 0.19, c.ph * 0.17), 17, 22);
  });
};
export const drawPlates = (g, P, cs, t) =>
  cs.forEach((c, i) => {
    const f = [P.l3, mix(P.l2, P.l3, 0.5), P.c, mix(P.b, P.l3, 0.45)][(i * 3 + (cs.shift0 || 0)) % 4];
    g.save();
    g.translate(c.px, c.py);
    g.rotate(c.tilt);
    box(g, -c.pw / 2 + 2, -c.ph / 2 + 4, c.pw, c.ph, 8, al(P.ink, 0.25));
    box(g, -c.pw / 2, -c.ph / 2, c.pw, c.ph, 8, f);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        if (!(i % 4 === 2 && a === 1 && b === -1))
          screw(g, P, a * (c.pw / 2 - 7), b * (c.ph / 2 - 7), 3, i + a + b);
    g.restore();
    drawCtl(g, P, c, t);
    tape(g, P, c.label, c.px, c.py + c.ph / 2 - c.lh * 0.78, c.lh, {
      rot: c.tilt * 1.6,
      max: c.pw * 0.93,
      c: [P.a, P.ink, P.hi][i % 3],
    });
  });
export const desk = (g, P, W, H, y, U, top = P.l2) => {
  g.fillStyle = vgrad(g, y, H, top, mix(top, P.ink, 0.16));
  g.fillRect(0, y, W, H - y);
  g.fillStyle = P.l3;
  g.fillRect(0, y, W, 13 * U);
  g.fillStyle = al(P.ink, 0.22);
  g.fillRect(0, y + 13 * U, W, 5 * U);
};
export const wall = (g, P, W, y, U) => {
  g.fillStyle = vgrad(g, 0, y, P.bg0, P.bg1);
  g.fillRect(0, 0, W, y + 2);
  g.fillStyle = al(P.l1, 0.15);
  for (let i = 1; i < W / (150 * U); i++) g.fillRect(i * 150 * U, 0, 3, y);
};
export const pane = (g, P, w, U, inside, o = {}) => {
  // window with something going on outside
  const f = 13 * U;
  box(g, w.x - f, w.y - f + 5 * U, w.w + f * 2, w.h + f * 2, 9 * U, al(P.ink, 0.4));
  box(g, w.x - f, w.y - f, w.w + f * 2, w.h + f * 2, 9 * U, P.l3);
  g.save();
  g.beginPath();
  round(g, w.x, w.y, w.w, w.h, 4 * U);
  g.clip();
  inside();
  g.fillStyle = al(P.hi, 0.1);
  g.beginPath();
  g.moveTo(w.x + w.w * 0.1, w.y);
  g.lineTo(w.x + w.w * 0.26, w.y);
  g.lineTo(w.x + w.w * 0.06, w.y + w.h);
  g.lineTo(w.x - w.w * 0.1, w.y + w.h);
  g.fill();
  g.restore();
  if (!o.open) {
    g.fillStyle = P.l3;
    g.fillRect(w.x + w.w * (o.split || 0.5) - 4 * U, w.y, 8 * U, w.h);
    if (!o.one) g.fillRect(w.x, w.y + w.h * 0.36, w.w, 7 * U);
  }
  box(g, w.x - f * 1.9, w.y + w.h + f * 0.6, w.w + f * 3.8, f * 0.95, 3, mix(P.l3, P.hi, 0.5));
};

// ---------- the cat ----------
export const HEAD = (g, P, r, t, o = {}) => {
  // origin: middle of the face
  const c = P.b,
    s = mix(P.b, P.a, 0.55),
    up = o.up,
    [lx, ly] = o.look || [0, 0];
  g.fillStyle = c;
  for (const k of [-1, 1]) {
    g.beginPath();
    g.moveTo(k * r * 0.5, -r * 0.12);
    g.lineTo(k * r * (0.46 + (o.ears || 0) * 0.2), -r * (0.72 - (o.ears || 0) * 0.3));
    g.lineTo(k * r * 0.08, -r * 0.4);
    g.fill();
  }
  g.fillStyle = P.a;
  for (const k of [-1, 1]) {
    g.beginPath();
    g.moveTo(k * r * 0.4, -r * 0.3);
    g.lineTo(k * r * 0.4, -r * 0.56);
    g.lineTo(k * r * 0.2, -r * 0.4);
    g.fill();
  }
  if (o.puff) {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < 30; i++) {
      const a = (i * TAU) / 30,
        d = r * (0.52 + (i % 2 ? 0.24 * o.puff : 0));
      g.lineTo(Math.cos(a) * d * 1.08, Math.sin(a) * d);
    }
    g.fill();
  }
  oval(g, 0, 0, r * 0.55, r * 0.46, c);
  oval(g, 0, r * 0.17, r * 0.27, r * 0.19, P.hi);
  g.strokeStyle = s;
  g.lineCap = "round";
  g.lineWidth = r * 0.07;
  for (const x of [-0.13, 0, 0.13]) {
    g.beginPath();
    g.moveTo(x * r, -r * 0.44);
    g.lineTo(x * r, -r * 0.29);
    g.stroke();
  }
  g.strokeStyle = P.ink;
  g.lineWidth = r * 0.05;
  const blink = Math.sin(t * 0.8) > 0.985;
  for (const k of [-1, 1]) {
    const X = k * r * 0.23,
      Y = -r * 0.05;
    if (up && !blink) {
      oval(g, X, Y, r * 0.12, r * 0.14, P.hi);
      oval(
        g,
        X + clamp(lx, -1, 1) * r * 0.05,
        Y + clamp(ly, -1, 1) * r * 0.05,
        r * (o.wide ? 0.035 : 0.055),
        r * (o.wide ? 0.05 : 0.1),
        P.ink,
      );
    } else {
      g.beginPath();
      g.arc(
        k * r * 0.24,
        -r * 0.08,
        r * 0.1,
        o.glad ? Math.PI + 0.15 : 0.15,
        o.glad ? TAU - 0.15 : Math.PI - 0.15,
      );
      g.stroke();
    }
  }
  g.fillStyle = P.a;
  g.beginPath();
  g.moveTo(-r * 0.06, r * 0.07);
  g.lineTo(r * 0.06, r * 0.07);
  g.lineTo(0, r * 0.14);
  g.fill();
  g.lineWidth = r * 0.035;
  for (const k of [-1, 1]) {
    g.beginPath();
    g.arc(k * r * 0.07, r * 0.15, r * 0.07, 0, Math.PI);
    g.stroke();
    for (const d of [-0.04, 0.05]) {
      g.beginPath();
      g.moveTo(k * r * 0.3, r * (0.14 + d));
      g.lineTo(k * r * 0.68, r * (0.1 + d * 2.4));
      g.stroke();
    }
  }
  if (o.hat) {
    box(g, -r * 0.42, -r * 0.66, r * 0.84, r * 0.3, [r * 0.24, r * 0.24, 0, 0], P.ink);
    box(g, -r * 0.5, -r * 0.42, r * 1, r * 0.11, r * 0.05, P.a);
    disc(g, 0, -r * 0.53, r * 0.075, P.hi);
  }
};
export const LOAF = (g, P, b, t, o = {}) => {
  // lying down. b: {x, y, r}
  const r = b.r,
    c = P.b,
    s = mix(P.b, P.a, 0.55),
    up = o.up;
  g.save();
  g.translate(b.x, b.y);
  if (o.shake) g.translate(Math.sin(t * 60) * o.shake, 0);
  const q = Math.sin(t * 0.9) * r * 0.22 * (up ? 1.6 : 1);
  g.strokeStyle = c;
  g.lineCap = "round";
  g.lineWidth = r * 0.24;
  g.beginPath();
  g.moveTo(r * 0.85, -r * 0.25);
  if (o.tailUp) g.bezierCurveTo(r * 1.5, -r * 0.1, r * 1.5, -r * 0.7, r * 1.25 + q, -r * 1.2);
  else g.bezierCurveTo(r * 1.5, -r * 0.1, r * 1.12, r * 0.6, r * 1.3 + q, r * 1.02);
  g.stroke();
  g.save();
  g.scale(1, 1 + Math.sin(t * 1.5) * 0.022);
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(-r * 1.02, 0);
  g.bezierCurveTo(-r * 1.2, -r * 0.95, -r * 0.3, -r * 1.02, r * 0.2, -r * 1.02);
  g.bezierCurveTo(r * 1.1, -r, r * 1.25, -r * 0.35, r * 1.05, 0);
  g.closePath();
  g.fill();
  if (o.puff) {
    g.beginPath();
    for (let i = 0; i <= 26; i++) {
      const a = Math.PI + (i / 26) * Math.PI,
        d = 1 + (i % 2 ? 0.2 * o.puff : -0.04);
      g.lineTo(Math.cos(a) * r * 1.08 * d, Math.sin(a) * r * 1.02 * d);
    }
    g.fill();
  }
  g.strokeStyle = s;
  g.lineWidth = r * 0.12;
  for (const [x, k] of [
    [0.1, 0],
    [0.42, 0.03],
    [0.74, 0.14],
  ]) {
    g.beginPath();
    g.moveTo(x * r, (-1 + k) * r);
    g.quadraticCurveTo((x + 0.13) * r, -r * 0.72, (x + 0.06) * r, -r * 0.5);
    g.stroke();
  }
  g.restore();
  box(
    g,
    -r * 0.82 - (o.paw || 0) * r * 0.62,
    -r * 0.17 - Math.sin((o.paw || 0) * Math.PI) * r * 0.5,
    r * (0.5 + (o.paw || 0) * 0.3),
    r * 0.2,
    r * 0.1,
    P.hi,
  );
  box(g, -r * 0.24, -r * 0.17, r * 0.46, r * 0.2, r * 0.1, P.hi);
  g.translate(-r * 0.56, -r * 0.72 - (up ? r * 0.12 : 0) + (o.nod || 0) * r + Math.sin(t * 1.5) * r * 0.015);
  g.rotate((o.lean || 0) + (up ? 0 : -0.08));
  HEAD(g, P, r, t, o);
  g.restore();
};
export const SIT = (g, P, b, t, o = {}) => {
  // sitting up. long stretches the body, which cats can do
  const r = b.r,
    c = P.b,
    s = mix(P.b, P.a, 0.55),
    L = r * (0.95 + (o.long || 0)),
    q = Math.sin(t * 0.9) * r * 0.15;
  g.save();
  g.translate(b.x, b.y);
  g.strokeStyle = c;
  g.lineCap = "round";
  g.lineWidth = r * 0.22;
  g.beginPath();
  g.moveTo(r * 0.4, -r * 0.14);
  g.quadraticCurveTo(r * 1.2, -r * 0.05, r * 1.06 + q, -r * 0.62);
  g.stroke();
  const sway = (y) => Math.sin(t * 1.3 + y * 2.2) * (o.long || 0) * r * 0.05,
    k = (y) => 0.66 - 0.28 * clamp(y / 0.9, 0, 1);
  g.fillStyle = c;
  g.beginPath();
  const N = 14;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    g.lineTo(-r * k(u) + sway(u), -L * u);
  }
  for (let i = N; i >= 0; i--) {
    const u = i / N;
    g.lineTo(r * k(u) + sway(u), -L * u);
  }
  g.fill();
  oval(g, 0, -r * 0.08, r * 0.7, r * 0.2, c);
  g.strokeStyle = s;
  g.lineWidth = r * 0.1;
  for (let y = r * 0.42; y < L - r * 0.1; y += r * 0.27)
    for (const e of [-1, 1]) {
      const u = y / L,
        w = r * k(u);
      g.beginPath();
      g.moveTo(e * w + sway(u), -y);
      g.lineTo(e * w * 0.5 + sway(u), -y + r * 0.05);
      g.stroke();
    }
  if (!o.noPaws)
    for (const e of [-1, 1]) {
      oval(g, e * r * 0.24, -r * 0.05, r * 0.2, r * 0.12, P.hi);
    }
  g.translate(sway(1), -L - r * 0.18);
  g.rotate((o.lean || 0) + Math.sin(t * 0.7) * 0.03);
  HEAD(g, P, r, t, o);
  g.restore();
};
export const DUCK = (g, P, r, o = {}) => {
  const d = mix(P.b, P.a, 0.35);
  g.fillStyle = P.b;
  g.beginPath();
  g.moveTo(-r * 0.98, -r * 0.42);
  g.quadraticCurveTo(-r * 0.9, r * 0.45, 0, r * 0.45);
  g.quadraticCurveTo(r * 0.85, r * 0.45, r * 0.8, -r * 0.1);
  g.quadraticCurveTo(r * 0.3, -r * 0.35, 0, -r * 0.2);
  g.quadraticCurveTo(-r * 0.6, -r * 0.05, -r * 0.98, -r * 0.42);
  g.fill();
  disc(g, r * 0.4, -r * 0.55, r * 0.46, P.b);
  oval(g, -r * 0.18, r * 0.05, r * 0.36, r * 0.2, d, -0.2);
  oval(g, -r * 0.2, 0, r * 0.34, r * 0.17, P.b, -0.2);
  g.fillStyle = P.a;
  if (o.open) {
    g.beginPath();
    g.moveTo(r * 0.78, -r * 0.62);
    g.lineTo(r * 1.2, -r * 0.8);
    g.lineTo(r * 0.84, -r * 0.5);
    g.lineTo(r * 1.14, -r * 0.24);
    g.lineTo(r * 0.74, -r * 0.36);
    g.fill();
  } else {
    g.beginPath();
    g.moveTo(r * 0.78, -r * 0.62);
    g.quadraticCurveTo(r * 1.2, -r * 0.6, r * 1.16, -r * 0.44);
    g.quadraticCurveTo(r * 0.98, -r * 0.3, r * 0.76, -r * 0.4);
    g.fill();
  }
  disc(g, r * 0.54, -r * 0.65, r * 0.09, P.ink);
  disc(g, r * 0.57, -r * 0.68, r * 0.03, P.hi);
  if (o.brolly) {
    line(
      g,
      [
        [-r * 0.1, -r * 0.1],
        [-r * 0.1, -r * 1.7],
      ],
      r * 0.08,
      P.ink,
    );
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i % 2 ? P.hi : P.a;
      g.beginPath();
      g.moveTo(-r * 0.1, -r * 1.7);
      g.arc(-r * 0.1, -r * 1.05, r * 0.95, Math.PI + (i * Math.PI) / 4, Math.PI + ((i + 1) * Math.PI) / 4);
      g.fill();
    }
  }
};
export const TOAST = (g, P, r, dark, o = {}) => {
  // origin: middle
  const c = mix(
      mix("#f3cf8d", "#a4602c", clamp(dark * 1.6, 0, 1)),
      "#2a1c16",
      clamp(dark * 1.9 - 0.95, 0, 1),
    ),
    e = mix(c, "#3a2010", 0.45),
    sh = (k) => {
      g.beginPath();
      g.moveTo(-r * 0.68 * k, r * 0.8 * k);
      g.lineTo(-r * 0.68 * k, -r * 0.1 * k);
      g.bezierCurveTo(-r * 1.15 * k, -r * 0.35 * k, -r * 0.85 * k, -r * 0.95 * k, 0, -r * 0.9 * k);
      g.bezierCurveTo(r * 0.85 * k, -r * 0.95 * k, r * 1.15 * k, -r * 0.35 * k, r * 0.68 * k, -r * 0.1 * k);
      g.lineTo(r * 0.68 * k, r * 0.8 * k);
      g.quadraticCurveTo(0, r * 0.9 * k, -r * 0.68 * k, r * 0.8 * k);
      g.fill();
    };
  g.fillStyle = e;
  sh(1);
  g.fillStyle = c;
  sh(0.84);
  if (o.butter) {
    g.save();
    g.rotate(0.3);
    box(g, -r * 0.05, -r * 0.72, r * 0.42, r * 0.36, r * 0.06, "#ffe37a");
    g.restore();
  }
  if (o.plain) return;
  const k = on(c, P);
  for (const x of [-0.24, 0.24]) disc(g, x * r, 0, r * 0.09, k);
  g.strokeStyle = k;
  g.lineWidth = r * 0.08;
  g.lineCap = "round";
  g.beginPath();
  if (o.scared) g.arc(0, r * 0.34, r * 0.1, 0, TAU);
  else g.arc(0, r * 0.14, r * 0.17, 0.3, Math.PI - 0.3);
  g.stroke();
};
export const mug = (g, P, t) => {
  g.strokeStyle = P.hi;
  g.lineWidth = 6;
  g.beginPath();
  g.arc(19, -19, 10, -1.4, 1.4);
  g.stroke();
  box(g, -18, -38, 36, 38, [3, 3, 9, 9], P.hi);
  g.fillStyle = P.a;
  g.fillRect(-18, -24, 36, 8);
  for (let i = 0; i < 3; i++) {
    const p = [];
    for (let k = 0; k < 8; k++) p.push([-9 + i * 9 + Math.sin(t * 1.2 + k * 0.8 + i) * 3.4, -44 - k * 5]);
    line(g, p, 3, al(P.hi, 0.35));
  }
};
export const night = (g, P, w, U, t, o = {}) => {
  g.fillStyle = vgrad(g, w.y, w.y + w.h, "#16264f", "#3c5a94");
  g.fillRect(w.x, w.y, w.w, w.h);
  for (let i = 0; i < 34; i++)
    disc(
      g,
      w.x + (((i * 73.7) % 97) / 97) * w.w,
      w.y + (((i * 41.3) % 71) / 71) * w.h * 0.75,
      (0.7 + (i % 3) * 0.5) * U,
      al(P.hi, 0.4 + 0.5 * Math.max(0, Math.sin(t + i * 2))),
    );
  const h = w.y + w.h;
  g.fillStyle = "#1d3c56";
  g.beginPath();
  g.moveTo(w.x, h);
  for (let x = 0; x <= w.w; x += 8)
    g.lineTo(w.x + x, h - w.h * (0.17 + 0.07 * Math.sin((x * 0.016) / U + 1)));
  g.lineTo(w.x + w.w, h);
  g.fill();
};

// Where the name tape goes. On a phone it sits under the row of icons; on a wide screen, to the left of them.
export const TOP = 98; // on a phone, desks start below the icons and the tape
// `end` is where the pause button goes.
export const nameSpot = (W, H) => {
  const wide = W > H * 1.15,
    x = wide ? W * 0.05 : 14,
    w = wide ? clamp(W - x - 440, 96, 260) : Math.min(W * 0.6, 214);
  return { x, y: wide ? 30 : 68, h: wide ? 30 : 26, w, end: x + w };
};
export const nameTape = (g, P, spot) => {
  let h = spot.h;
  g.font = `700 ${h * 0.68}px "B612 Mono",monospace`;
  h *= Math.min(1.1, spot.w / (g.measureText("CASUAL SYSTEMS").width + h * 0.7));
  tape(g, P, "CASUAL SYSTEMS", spot.x + spot.w / 2, spot.y, h, { rot: -0.015 });
};
