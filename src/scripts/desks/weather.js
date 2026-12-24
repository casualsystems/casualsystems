// The window obeys the dials.
import { al, at, box, clamp, disc, glow, hyp, lerp, line, mix, oval, rng, TAU, vgrad } from "../core.js";
import { cord, ctl, desk, drawPlates, DUCK, LOAF, PAL, pane, plates, plug, size, TOP, wall } from "../kit.js";

export const weather = (W, H) => {
  const wide = W > H * 1.15,
    U = size(W, H),
    ledge = H * (wide ? 0.62 : 0.55),
    P = PAL,
    T = { t: 0 },
    R = rng(4);
  const w = wide
    ? { x: W * 0.05, y: Math.max(82 * U, 54 + 13 * U), w: W * 0.64 }
    : { x: W * 0.07, y: TOP, w: W * 0.86 };
  w.h = ledge - w.y - 34 * U;
  const ic = (g, P, i, sel) => {
    g.globalAlpha = sel ? 1 : 0.62;
    const k = P.ink;
    if (i === 0) disc(g, 0, 0, 9, k);
    if (i === 1) {
      for (const x of [-7, 0, 7])
        line(
          g,
          [
            [x + 2, -7],
            [x - 2, 7],
          ],
          4,
          k,
        );
    }
    if (i === 2)
      for (let j = 0; j < 3; j++) {
        const a = (j * Math.PI) / 3;
        line(
          g,
          [
            [-Math.cos(a) * 9, -Math.sin(a) * 9],
            [Math.cos(a) * 9, Math.sin(a) * 9],
          ],
          3,
          k,
        );
      }
    if (i === 3) {
      disc(g, 5, -5, 6, k);
      oval(g, -1, 4, 10, 6, k);
    }
    if (i === 4) {
      line(
        g,
        [
          [-3, -9],
          [-3, 4],
          [7, 6],
        ],
        7,
        k,
      );
    }
    g.globalAlpha = 1;
  };
  const cs = [
    ctl("knob", "WHAT TIME", 0.66, { name: "Time of day", say: "it's whenever you like" }),
    ctl("knob", "FALLING", 0.75, {
      name: "What is falling",
      words: ["nothing", "rain", "snow", "ducks", "socks"],
      n: 5,
      icons: ic,
      col: P.a,
      say: "forecast: some of this",
    }),
    ctl("fader", "WIND", 0.35, { col: P.hi, say: "hold on to your hat" }),
    ctl("fader", "BIG MOON", 0.4, {
      name: "Size of the sun and moon",
      col: P.b,
      say: "moon goes up to eleven",
    }),
    ctl("lever", "DOWN / UP", 0.12, {
      name: "Gravity, from down to up",
      col: P.a,
      say: "gravity was optional",
    }),
    ctl("gauge", "FUSS", 0.3, { say: "that one's just nosy" }),
  ];
  wide
    ? plates(cs, W * 0.02, ledge + 24 * U, W * 0.98, H - 8, 6)
    : plates(cs, 8, ledge + 24 * U, W - 8, H - 6, 3);
  const cat = { x: W * (wide ? 0.875 : 0.75), y: ledge + 3, r: (wide ? 74 : 60) * U },
    pl = wide ? [W * 0.75, H * 0.33] : [W * 0.2, ledge - 3],
    bits = [],
    pile = [];
  const spawn = (k, any) => {
    const s = k > 2;
    return {
      x: w.x + R() * w.w * 1.4 - w.w * 0.2,
      y: any ? w.y + R() * w.h : 0,
      k,
      v: s ? 60 + R() * 40 : k === 1 ? 420 + R() * 160 : 40 + R() * 40,
      r: (s ? 14 + R() * 8 : 2 + R() * 2.5) * U,
      a: R() * 6,
      vy: 0,
    };
  };
  const S = {
    extras: [
      { name: "Boop the cat", tap: () => [cat.x, cat.y - cat.r * 0.5] },
      { name: "Look at the plug", tap: () => pl },
    ],
    hint: [cat.x - cat.r * 0.5, cat.y - cat.r * 1.3],
    cs,
    cat,
    wide,
    U,
    step(dt) {
      T.t += dt;
      cat.up = Math.max(0, (cat.up || 0) - dt);
      const k = Math.round(cs[1].v * 4),
        wind = cs[2].s,
        up = 1 - 2 * cs[4].s,
        want = [0, 80, 60, 11, 11][k];
      cs[5].v =
        clamp(wind * 0.4 + k * 0.1 + cs[3].s * 0.2 + (up < 0 ? 0.25 : 0), 0, 1) +
        Math.sin(T.t * 9) * 0.02 * wind;
      if (bits.length < want && R() < 0.6) {
        const b = spawn(k);
        b.y = up > 0 ? w.y - 30 : w.y + w.h + 30;
        bits.push(b);
      }
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        b.y += b.v * up * dt * (b.k !== k ? 1.6 : 1);
        b.x += (wind * (b.k === 1 ? 260 : 190) + Math.sin(T.t * 1.5 + b.a) * (b.k > 1 ? 16 : 0)) * dt;
        b.a += (b.k > 2 ? wind * 1.3 : 0.2) * dt;
        if (b.x > w.x + w.w + 40) b.x -= w.w + 80;
        if (b.y > w.y + w.h + 34 || b.y < w.y - 34) {
          if (b.k === k && b.k > 2 && up > 0.2 && pile.length < 9)
            pile.push({
              x: clamp(b.x, w.x + 16, w.x + w.w - 16),
              k: b.k,
              r: b.r,
              a: b.a,
              l: 9 + R() * 6,
              h: 1,
            });
          bits.splice(i, 1);
        }
      }
      for (const p of pile) {
        p.l -= dt;
        p.h = Math.max(0, p.h - dt * 3);
      }
      while (pile[0] && pile[0].l < 0) pile.shift();
    },
    tap(x, y) {
      if (hyp(x - pl[0], y - pl[1]) < 46) return [pl[0], pl[1] - 20, "not plugged in to anything"];
      if (hyp(x - cat.x, y - cat.y + cat.r * 0.5) < cat.r) {
        cat.up = 3;
        return [cat.x - cat.r * 0.5, cat.y - cat.r * 1.3, "mrrp?"];
      }
    },
    draw(g, t, name) {
      wall(g, P, W, ledge, U);
      name();
      const h = cs[0].s * 1,
        D = clamp(Math.sin(h * Math.PI) * 1.5 - 0.35, 0, 1),
        dusk = clamp(1 - Math.abs(Math.sin(h * Math.PI) - 0.35) * 4, 0, 1),
        top = mix(mix("#101d44", "#4fb7ea", D), "#8a4f9e", dusk * 0.55),
        bot = mix(mix("#345089", "#d3f1f4", D), "#ff9a62", dusk * 0.85),
        wind = cs[2].s,
        gy = w.y + w.h;
      pane(g, P, w, U, () => {
        g.fillStyle = vgrad(g, w.y, gy, top, bot);
        g.fillRect(w.x, w.y, w.w, w.h);
        if (D < 0.6)
          for (let i = 0; i < 40; i++)
            disc(
              g,
              w.x + (((i * 73.7) % 97) / 97) * w.w,
              w.y + (((i * 41.3) % 71) / 71) * w.h * 0.7,
              (0.8 + (i % 3) * 0.5) * U,
              al(P.hi, (0.6 - D) * 1.4 * (0.5 + 0.5 * Math.sin(t + i))),
            );
        const sun = h > 0.17 && h < 0.83,
          q = sun ? (h - 0.17) / 0.66 : h >= 0.83 ? (h - 0.83) / 0.34 : 0.5 + h / 0.34,
          sx = w.x + w.w * lerp(0.1, 0.9, q),
          sr = w.h * lerp(0.07, 0.42, cs[3].s),
          sy = gy - w.h * 0.28 - Math.sin(q * Math.PI) * w.h * 0.42 + sr * 0.2,
          sc = sun ? P.b : "#f1efd9";
        glow(g, sx, sy, sr * 2.6, sc, 0.4);
        disc(g, sx, sy, sr, sc);
        if (!sun)
          for (const [a, b, c] of [
            [-0.35, -0.2, 0.2],
            [0.3, 0.25, 0.26],
            [0.1, -0.5, 0.13],
          ])
            disc(g, sx + a * sr, sy + b * sr, c * sr, "#dcd8bb");
        if (sun) {
          for (const e of [-1, 1]) disc(g, sx + e * sr * 0.28, sy - sr * 0.05, sr * 0.07, P.ink);
          g.strokeStyle = P.ink;
          g.lineWidth = sr * 0.06;
          g.lineCap = "round";
          g.beginPath();
          g.arc(sx, sy + sr * 0.1, sr * 0.24, 0.3, Math.PI - 0.3);
          g.stroke();
        }
        for (let i = 0; i < 4; i++) {
          const X = w.x + ((i * 0.31 * w.w + t * (6 + wind * 90) * (1 + i * 0.2)) % (w.w * 1.3)) - w.w * 0.15,
            Y = w.y + w.h * (0.14 + ((i * 0.37) % 0.3));
          for (const [a, b, r] of [
            [-22, 4, 14],
            [0, 0, 20],
            [22, 5, 13],
          ])
            disc(g, X + a * U, Y + b * U, r * U, al(mix(bot, P.hi, 0.75), 0.9));
        }
        const hill = (k, y, a) => {
          g.fillStyle = k;
          g.beginPath();
          g.moveTo(w.x, gy);
          for (let x = 0; x <= w.w + 8; x += 8)
            g.lineTo(w.x + x, gy - w.h * (y + a * Math.sin((x / w.w) * 6 + y * 30)));
          g.lineTo(w.x + w.w, gy);
          g.fill();
        };
        hill(mix("#1c3f55", "#7cc48a", D), 0.24, 0.05);
        hill(mix("#16323f", "#4da56a", D), 0.13, 0.035);
        const hx = w.x + w.w * 0.76,
          hy = gy - w.h * 0.13;
        at(g, hx, hy, wind > 0.86 ? Math.sin(t * 22) * 0.05 : 0, U, () => {
          g.fillStyle = mix("#7d3b45", "#e8715a", D);
          g.fillRect(-26, -34, 52, 40);
          g.fillStyle = mix("#3a2438", "#8c4650", D);
          g.beginPath();
          g.moveTo(-36, -32);
          g.lineTo(0, -62);
          g.lineTo(36, -32);
          g.fill();
          g.fillStyle = D < 0.5 ? P.b : P.hi;
          g.fillRect(-15, -23, 12, 13);
          g.fillRect(4, -23, 12, 13);
        });
        for (const [a, k] of [
          [0.16, 1],
          [0.27, 0.72],
          [0.9, 0.8],
        ]) {
          const X = w.x + w.w * a,
            Y = gy - w.h * 0.1,
            l = 62 * U * k,
            b = wind * 1.15 + Math.sin(t * (2 + wind * 9) + a * 20) * 0.05 * (1 + wind * 2);
          const tx = X + Math.sin(b) * l,
            ty = Y - Math.cos(b) * l;
          g.strokeStyle = mix("#3a2a2c", "#7a5238", D);
          g.lineWidth = 6 * U * k;
          g.beginPath();
          g.moveTo(X, Y);
          g.quadraticCurveTo(X, Y - l * 0.6, tx, ty);
          g.stroke();
          for (const [p, q2, r] of [
            [0, 0, 23],
            [-14, 9, 15],
            [14, 8, 16],
          ])
            disc(g, tx + (p + wind * 10) * U * k, ty + q2 * U * k, r * U * k, mix("#1f5a4c", "#3f9e5c", D));
        }
        for (const p of pile)
          at(
            g,
            p.x,
            gy - p.r * 0.5 + Math.sin(p.h * Math.PI) * -14 * U - (p.l < 1 ? (p.l - 1) * 30 : 0),
            p.k === 3 ? 0 : 0.6,
            1,
            () => (p.k === 3 ? DUCK(g, P, p.r) : SOCK(g, P, p.r, p.a)),
          );
        for (const b of bits) {
          if (b.k === 1)
            line(
              g,
              [
                [b.x, b.y],
                [b.x - wind * 11, b.y - 13 * (1 - 2 * cs[4].s)],
              ],
              2 * U,
              al(D > 0.5 ? "#2f7fb3" : "#d8f2ff", 0.8),
            );
          else if (b.k === 2) disc(g, b.x, b.y, b.r, P.hi);
          else
            at(g, b.x, b.y, Math.sin(b.a) * 0.4 + (cs[4].s > 0.5 ? Math.PI : 0), 1, () =>
              b.k === 3 ? DUCK(g, P, b.r, { brolly: true }) : SOCK(g, P, b.r, b.a),
            );
        }
      });
      if (wide) {
        const X = W * 0.85;
        line(
          g,
          [
            [X, 0],
            [X, 92 * U],
          ],
          3 * U,
          P.l1,
        );
        g.fillStyle = al(P.b, 0.1);
        g.beginPath();
        g.moveTo(X - 26 * U, 100 * U);
        g.lineTo(X + 26 * U, 100 * U);
        g.lineTo(X + 130 * U, ledge);
        g.lineTo(X - 130 * U, ledge);
        g.fill();
        g.fillStyle = P.a;
        g.beginPath();
        g.arc(X, 102 * U, 28 * U, Math.PI, TAU);
        g.fill();
        oval(g, X, 102 * U, 25 * U, 6 * U, P.b);
      }
      if (wide) {
        box(g, pl[0] - 27 * U, pl[1] + 62 * U, 54 * U, 38 * U, 6, P.l3);
        for (const e of [-1, 1]) box(g, pl[0] + e * 11 * U - 3, pl[1] + 73 * U, 6, 14 * U, 2, P.ink);
        cord(
          g,
          [
            [pl[0] - 12 * U, pl[1] + 2],
            [pl[0] - 40 * U, pl[1] - 26 * U],
            [pl[0] - 30 * U, pl[1] - 70 * U],
            [pl[0] + 6 * U, pl[1] - 60 * U],
            [pl[0] + 34 * U, pl[1] - 10 * U],
            [pl[0] + 40 * U, ledge * 0.8],
            [pl[0] + 20 * U, ledge + 6],
          ],
          4 * U,
          P.a,
        );
        plug(g, P, pl[0], pl[1], 1.35 + Math.sin(t * 1.1) * 0.12, U * 1.2);
      }
      desk(g, P, W, H, ledge, U);
      if (!wide) {
        cord(
          g,
          [
            [pl[0] - 14 * U, pl[1] - 4],
            [pl[0] - 50 * U, pl[1]],
            [-10, pl[1] - 20],
          ],
          4 * U,
          P.a,
        );
        plug(g, P, pl[0], pl[1] - 6 * U, 0.05, U * 1.2);
      }
      drawPlates(g, P, cs, t);
      const b0 = bits.find((b) => b.k > 2);
      LOAF(g, P, cat, t, {
        up: cat.up > 0 || !!b0 || wind > 0.8,
        look: b0 ? [(b0.x - cat.x) / 200, (b0.y - cat.y + 60) / 120] : [-1, -0.4],
        puff: wind > 0.8 ? 0.7 : 0,
      });
    },
  };
  for (let i = 0; i < 10; i++) bits.push(spawn(3, true));
  return S;
};
const SOCK = (g, P, r, a) => {
  const c = [P.a, P.c, P.b][Math.abs(Math.floor(a * 7)) % 3];
  line(
    g,
    [
      [-r * 0.2, -r * 0.8],
      [-r * 0.2, r * 0.25],
      [r * 0.65, r * 0.5],
    ],
    r * 0.75,
    c,
  );
  line(
    g,
    [
      [-r * 0.5, -r * 0.92],
      [r * 0.12, -r * 0.92],
    ],
    r * 0.3,
    P.hi,
  );
  for (const y of [-0.45, -0.1])
    line(
      g,
      [
        [-r * 0.45, r * y],
        [r * 0.05, r * y],
      ],
      r * 0.12,
      P.hi,
    );
};
