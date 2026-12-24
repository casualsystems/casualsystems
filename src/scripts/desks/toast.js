// Toast control.
import { al, at, box, clamp, disc, glow, hyp, lerp, line, mix, oval, TAU, vgrad } from "../core.js";
import {
  cord,
  ctl,
  desk,
  drawCtl,
  drawPlates,
  LOAF,
  PAL,
  pane,
  plates,
  plug,
  size,
  TOAST,
  TOP,
  wall,
} from "../kit.js";

export const toast = (W, H) => {
  const P = PAL,
    wide = W > H * 1.15,
    U = size(W, H),
    T = { t: 0, hit: 0, seq: -1, paw: 0, n: 0, wait: 2.5, crumbs: 0.1 },
    ledge = H * (wide ? 0.64 : 0.57);
  const w = wide
    ? { x: W * 0.05, y: Math.max(82 * U, 54 + 13 * U), w: W * 0.6 }
    : { x: W * 0.07, y: TOP, w: W * 0.86 };
  w.h = ledge - w.y - 34 * U;
  const gy = w.y + w.h * 0.87,
    pad = [w.x + w.w * 0.2, gy],
    moon = [w.x + w.w * 0.78, w.y + w.h * 0.26, w.h * 0.13],
    moonX = moon[0],
    tr = 16 * U + w.h * 0.02;
  const cs = [
    ctl("knob", "HOW BROWN", 0.42, { name: "How brown", col: "#c98a4b", say: "that's brown enough" }),
    ctl("fader", "OOMPH", 0.62, { name: "Launch power", col: P.a, say: "more oomph" }),
    ctl("lever", "LEFT A BIT", 0.68, { name: "Aim, from left to right", col: P.b, say: "right a bit" }),
    ctl("flip", "BUTTER", 1, { col: P.b, say: "obviously" }),
    ctl("flip", "BROLLY", 0, { name: "Umbrella", col: P.c, say: "for a soft landing" }),
    ctl("gauge", "CRUMBS", 0.1, { say: "nobody's hoovering that" }),
  ];
  wide
    ? plates(cs, W * 0.02, ledge + 24 * U, W * 0.98, H - 8, 6)
    : plates(cs, 8, ledge + 24 * U, W - 8, H - 6, 3);
  const cat = { x: W * (wide ? 0.87 : 0.77), y: ledge + 3, r: (wide ? 70 : 54) * U },
    btn = ctl("button", "", 0, {
      name: "Launch toast",
      say: "",
      col: P.a,
      free: true,
      x: cat.x - cat.r * 1.75,
      y: ledge - 11 * U,
      r: 34 * U,
    }),
    fly = [],
    land = [],
    bits = [];
  const go = () => {
    if (T.seq < 0) {
      T.seq = 0;
      T.paw = 1;
    }
  };
  // No slice shows a face while it is part of the toaster or the moon.
  const faceless = (s) =>
    s.moon ||
    hyp(s.x - moon[0], s.y - moon[1]) < moon[2] * 1.3 ||
    hyp(s.x - pad[0], s.y - pad[1] + 25 * U) < 95 * U;
  const S = {
    extras: [
      { name: "Look at the toaster", tap: () => [pad[0], pad[1] - 24 * U] },
      { name: "Look at the moon", tap: () => [moon[0], moon[1]] },
    ],
    hint: [cat.x, cat.y - cat.r * 1.4],
    places: { moon, pad, land },
    cs: [...cs, btn],
    cat,
    wide,
    U,
    step(dt) {
      T.t += dt;
      T.wait -= dt;
      T.paw = Math.max(0, T.paw - dt * 1.8);
      if (btn.press > 0.95) go();
      if (T.wait < 0) {
        btn.press = 1;
        go();
        T.wait = 7;
      }
      if (T.seq >= 0) {
        T.seq += dt;
        if (T.seq > 0.95) {
          T.seq = -1;
          T.wait = 6.5;
          T.n++;
          T.crumbs = Math.min(1.2, T.crumbs + 0.36);
          const a = -Math.PI / 2 + (cs[2].v - 0.5) * 1.5,
            v = Math.sqrt(w.h) * lerp(12, 25.5, cs[1].v);
          for (const s of [-1, 1])
            fly.push({
              x: pad[0] + s * 9 * U,
              y: pad[1] - 44 * U,
              vx: Math.cos(a) * v * (1 + s * 0.05),
              vy: Math.sin(a) * v * (1 + s * 0.04),
              a: 0,
              w: s * (2 + cs[2].v * 3),
              d: cs[0].v,
              b: cs[3].v > 0.5,
              u: cs[4].v > 0.5,
            });
          for (let i = 0; i < 16; i++)
            bits.push({
              x: pad[0],
              y: pad[1] - 40 * U,
              vx: (Math.random() - 0.5) * 150,
              vy: -Math.random() * 190,
              l: 1,
            });
        }
      }
      for (let i = fly.length - 1; i >= 0; i--) {
        const f = fly[i];
        f.vy += 330 * dt * Math.sqrt(w.h / 330);
        const open = f.u && f.vy > 20;
        f.open = open;
        if (open) {
          f.vy = Math.min(f.vy, 46);
          f.vx += Math.sin(T.t * 2 + i) * 40 * dt;
          f.vx *= 1 - 0.9 * dt;
          f.a = lerp(f.a, Math.sin(T.t * 2 + i) * 0.25, 1 - Math.exp(-3.7 * dt));
        } else f.a += f.w * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        // the window frame is in the way
        if (f.x < w.x + tr || f.x > w.x + w.w - tr) {
          f.x = clamp(f.x, w.x + tr, w.x + w.w - tr);
          f.vx *= -0.55;
          f.w *= -1;
        }
        if (hyp(f.x - moon[0], f.y - moon[1]) < moon[2] * 0.95 && land.filter((l) => l.moon).length < 3) {
          land.push({ ...f, moon: 1, l: 40 });
          fly.splice(i, 1);
          T.hit = 1;
        } else if (f.y > gy + 4 * U && f.vy > 0) {
          const inn = f.x > w.x - 20 && f.x < w.x + w.w + 20;
          if (inn) {
            land.push({ ...f, y: gy + (4 + ((i * 13) % 14)) * U, sq: 1, a: Math.sin(f.a) * 0.4, l: 30 });
            for (let k = 0; k < 7; k++)
              bits.push({ x: f.x, y: gy, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 90, l: 0.8 });
          }
          fly.splice(i, 1);
        }
      }
      for (const l of land) {
        l.l -= dt;
        l.sq = Math.max(0, (l.sq || 0) - dt * 2.4);
      }
      while (land.length > 11 || (land[0] && land[0].l < 0)) land.shift();
      for (const b of bits) {
        b.vy += 400 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.l -= dt;
      }
      while (bits.length && (bits[0].l < 0 || bits.length > 90)) bits.shift();
      T.crumbs *= Math.exp(-0.12 * dt); // the cat sees to them
      cs[5].v = clamp(T.crumbs, 0.04, 1);
      T.hit = Math.max(0, (T.hit || 0) - dt * 0.4);
    },
    tap(x, y) {
      if (hyp(x - cat.x, y - cat.y + cat.r * 0.5) < cat.r) {
        btn.press = 1;
        go();
        T.wait = 7;
        return [cat.x, cat.y - cat.r * 1.4, "boop"];
      }
      if (hyp(x - pad[0], y - pad[1] + 24 * U) < 48 * U)
        return [pad[0], pad[1] - 70 * U, "not plugged in to anything"];
      if (hyp(x - moon[0], y - moon[1]) < moon[2] * 1.2) return [moon[0], moon[1] - moon[2], "I'm full"];
    },
    draw(g, t, name) {
      wall(g, P, W, ledge, U);
      name();
      if (wide) {
        const X = W * 0.83;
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
      pane(
        g,
        P,
        w,
        U,
        () => {
          g.fillStyle = vgrad(g, w.y, gy, "#4a6fc4", "#f7a987", "#ffd9a0");
          g.fillRect(w.x, w.y, w.w, w.h);
          moon[0] = moonX + Math.sin(t * 38) * T.hit * 4 * U;
          glow(g, moon[0], moon[1], moon[2] * 2.4, "#fff6d8", 0.35);
          disc(g, moon[0], moon[1], moon[2], "#fbf6df");
          for (const [a, b, c] of [
            [-0.45, -0.3, 0.17],
            [0.42, 0.3, 0.2],
            [0.35, -0.45, 0.1],
          ])
            disc(g, moon[0] + a * moon[2], moon[1] + b * moon[2], c * moon[2], "#e5dfc0");
          const hill = (k, y, a, f) => {
            g.fillStyle = k;
            g.beginPath();
            g.moveTo(w.x, w.y + w.h);
            for (let x = 0; x <= w.w + 8; x += 8)
              g.lineTo(w.x + x, gy - w.h * y - a * w.h * Math.sin((x / w.w) * f + y * 40));
            g.lineTo(w.x + w.w, w.y + w.h);
            g.fill();
          };
          hill("#b7669a", 0.16, 0.05, 7);
          hill("#5d9e8c", 0.07, 0.025, 9);
          g.fillStyle = "#3f8a6c";
          g.fillRect(w.x, gy, w.w, w.h);
          for (let i = 0; i < 3; i++) {
            const k = (i + 1) * 7 * U;
            g.strokeStyle = al(P.hi, 0.5);
            g.lineWidth = 2 * U;
            g.beginPath();
            g.ellipse(w.x + w.w * 0.66, gy + 13 * U, k * 3.4, k, 0, 0, TAU);
            g.stroke();
          }
          for (const l of land)
            at(g, l.x, l.moon ? l.y : l.y - tr * 0.55, l.a, 1, () => {
              g.scale(
                1 + l.sq * 0.35 * Math.abs(Math.sin(l.sq * 9)),
                1 - l.sq * 0.4 * Math.abs(Math.sin(l.sq * 9)),
              );
              TOAST(g, P, tr, l.d, { butter: l.b, plain: faceless(l) });
            });
          // the launch vehicle
          const j = T.seq > 0.25 ? Math.sin(t * 70) * 3 * U * T.seq : 0,
            X = pad[0] + j,
            Y = pad[1] + 5 * U;
          oval(g, pad[0], Y, 58 * U, 9 * U, al(P.ink, 0.3));
          at(g, X, Y, (cs[2].s - 0.5) * 0.5, U, () => {
            if (T.seq < 0)
              for (const e of [-1, 1]) at(g, e * 9, -48, 0, 1, () => TOAST(g, P, 13, 0, { plain: true }));
            box(g, -42, -50, 84, 50, [18, 18, 8, 8], "#dfe7ea");
            box(g, -42, -50, 40, 50, [18, 0, 0, 8], "#f6fafb");
            box(g, -26, -53, 52, 7, 3, P.ink);
            line(
              g,
              [
                [43, T.seq < 0 ? -36 : -14],
                [54, T.seq < 0 ? -36 : -14],
              ],
              7,
              P.a,
            );
            for (let i = 0; i < 3; i++) box(g, -24, -36 + i * 8, 30, 3, 1.5, al(P.ink, 0.22));
            disc(g, 24, -20, 7, P.ink);
            line(
              g,
              [
                [24, -20],
                [28, -24],
              ],
              2.4,
              P.hi,
            );
          });
          cord(
            g,
            [
              [pad[0] - 40 * U, Y - 6 * U],
              [pad[0] - 66 * U, Y + 8 * U],
              [pad[0] - 40 * U, Y + 20 * U],
              [pad[0] + 6 * U, Y + 16 * U],
            ],
            3.4 * U,
            P.ink,
          );
          plug(g, P, pad[0] + 18 * U, Y + 16 * U, 0, U * 0.7);
          for (const f of fly)
            at(g, f.x, f.y, f.a, 1, () => {
              if (f.open) {
                for (const e of [-1, 0, 1])
                  line(
                    g,
                    [
                      [0, -tr * 0.8],
                      [e * tr * 1.3, -tr * 2.4],
                    ],
                    1.4,
                    P.ink,
                  );
                for (let i = 0; i < 4; i++) {
                  g.fillStyle = i % 2 ? P.hi : P.a;
                  g.beginPath();
                  g.moveTo(0, -tr * 3.4);
                  g.arc(
                    0,
                    -tr * 2.3,
                    tr * 1.6,
                    Math.PI + (i * Math.PI) / 4,
                    Math.PI + ((i + 1) * Math.PI) / 4,
                  );
                  g.fill();
                }
              }
              TOAST(g, P, tr, f.d, { butter: f.b, scared: f.vy > 0 && !f.open, plain: faceless(f) });
            });
          for (const b of bits) disc(g, b.x, b.y, 2.4 * U, al("#8a5427", clamp(b.l * 2, 0, 1)));
        },
        { one: true, split: 0.42 },
      );
      desk(g, P, W, H, ledge, U);
      drawPlates(g, P, cs, t);
      const lamps = wide ? [btn.x, ledge - 84 * U] : [btn.x - 82 * U, ledge - 11 * U];
      box(g, lamps[0] - 38 * U, lamps[1] - 14 * U, 76 * U, 28 * U, 14 * U, P.ink);
      line(
        g,
        [
          [lamps[0], lamps[1]],
          [lamps[0], wide ? ledge - 20 * U : lamps[1]],
        ],
        5 * U,
        P.ink,
      );
      for (let i = 0; i < 3; i++)
        disc(
          g,
          lamps[0] + (i - 1) * 22 * U,
          lamps[1],
          8 * U,
          T.seq > i * 0.3 ? [P.a, P.b, "#7be08a"][i] : mix(P.ink, P.hi, 0.18),
        );
      drawCtl(g, P, btn, t);
      LOAF(g, P, cat, t, {
        up: T.seq >= 0 || fly.length > 0,
        paw: Math.sin(T.paw * Math.PI),
        look: fly[0] ? [(fly[0].x - cat.x) / 160, (fly[0].y - cat.y + 50) / 90] : [-1, 0],
        tailUp: T.seq >= 0,
      });
    },
  };
  land.push(
    { x: w.x + w.w * 0.62, y: gy + 8 * U, a: -0.2, d: 0.3, b: 1, l: 30 },
    { x: w.x + w.w * 0.72, y: gy + 13 * U, a: 0.25, d: 0.8, l: 34 },
  );
  return S;
};
