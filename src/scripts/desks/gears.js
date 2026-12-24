// The cat-scratching engine.
import { al, at, box, clamp, disc, hyp, lerp, line, oval, TAU } from "../core.js";
import {
  ctl,
  desk,
  drawCtl,
  drawPlates,
  LOAF,
  night,
  PAL,
  pane,
  plates,
  size,
  tape,
  TOP,
  wall,
} from "../kit.js";

export const gears = (W, H) => {
  const P = PAL,
    wide = W > H * 1.15,
    U = size(W, H),
    T = { t: 0, a: 0, purr: 0.4, v: 0 },
    ledge = H * (wide ? 0.68 : H > 600 ? 0.69 : 0.63),
    G = "#d99a3a";
  // each gear meshes with the one before it: [direction to the next, teeth]
  const seq = wide
      ? [
          [0, 14],
          [-1.15, 22],
          [0.95, 12],
          [-0.95, 24],
          [0.95, 13],
          [0.35, 17],
        ]
      : [
          [0, 11],
          [-1.1, 18],
          [-0.25, 10],
          [-0.95, 19],
          [1.12, 12],
        ],
    gears = [];
  // work out the train at tooth size 1, then scale it to the space
  let X = 0,
    Y = 0,
    r0 = 0,
    ex = [1e9, -1e9, 1e9, -1e9];
  for (const [d, n] of seq) {
    if (r0) {
      X += Math.cos(d) * (r0 + n);
      Y += Math.sin(d) * (r0 + n);
    }
    r0 = n;
    ex = [
      Math.min(ex[0], X - n - 2),
      Math.max(ex[1], X + n + 2),
      Math.min(ex[2], Y - n - 2),
      Math.max(ex[3], Y + n + 2),
    ];
  }
  const x0 = W * 0.03,
    x1 = W * (wide ? 0.68 : 0.97),
    y0 = wide ? 66 : TOP - 4,
    y1 = ledge - 12 * U,
    tooth = Math.min((x1 - x0) / (ex[1] - ex[0]), (y1 - y0) / (ex[3] - ex[2])),
    ox = x0 - ex[0] * tooth,
    oy = y1 - ex[3] * tooth;
  seq.forEach(([d, n], i) => {
    const r = n * tooth,
      p = gears[i - 1];
    gears.push(
      p
        ? { n, r, d, x: p.x + Math.cos(d) * (p.r + r), y: p.y + Math.sin(d) * (p.r + r) }
        : { n, r, d, x: ox, y: oy },
    );
  });
  const cols = [P.a, G, P.c, P.l3, P.b, P.l2],
    last = gears[gears.length - 1],
    cat = { x: W * (wide ? 0.84 : 0.66), y: ledge + 3, r: (wide ? 86 : 66) * U };
  const w = wide
      ? { x: W * 0.69, y: Math.max(80 * U, 54 + 13 * U), w: W * 0.24, h: H * 0.22 }
      : { x: W * 0.07, y: TOP, w: W * 0.36, h: Math.max(64, H * 0.13) },
    big = gears[wide ? 3 : 3];
  const ic = (g, P, i, sel) => {
    g.globalAlpha = sel ? 1 : 0.62;
    const k = P.ink;
    if (i === 0) {
      box(g, -7, -4, 14, 12, 4, k);
      for (const x of [-5, 0, 5])
        line(
          g,
          [
            [x, 0],
            [x, -9],
          ],
          4,
          k,
        );
    }
    if (i === 1)
      line(
        g,
        [
          [-7, 8],
          [7, -9],
        ],
        6,
        k,
      );
    if (i === 2) {
      box(g, -9, -6, 18, 7, 2, k);
      for (const x of [-6, 0, 6])
        line(
          g,
          [
            [x, 2],
            [x, 8],
          ],
          2.5,
          k,
        );
    }
    if (i === 3) {
      oval(g, -1, 0, 8, 5, k);
      line(
        g,
        [
          [7, 0],
          [11, -5],
          [11, 5],
          [7, 0],
        ],
        3,
        k,
      );
    }
    g.globalAlpha = 1;
  };
  const crank = ctl("crank", "CRANK", 0, {
    name: "Turn the crank",
    col: P.b,
    free: true,
    x: gears[0].x,
    y: gears[0].y,
    r: gears[0].r * 0.62,
    say: "it only goes round",
  });
  const cs = [
    ctl("lever", "HOW FAST", 0.68, { name: "How fast", col: P.a, say: "that's quite fast" }),
    ctl("knob", "WITH A", 0, {
      name: "Scratch with a",
      words: ["hand", "feather", "comb", "fish"],
      n: 4,
      icons: ic,
      col: P.c,
      say: "the good one",
    }),
    ctl("flip", "BACKWARDS", 0, { name: "Backwards", col: P.b, say: "same, but the other way" }),
    ctl("gauge", "PURR", 0.4, { say: "measured in rumbles" }),
  ];
  plates(cs, W * (wide ? 0.14 : 0.02), ledge + 24 * U, W * (wide ? 0.86 : 0.98), H - 8, wide ? 4 : 2);
  const S = {
    extras: [
      { name: "Boop the cat", tap: () => [cat.x, cat.y - cat.r * 0.5] },
      { name: "Look at the big gear", tap: () => [big.x, big.y] },
    ],
    hint: [cat.x, cat.y - cat.r * 1.5],
    cs: [...cs, crank],
    cat,
    wide,
    U,
    step(dt) {
      T.t += dt;
      const want = Math.pow(cs[0].s, 1.7) * 5.2 * (cs[2].v > 0.5 ? -1 : 1);
      if (!crank.drag) crank.w2 = lerp(crank.w2 || 0, want, 1 - Math.exp(-2 * dt));
      if (!crank.drag) crank.ang += (crank.w2 || 0) * dt;
      T.v = lerp(T.v, Math.abs((crank.ang - T.a) / Math.max(dt, 0.001)), 1 - Math.exp(-3.7 * dt));
      T.a = crank.ang;
      const good = Math.exp(-(((T.v - 1.9) / 1.5) ** 2));
      T.purr = lerp(T.purr, good, 1 - Math.exp(-1.2 * dt));
      cs[3].v = clamp(T.purr + Math.sin(T.t * 30) * 0.03 * T.purr, 0, 1);
    },
    tap(x, y) {
      if (hyp(x - cat.x, y - cat.y + cat.r * 0.5) < cat.r)
        return [
          cat.x,
          cat.y - cat.r * 1.5,
          T.v > 4 ? "too much" : T.purr > 0.5 ? "bit to the left" : "you may begin",
        ];
      const q = gears.find((q) => hyp(q.x - x, q.y - y) < q.r);
      if (q)
        return [q.x, q.y - q.r * 0.6, q === big ? "found it in a drawer" : "two of these are decorative"];
    },
    draw(g, t, name) {
      wall(g, P, W, ledge, U);
      name();
      const rot = [crank.ang];
      for (let i = 1; i < gears.length; i++) {
        const p = gears[i - 1],
          q = gears[i];
        rot.push(q.d + Math.PI + ((q.d - rot[i - 1]) * p.n - Math.PI) / q.n);
      }
      // the window, with a pinwheel outside on a belt
      const bx = w.x + w.w * 0.3,
        by = w.y + w.h * 0.5,
        pr = w.h * 0.3;
      pane(
        g,
        P,
        w,
        U,
        () => {
          night(g, P, w, U, t);
          disc(g, w.x + w.w * 0.76, w.y + w.h * 0.34, w.h * 0.15, "#f1efd9");
          line(
            g,
            [
              [bx, by],
              [bx, w.y + w.h],
            ],
            6 * U,
            P.l3,
          );
          for (let i = 0; i < 6; i++) {
            g.save();
            g.translate(bx, by);
            g.rotate(rot[2] * 1.4 + (i * TAU) / 6);
            g.fillStyle = [P.a, P.hi, P.b][i % 3];
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(pr, -pr * 0.1);
            g.lineTo(pr * 0.55, pr * 0.42);
            g.fill();
            g.restore();
          }
          disc(g, bx, by, pr * 0.16, P.ink);
        },
        { open: true },
      );
      const bt = (a, b, ra, rb) => {
        const d = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2;
        for (const s of [-1, 1]) {
          const A = [a[0] + Math.cos(d) * ra * s, a[1] + Math.sin(d) * ra * s],
            B = [b[0] + Math.cos(d) * rb * s, b[1] + Math.sin(d) * rb * s];
          line(g, [A, B], 4 * U, P.ink);
          g.save();
          g.setLineDash([6 * U, 10 * U]);
          g.lineDashOffset = -crank.ang * 24 * s;
          line(g, [A, B], 2.4 * U, P.a);
          g.restore();
        }
      };
      bt([big.x, big.y], [bx, by], big.r * 0.3, pr * 0.2);
      gears.forEach((q, i) => GEAR(g, P, q, rot[i], cols[i], tooth, i));
      disc(g, big.x, big.y, big.r * 0.32, P.ink);
      disc(g, big.x, big.y, big.r * 0.24, P.a);
      drawCtl(g, P, crank, t);
      tape(g, P, "CRANK", crank.x, crank.y + crank.r * 1.02, clamp(crank.r * 0.42, 14, 22), {
        c: P.hi,
        rot: 0.05,
      });
      desk(g, P, W, H, ledge, U);
      drawPlates(g, P, cs, t);
      // arm: a pin on the last gear pushes a rod, the rod swings the hand
      const pin = [
          last.x + Math.cos(rot[gears.length - 1]) * last.r * 0.55,
          last.y + Math.sin(rot[gears.length - 1]) * last.r * 0.55,
        ],
        sw = Math.cos(rot[gears.length - 1]),
        piv = [cat.x + cat.r * 0.62, ledge - cat.r * 2.2],
        el = [piv[0] - cat.r * (0.55 + sw * 0.1), piv[1] + cat.r * 0.42 + sw * cat.r * 0.08],
        hd = [cat.x - cat.r * (0.32 - sw * 0.3), cat.y - cat.r * (1.32 - Math.abs(sw) * 0.05)];
      const fast = clamp((T.v - 3.6) / 1.8, 0, 1),
        glad = T.purr > 0.45 && fast < 0.3;
      LOAF(g, P, cat, t, {
        glad,
        up: !glad,
        wide: fast > 0.3,
        puff: fast,
        shake: glad ? T.purr * 1.1 * U : 0,
        lean: sw * 0.13,
        look: [sw, -1],
        ears: fast,
      });
      box(g, piv[0] - 6 * U, piv[1] - 8 * U, W - piv[0] + 20, 16 * U, 3, P.l1);
      box(g, W - 12 * U, piv[1] - 30 * U, 20 * U, 60 * U, 3, P.l1);
      line(g, [pin, el], 7 * U, P.l3);
      line(g, [piv, el, hd], 11 * U, P.ink);
      line(g, [piv, el, hd], 6 * U, P.l3);
      for (const p of [pin, el, piv]) (disc(g, p[0], p[1], 8 * U, P.a), disc(g, p[0], p[1], 3 * U, P.ink));
      const k = Math.round(cs[1].v * 3);
      at(g, hd[0], hd[1], sw * 0.35, U * (wide ? 1.15 : 0.95), () => {
        if (k === 0) {
          box(g, -17, -14, 34, 27, 9, P.hi);
          box(g, -13, -24, 26, 12, 3, P.a);
          for (let i = 0; i < 4; i++)
            line(
              g,
              [
                [-12 + i * 8, 8],
                [-12 + i * 8 + Math.sin(t * 9 + i) * 2, 24],
              ],
              8,
              P.hi,
            );
        }
        if (k === 1) {
          g.fillStyle = P.c;
          g.beginPath();
          g.moveTo(0, -20);
          g.quadraticCurveTo(-26, 6, -8 + Math.sin(t * 5) * 5, 34);
          g.quadraticCurveTo(22, 10, 0, -20);
          g.fill();
          line(
            g,
            [
              [0, -20],
              [-4, 26],
            ],
            2,
            P.hi,
          );
        }
        if (k === 2) {
          box(g, -26, -12, 52, 16, 6, P.b);
          for (let i = 0; i < 9; i++)
            line(
              g,
              [
                [-22 + i * 5.5, 5],
                [-22 + i * 5.5 + sw * 4, 21],
              ],
              3,
              P.ink,
            );
        }
        if (k === 3) {
          oval(g, 0, 8, 26, 14, P.c);
          g.fillStyle = P.c;
          g.beginPath();
          g.moveTo(20, 8);
          g.lineTo(40, -6);
          g.lineTo(40, 22);
          g.fill();
          disc(g, -13, 5, 3.4, P.ink);
          for (const x of [-2, 6]) {
            g.strokeStyle = al(P.ink, 0.3);
            g.lineWidth = 2;
            g.beginPath();
            g.arc(x, 8, 7, -1, 1);
            g.stroke();
          }
        }
      });
      if (glad)
        for (let i = 0; i < 3; i++) {
          const q = (t * 0.6 + i / 3) % 1,
            x = cat.x + cat.r * (0.5 + i * 0.25) + Math.sin(q * 5 + i) * 8,
            y = cat.y - cat.r * 1.05 - q * 60 * U;
          g.fillStyle = al(P.a, Math.sin(q * Math.PI));
          const r = 7 * U;
          g.beginPath();
          g.moveTo(x, y + r);
          g.bezierCurveTo(x - r * 2, y - r * 0.4, x - r * 0.8, y - r * 1.6, x, y - r * 0.4);
          g.bezierCurveTo(x + r * 0.8, y - r * 1.6, x + r * 2, y - r * 0.4, x, y + r);
          g.fill();
        }
    },
  };
  return S;
};
const GEAR = (g, P, q, rot, c, m, k) => {
  g.save();
  g.translate(q.x, q.y);
  g.save();
  g.translate(3, 6);
  g.rotate(rot);
  const path = () => {
    g.beginPath();
    for (let i = 0; i < q.n; i++) {
      const a = (i * TAU) / q.n,
        s = TAU / q.n;
      for (const [d, r] of [
        [-0.3, -1.5],
        [-0.17, 1.6],
        [0.17, 1.6],
        [0.3, -1.5],
      ])
        g.lineTo(Math.cos(a + d * s) * (q.r + r * m * 0.95), Math.sin(a + d * s) * (q.r + r * m * 0.95));
    }
    g.closePath();
  };
  g.fillStyle = al(P.ink, 0.35);
  path();
  g.fill();
  g.restore();
  g.rotate(rot);
  g.fillStyle = c;
  path();
  g.fill();
  g.strokeStyle = al(P.ink, 0.16);
  g.lineWidth = q.r * 0.05;
  g.beginPath();
  g.arc(0, 0, q.r * 0.82, 0, TAU);
  g.stroke();
  if (k !== 0)
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5 + 0.3;
      disc(g, Math.cos(a) * q.r * 0.55, Math.sin(a) * q.r * 0.55, q.r * 0.17, al(P.ink, 0.75));
    }
  disc(g, 0, 0, q.r * 0.13, P.ink);
  g.restore();
};
