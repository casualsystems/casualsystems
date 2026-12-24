// The window is a paper scroll, and the cat is driving.
import { al, at, box, disc, hyp, lerp, line, mix, oval, TAU, vgrad } from "../core.js";
import { ctl, desk, drawPlates, DUCK, PAL, plates, SIT, size, TOP, wall } from "../kit.js";

export const scenery = (W, H) => {
  const P = PAL,
    wide = W > H * 1.15,
    U = size(W, H),
    T = { t: 0, far: 0, x: 0, v: 0, fade: 1, was: 0, now: 0, steer: 0 },
    ledge = H * (wide ? 0.64 : 0.57),
    card = "#c69a62";
  const w = wide
    ? { x: W * 0.13, y: Math.max(96 * U, 66 + 32 * U), w: W * 0.74 }
    : { x: W * 0.13, y: TOP + 14, w: W * 0.74 };
  w.h = ledge - w.y - 30 * U;
  const gy = w.y + w.h * 0.74;
  const ic = (g, P, i, sel) => {
    g.globalAlpha = sel ? 1 : 0.62;
    const k = P.ink;
    g.fillStyle = k;
    if (i === 0) {
      disc(g, 0, -3, 7, k);
      g.fillRect(-2, 0, 4, 10);
    }
    if (i === 1) {
      g.fillRect(-9, -3, 7, 12);
      g.fillRect(0, -9, 8, 18);
    }
    if (i === 2)
      for (const y of [-4, 4]) {
        g.strokeStyle = k;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(-4, y, 4, Math.PI, 0);
        g.arc(4, y, 4, Math.PI, 0, true);
        g.stroke();
      }
    if (i === 3) {
      g.beginPath();
      g.arc(0, 0, 9, 0.6, 5.2);
      g.arc(4, -2, 7, 5, 0.9, true);
      g.fill();
    }
    g.globalAlpha = 1;
  };
  const cs = [
    ctl("lever", "ONWARDS", 0.74, {
      name: "Speed, from backwards to onwards",
      col: P.a,
      say: "we're not moving, by the way",
    }),
    ctl("knob", "WHERE TO", 0, {
      name: "Where to",
      words: ["the country", "the city", "the sea", "the moon"],
      n: 4,
      icons: ic,
      col: P.c,
      say: "nearly there",
    }),
    ctl("fader", "HOIST SUN", 0.75, { name: "Height of the sun", col: P.b, say: "it's on a string" }),
    ctl("flip", "CLOUD", 1, { col: P.hi, say: "cloud on a stick" }),
    ctl("fader", "BUMPY ROAD", 0.2, {
      name: "How bumpy the road is",
      col: P.a,
      say: "that's me, shaking the desk",
    }),
    ctl("gauge", "HOW FAR", 0.02, { say: "nearly there, then zero" }),
  ];
  wide
    ? plates(cs, W * 0.02, ledge + 24 * U, W * 0.98, H - 8, 6)
    : plates(cs, 8, ledge + 24 * U, W - 8, H - 6, 3);
  const cat = { x: W * 0.5, y: ledge + 6, r: (wide ? 74 : 58) * U },
    col = {
      0: ["#9fdcef", "#fdf1cf", "#7cc48a", "#4f9f68"],
      1: ["#f6a98b", "#ffe2b0", "#7f6ca8", "#4b4a7c"],
      2: ["#3aa2c9", "#8fdce0", "#1f7fa6", "#e7cf97"],
      3: ["#1b2450", "#4b4f8e", "#a9a7c4", "#d9d6e2"],
    };
  const thing = (g, k, i, x, y) => {
    const s = Math.abs(Math.sin(i * 12.9)),
      m = ((i % 5) + 5) % 5;
    at(g, x, y, 0, U, () => {
      if (k === 0) {
        if (m === 2) {
          g.fillStyle = "#e8715a";
          g.fillRect(-24, -32, 48, 34);
          g.fillStyle = "#8c4650";
          g.beginPath();
          g.moveTo(-33, -30);
          g.lineTo(0, -56);
          g.lineTo(33, -30);
          g.fill();
          g.fillStyle = P.b;
          g.fillRect(-13, -22, 11, 11);
          g.fillRect(4, -22, 11, 24);
        } else if (m === 4) {
          oval(g, 0, -17, 25, 15, P.hi);
          for (const a of [-14, 12]) ((g.fillStyle = P.ink), g.fillRect(a, -6, 5, 9));
          disc(g, -24, -24, 8, P.ink);
          disc(g, 6, -20, 7, P.ink);
        } else {
          g.fillStyle = "#7a5238";
          g.fillRect(-4, -30, 8, 32);
          disc(g, 0, -50 - s * 10, 23 + s * 8, "#2f8a5a");
          disc(g, -8, -56 - s * 10, 12, "#43a56c");
        }
      }
      if (k === 1) {
        const h = 46 + s * 78,
          bw = 21 + m * 5;
        g.fillStyle = ["#5a4d8a", "#c8577a", "#3f6f95", "#e08a5b", "#6d4f86"][m];
        g.fillRect(-bw, -h, bw * 2, h + 2);
        g.fillStyle = P.b;
        for (let a = 0; a < 3; a++)
          for (let b = 0; b < h / 20 - 1; b++)
            if (Math.sin(a * 5 + b * 3 + i) > -0.3)
              g.fillRect(-bw + 6 + a * (bw * 0.6), -h + 9 + b * 18, 7, 9);
        if (m === 3)
          line(
            g,
            [
              [0, -h],
              [0, -h - 20],
            ],
            3,
            P.ink,
          );
      }
      if (k === 2) {
        if (m === 1) {
          g.fillStyle = P.a;
          g.beginPath();
          g.moveTo(-30, -14);
          g.lineTo(30, -14);
          g.lineTo(20, 5);
          g.lineTo(-20, 5);
          g.fill();
          line(
            g,
            [
              [0, -14],
              [0, -58],
            ],
            4,
            P.ink,
          );
          g.fillStyle = P.hi;
          g.beginPath();
          g.moveTo(3, -56);
          g.lineTo(30, -20);
          g.lineTo(3, -20);
          g.fill();
        } else if (m === 3) {
          oval(g, 0, 0, 34, 20, "#24506b");
          line(
            g,
            [
              [-6, -20],
              [-6, -34],
            ],
            3,
            P.c,
          );
          line(
            g,
            [
              [-6, -34],
              [-14, -40],
            ],
            3,
            P.c,
          );
          line(
            g,
            [
              [-6, -34],
              [3, -41],
            ],
            3,
            P.c,
          );
          disc(g, 14, -8, 3, P.hi);
        } else at(g, 0, -10 + s * 6, 0, 1, () => DUCK(g, P, 15 + s * 8));
      }
      if (k === 3) {
        if (m === 0) {
          line(
            g,
            [
              [0, 0],
              [0, -52],
            ],
            3,
            P.hi,
          );
          g.fillStyle = P.a;
          g.fillRect(0, -52, 30, 18);
          disc(g, 15, -43, 5, P.b);
        } else if (m === 2) {
          box(g, -34, -34, 68, 26, 9, "#4fa69c");
          box(g, -30, -18, 60, 16, 6, "#7fd0c4");
          box(g, -42, -26, 14, 26, 6, "#4fa69c");
          box(g, 28, -26, 14, 26, 6, "#3b857d");
        } else {
          oval(g, 0, 2, 26 + s * 18, 7 + s * 4, "#8f8dad");
          oval(g, 0, 4, 22 + s * 16, 5 + s * 3, "#7f7d9f");
        }
      }
    });
  };
  const scroll = (g, k) => {
    const c = col[k];
    g.fillStyle = vgrad(g, w.y, gy, c[0], c[1]);
    g.fillRect(w.x, w.y, w.w, w.h);
    if (k === 3)
      for (let i = 0; i < 40; i++) {
        const x = (((i * 83.3 - T.x * 0.1) % w.w) + w.w) % w.w;
        disc(g, w.x + x, w.y + (((i * 41.3) % 71) / 71) * w.h * 0.65, 1.5 * U, P.hi);
      }
    const far = (sp, y, a, f, cc) => {
      g.fillStyle = cc;
      g.beginPath();
      g.moveTo(w.x, w.y + w.h);
      for (let x = 0; x <= w.w + 8; x += 8) {
        const q = ((x + T.x * sp) * 0.006) / U;
        g.lineTo(w.x + x, gy - w.h * (y + a * Math.sin(q * f) + a * 0.5 * Math.sin(q * f * 2.3)));
      }
      g.lineTo(w.x + w.w, w.y + w.h);
      g.fill();
    };
    if (k !== 2) far(0.35, 0.16, 0.08, 1, mix(c[2], c[1], 0.45));
    else {
      g.fillStyle = c[2];
      g.fillRect(w.x, gy - w.h * 0.2, w.w, w.h);
      for (let j = 0; j < 3; j++) {
        g.strokeStyle = al(P.hi, 0.5);
        g.lineWidth = 2.6 * U;
        g.beginPath();
        for (let x = -40; x < w.w + 40; x += 18 * U) {
          const X = w.x + x - ((T.x * (0.4 + j * 0.2)) % (18 * U)),
            Y = gy - w.h * 0.13 + j * w.h * 0.075;
          g.moveTo(X, Y);
          g.quadraticCurveTo(X + 4.5 * U, Y - 5 * U, X + 9 * U, Y);
        }
        g.stroke();
      }
    }
    const gap = 108 * U,
      i0 = Math.floor(T.x / gap) - 1;
    for (let i = i0; i < i0 + w.w / gap + 3; i++)
      thing(
        g,
        k,
        i,
        w.x + i * gap - T.x + gap * 0.5,
        k === 2 ? gy - w.h * 0.04 + Math.sin(T.t * 2 + i) * 4 * U : gy + 4 * U,
      );
    g.fillStyle = c[3];
    g.fillRect(w.x, k === 2 ? gy + w.h * 0.1 : gy, w.w, w.h);
    if (k !== 2) {
      g.fillStyle = al(P.hi, 0.75);
      const dl = 54 * U;
      for (let x = -(((T.x * 1.6) % dl) + dl) % dl; x < w.w; x += dl)
        g.fillRect(w.x + x, gy + w.h * 0.12, dl * 0.5, 5 * U);
    }
    const seam = 620 * U,
      sx = w.w - (((T.x % seam) + seam) % seam);
    if (sx > -20) {
      g.fillStyle = al("#6b4a24", 0.25);
      g.fillRect(w.x + sx - 1, w.y, 2, w.h);
      for (const y of [0.14, 0.52, 0.86])
        at(g, w.x + sx, w.y + w.h * y, 0.12, 1, () => {
          g.fillStyle = al("#fff6c8", 0.85);
          g.fillRect(-15 * U, -7 * U, 30 * U, 14 * U);
        });
    }
  };
  const S = {
    extras: [
      { name: "Boop the driver", tap: () => [cat.x, cat.y - cat.r] },
      { name: "Touch the scenery", tap: () => [w.x + w.w * 0.15, w.y + w.h * 0.6] },
    ],
    hint: [cat.x + cat.r * 0.6, cat.y - cat.r * 2],
    cs,
    cat,
    wide,
    U,
    step(dt) {
      T.t += dt;
      const k = Math.round(cs[1].v * 3);
      if (k !== T.now) {
        T.was = T.now;
        T.now = k;
        T.fade = 0;
      }
      T.fade = Math.min(1, T.fade + dt * 1.1);
      const q = (cs[0].s - 0.5) * 2;
      T.v = lerp(T.v, Math.sign(q) * q * q * 420 * U + (T.fade < 1 ? 240 : 0), 1 - Math.exp(-3 * dt));
      T.x += T.v * dt;
      T.steer = Math.sin(T.t * 0.9) * 0.5 + q * 0.4 + (cs[4].s > 0.5 ? Math.sin(T.t * 9) * 0.25 : 0);
      T.far = (T.far + (Math.abs(T.v) * dt) / (9000 * U)) % 1; // nearly there, then back to the start
      cs[5].v = 0.02 + T.far * 0.96;
    },
    tap(x, y) {
      if (hyp(x - cat.x, y - cat.y + cat.r) < cat.r * 1.1)
        return [cat.x + cat.r * 0.6, cat.y - cat.r * 2, "I know a short cut"];
      if (x > w.x && x < w.x + w.w && y > w.y && y < w.y + w.h) return [x, y, "that's just paper"];
      if (y < ledge && (x < w.x || x > w.x + w.w)) return [x, y, "held on with tape"];
    },
    draw(g, t, name) {
      wall(g, P, W, ledge, U);
      const b = cs[4].s,
        jx = Math.sin(t * 31) * b * b * 5 * U,
        jy = Math.abs(Math.sin(t * 13)) * -b * b * 11 * U;
      g.save();
      g.translate(jx, jy);
      // cardboard frame, two rollers and a lot of tape
      const f = 20 * U;
      box(g, w.x - f * 2.6, w.y - f + 6 * U, w.w + f * 5.2, w.h + f * 1.9, 6, al(P.ink, 0.4));
      box(g, w.x - f * 2.6, w.y - f, w.w + f * 5.2, w.h + f * 1.9, 6, card);
      g.strokeStyle = al("#6b4a24", 0.3);
      g.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        g.beginPath();
        g.moveTo(w.x - f * 2.5, w.y - f + 8 + (i * (w.h + f)) / 8.6);
        g.lineTo(w.x + w.w + f * 2.5, w.y - f + 8 + (i * (w.h + f)) / 8.6);
        g.stroke();
      }
      g.save();
      g.beginPath();
      g.rect(w.x, w.y, w.w, w.h);
      g.clip();
      if (T.fade < 1) {
        scroll(g, T.was);
        g.save();
        const cx = w.x + w.w * (1 - T.fade);
        g.beginPath();
        g.rect(cx, w.y, w.w, w.h);
        g.clip();
        scroll(g, T.now);
        g.fillStyle = al("#6b4a24", 0.4);
        g.fillRect(cx, w.y, 4 * U, w.h);
        g.restore();
      } else scroll(g, T.now);
      g.fillStyle = al("#6b4a24", 0.18);
      g.fillRect(w.x, w.y, w.w, 5 * U);
      const sy = w.y + w.h * (0.72 - cs[2].s * 0.52),
        sx = w.x + w.w * 0.76 + Math.sin(t * 0.8) * 5 * U + T.v * -0.02;
      line(
        g,
        [
          [w.x + w.w * 0.76, w.y],
          [sx, sy],
        ],
        2 * U,
        P.ink,
      );
      const sr = Math.min(38 * U, w.h * 0.15);
      g.save();
      g.translate(sx, sy);
      g.rotate(t * 0.12);
      g.fillStyle = P.a;
      for (let i = 0; i < 12; i++) {
        g.rotate(TAU / 12);
        g.beginPath();
        g.moveTo(-sr * 0.17, -sr * 0.9);
        g.lineTo(0, -sr * 1.35);
        g.lineTo(sr * 0.17, -sr * 0.9);
        g.fill();
      }
      g.restore();
      disc(g, sx, sy, sr, P.b);
      for (const e of [-1, 1]) disc(g, sx + e * sr * 0.3, sy - sr * 0.08, sr * 0.09, P.ink);
      g.strokeStyle = P.ink;
      g.lineWidth = sr * 0.08;
      g.lineCap = "round";
      g.beginPath();
      g.arc(sx, sy + sr * 0.1, sr * 0.3, 0.3, Math.PI - 0.3);
      g.stroke();
      box(g, sx - 9 * U, sy - sr - 8 * U, 18 * U, 12 * U, 2, al("#fff6c8", 0.9));
      g.restore();
      for (const e of [0, 1]) {
        const x = e ? w.x + w.w + f * 0.4 : w.x - f * 2,
          rw = f * 1.6;
        box(g, x, w.y - f * 0.4, rw, w.h + f * 0.8, 6, "#f4ead0");
        g.fillStyle = al("#6b4a24", 0.35);
        for (let i = 0; i < 4; i++) {
          const q = (((T.x * 0.02 + i / 4) % 1) + 1) % 1;
          g.fillRect(x + Math.sin((q * Math.PI) / 2) * rw, w.y - f * 0.4, 2, w.h + f * 0.8);
        }
        box(g, x + rw * 0.2, w.y - f * 1.5, rw * 0.6, f * 1.2, 3, P.ink);
      }
      for (const [x, y, a] of [
        [w.x - f * 2.3, w.y - f * 0.7, -0.7],
        [w.x + w.w + f * 2.3, w.y - f * 0.7, 0.7],
        [w.x + w.w * 0.4, w.y + w.h + f * 0.4, 0.05],
      ])
        at(g, x, y, a, U, () => {
          g.fillStyle = al("#fff6c8", 0.85);
          g.fillRect(-27, -10, 54, 20);
        });
      const st = cs[3].s,
        cx = w.x + w.w * 0.24 + Math.sin(t * 0.9) * 7 * U,
        cy = lerp(ledge + 70 * U, w.y + w.h * 0.2, st);
      if (st > 0.02) {
        line(
          g,
          [
            [cx + 16 * U, ledge + 20 * U],
            [cx, cy],
          ],
          5 * U,
          "#7a5238",
        );
        for (const [a, q, r] of [
          [-31, 6, 19],
          [0, -4, 28],
          [30, 7, 18],
        ])
          disc(g, cx + a * U, cy + q * U, r * U, P.hi);
        box(g, cx - 42 * U, cy + 6 * U, 84 * U, 19 * U, 9 * U, P.hi);
        for (const e of [-1, 1]) disc(g, cx + e * 9 * U, cy + 2 * U, 2.8 * U, P.ink);
      }
      g.restore();
      name();
      desk(g, P, W, H, ledge, U);
      drawPlates(g, P, cs, t);
      // the driver
      g.save();
      g.translate(jx * 0.7, jy * 1.3);
      SIT(g, P, cat, t, {
        up: true,
        hat: true,
        look: [T.steer * 1.4, 0],
        lean: T.steer * 0.12,
        noPaws: true,
        wide: b > 0.7,
      });
      const wy = cat.y - cat.r * 0.14,
        wr = cat.r * 0.56;
      line(
        g,
        [
          [cat.x, wy],
          [cat.x, ledge + 12 * U],
        ],
        10 * U,
        P.ink,
      );
      at(g, cat.x, wy, T.steer * 1.2, 1, () => {
        g.strokeStyle = P.ink;
        g.lineWidth = wr * 0.2;
        g.beginPath();
        g.arc(0, 0, wr, 0, TAU);
        g.stroke();
        for (let i = 0; i < 3; i++)
          line(
            g,
            [
              [0, 0],
              [Math.cos((i * TAU) / 3 + 0.5) * wr, Math.sin((i * TAU) / 3 + 0.5) * wr],
            ],
            wr * 0.14,
            P.ink,
          );
        disc(g, 0, 0, wr * 0.24, P.a);
        for (const e of [-1, 1]) oval(g, e * wr * 0.93, -wr * 0.3, wr * 0.26, wr * 0.2, P.b, e * 0.5);
        for (const e of [-1, 1]) oval(g, e * wr * 0.95, -wr * 0.32, wr * 0.17, wr * 0.13, P.hi, e * 0.5);
      });
      g.restore();
    },
  };
  return S;
};
