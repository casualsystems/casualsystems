// The workbench: patch any signal into anything.
import { al, at, box, clamp, disc, hyp, lerp, line, mix, oval, TAU, vgrad } from "../core.js";
import { cord, ctl, desk, drawPlates, DUCK, night, PAL, pane, plates, SIT, size, tape, TOP } from "../kit.js";

export const patch = (W, H) => {
  const P = { ...PAL, bg0: "#7fb5a5", bg1: "#6aa292", l2: "#a9683c" },
    wide = W > H * 1.15,
    U = size(W, H),
    T = { t: 0 },
    ledge = H * (wide ? 0.66 : H > 600 ? 0.72 : 0.64),
    shelf = H * (wide ? 0.5 : H > 600 ? 0.54 : 0.47);
  const kinds = wide ? ["moon", "duck", "cat", "plant", "lamp"] : ["moon", "duck", "cat", "plant"],
    names = { moon: "MOON", duck: "DUCK", cat: "CAT", plant: "FERN", lamp: "LAMP" };
  const outs = kinds.map((k, i) => ({
      k,
      x: W * (wide ? 0.13 + i * 0.185 : 0.15 + i * 0.235),
      y: shelf + 29 * U,
      s: 0,
      live: 0,
    })),
    sig = [
      ["SLOW", P.c],
      ["BLINK", P.b],
      ["BOING", P.a],
      ["NOPE", P.hi],
    ];
  const cs = sig.map(([n, c], i) =>
    ctl("knob", n, [0.3, 0.35, 0.55, 0.5][i], {
      col: c,
      name: `Speed of ${n.toLowerCase()}`,
      say: ["taking its time", "on, off, on, off", "boing", "nobody knows what this one does"][i],
    }),
  );
  plates(cs, W * (wide ? 0.06 : 0.02), ledge + 46 * U, W * (wide ? 0.94 : 0.98), H - 8, 4);
  const N = 13,
    cords = cs.map((c, i) => ({
      c: sig[i][1],
      x: c.px,
      y: ledge + 28 * U,
      out: null,
      p: Array.from({ length: N }, () => ({ x: c.px, y: ledge, ox: c.px, oy: ledge })),
      held: null,
    }));
  [2, 1, wide ? 4 : 3].forEach((o, i) => (cords[[0, 2, 1][i]].out = outs[o]));
  const free = wide ? [W * 0.93, ledge + 2 * U] : [W * 0.92, ledge + 2 * U];
  cords[3].rest = free;
  const phase = [0, 0, 0, 0],
    rate = (i) => 0.35 + clamp(cs[i].s, 0, 1) * 1.9;
  // a signal, now or a moment ago
  const wave = (i, ago = 0) => {
    const q = phase[i] - ago * rate(i);
    return [
      Math.sin(q * 2.2),
      Math.sin(q * 5) > 0 ? 1 : -0.6,
      ((u) => Math.abs(Math.cos(u * 9)) * Math.exp(-u * 1.9) * 2 - 0.5)(((q * 0.5) % 1.6) + 1.6) % 1.6,
      Math.sin(q * 3) * Math.sin(q * 7.3) * Math.sin(q * 1.1) * 1.6,
    ][i];
  };
  const thing = (x, y) =>
    outs.find((o) => Math.abs(o.x - x) < 50 * U && y < shelf + 40 * U && y > shelf - 170 * U);
  const jack = (x, y) => outs.find((o) => hyp(o.x - x, o.y - y) < 40 * U + 12) || thing(x, y);
  const plugIn = (c, o) => {
    c.held = null;
    c.out = o;
    c.rest = o ? null : [clamp(c.x + 40 * U, 30, W - 30), ledge + 14 * U];
  };
  const drop = (c, x, y) => {
    const o = jack(x, y);
    plugIn(c, o || null);
    if (o) return;
    c.rest = [clamp(x, 20, W - 20), clamp(y, ledge + 10 * U, ledge + 30 * U)];
    return [c.rest[0], c.rest[1] - 14, "not plugged in to anything"];
  };
  const spots = [...outs, null]; // where a cable can go, for the inputs a keyboard uses
  const S = {
    extras: [
      ...cords.map((c, i) => ({
        name: `Cable from ${sig[i][0].toLowerCase()} to`,
        words: spots.map((o) => (o ? `the ${names[o.k].toLowerCase()}` : "nothing")),
        at: () => spots.indexOf(c.out),
        set: (v) => plugIn(c, spots[v]),
        where: () => [c.x, c.y, 46, 46],
      })),
      ...outs.map((o) => ({
        name: `Touch the ${names[o.k].toLowerCase()}`,
        tap: () => [o.x, shelf - 50 * U],
      })),
    ],
    hint: [outs[2].x, shelf - 125 * U],
    cs,
    wide,
    U,
    dark: true,
    outs,
    cords,
    step(dt) {
      T.t += dt;
      for (let i = 0; i < 4; i++) phase[i] += dt * rate(i);
      for (const o of outs) {
        let s = 0,
          n = 0;
        cords.forEach((c, i) => {
          if (c.out === o && !c.held) {
            s += wave(i);
            n++;
          }
        });
        o.live = lerp(o.live, n ? 1 : 0, 1 - Math.exp(-5 * dt));
        o.s = lerp(o.s, clamp(s, -1.4, 1.6), 1 - Math.exp(-13 * dt));
      }
      for (const c of cords) {
        const end = c.held || (c.out ? [c.out.x, c.out.y] : c.rest || null),
          L =
            (c.out || c.held
              ? hyp((end ? end[0] : c.x) - c.x, (end ? end[1] : 0) - c.y) * 1.13 + 24 * U
              : 120 * U) /
            (N - 1);
        for (const p of c.p) {
          const vx = (p.x - p.ox) * 0.965,
            vy = (p.y - p.oy) * 0.965;
          p.ox = p.x;
          p.oy = p.y;
          p.x += vx;
          p.y += vy + 700 * dt * dt;
        }
        for (let k = 0; k < 7; k++) {
          c.p[0].x = c.x;
          c.p[0].y = c.y;
          if (end) {
            c.p[N - 1].x = end[0];
            c.p[N - 1].y = end[1];
          }
          for (let i = 1; i < N; i++) {
            const a = c.p[i - 1],
              b = c.p[i],
              dx = b.x - a.x,
              dy = b.y - a.y,
              d = hyp(dx, dy) || 1,
              f = ((d - L) / d) * 0.5;
            a.x += dx * f;
            a.y += dy * f;
            b.x -= dx * f;
            b.y -= dy * f;
          }
        }
      }
    },
    // Drag a cable end to a jack, or tap the end and then tap where it should go.
    grab(x, y) {
      if (T.pick) {
        const c = T.pick;
        T.pick = null;
        c.held = [x, y];
        return { move: (X, Y) => (c.held = [X, Y]), up: () => drop(c, ...c.held) };
      }
      let b = null,
        d0 = 46;
      for (const c of cords) {
        const e = c.p[N - 1],
          d = hyp(e.x - x, e.y - y);
        if (d < d0) {
          d0 = d;
          b = c;
        }
      }
      if (!b) {
        const o = thing(x, y);
        if (o)
          return {
            say: [
              o.x,
              shelf - 120 * U,
              o.live > 0.5
                ? { moon: "wheee", duck: "quack", cat: "I'm long", plant: "ooh", lamp: "hello" }[o.k]
                : "not plugged in to anything",
            ],
          };
        return;
      }
      b.out = null;
      b.held = [x, y];
      b.rest = null;
      return {
        move: (X, Y) => (b.held = [X, Y]),
        up(tapped) {
          if (!tapped) return drop(b, ...b.held);
          T.pick = b;
          b.held = [x, y - 26 * U];
          return [x, y - 34 * U, "now tap where it goes"];
        },
      };
    },
    auto(r) {
      const c = cords[(r() * 4) | 0],
        o = outs[(r() * outs.length) | 0];
      if (c.held) return;
      plugIn(c, r() < 0.2 ? null : o);
    },
    draw(g, t, name) {
      g.fillStyle = vgrad(g, 0, ledge, P.bg0, P.bg1);
      g.fillRect(0, 0, W, ledge + 2);
      g.fillStyle = al(P.ink, 0.17);
      for (let y = 16 * U; y < ledge; y += 25 * U)
        for (let x = 14 * U; x < W; x += 25 * U) {
          g.beginPath();
          g.arc(x, y, 2.3 * U, 0, TAU);
          g.fill();
        }
      const tool = (x, y, k, ghost) =>
        at(g, x, y, 0.12, U, () => {
          const c = ghost ? al(P.hi, 0.35) : null;
          g.lineCap = "round";
          if (k === 0) {
            line(
              g,
              [
                [0, -20],
                [0, 44],
              ],
              11,
              c || P.l3,
            );
            g.strokeStyle = c || P.l3;
            g.lineWidth = 9;
            g.beginPath();
            g.arc(0, -33, 13, 2.1, 7.3);
            g.stroke();
          }
          if (k === 1) {
            box(g, -8, -44, 16, 42, 7, c || P.a);
            line(
              g,
              [
                [0, 0],
                [0, 44],
              ],
              5,
              c || P.l3,
            );
          }
          if (k === 2) {
            box(g, -4, -22, 9, 68, 3, c || P.b);
            box(g, -24, -40, 48, 20, 4, c || P.ink);
          }
          if (k === 3) {
            line(
              g,
              [
                [-7, 44],
                [5, -10],
                [-4, -38],
              ],
              8,
              c || P.c,
            );
            line(
              g,
              [
                [7, 44],
                [-5, -10],
                [4, -38],
              ],
              8,
              c || P.c,
            );
          }
        });
      if (wide && 124 * U + 50 < shelf - 125 * U) {
        const y = 62 * U + 42;
        tool(W * 0.62, y, 0);
        tool(W * 0.68, y, 1);
        tool(W * 0.75, y, 2, true);
        tape(g, P, "BORROWED", W * 0.752, y + 62 * U, 17 * U, { c: P.hi, rot: -0.06 });
        tool(W * 0.82, y, 3);
      } else if (!wide && H > 640) {
        const y = TOP + 34;
        tool(W * 0.17, y, 0);
        tool(W * 0.36, y, 1);
        tool(W * 0.55, y, 2, true);
        tape(g, P, "BORROWED", W * 0.56, y + 46, 13, { c: P.hi, rot: -0.06 });
        tool(W * 0.8, y + 6, 3);
      }
      name();
      box(g, W * 0.02, shelf + 5, W * 0.96, 48 * U, 4, al(P.ink, 0.25));
      box(g, W * 0.02, shelf, W * 0.96, 48 * U, 4, P.l2);
      g.fillStyle = mix(P.l2, P.hi, 0.35);
      g.fillRect(W * 0.02, shelf, W * 0.96, 6 * U);
      const cw = wide ? 1.04 : 1.14;
      for (const o of outs) THING[o.k](g, P, o.x, shelf, U * cw, o.s * o.live, o.live, t);
      for (const o of outs) {
        disc(g, o.x, o.y, 13 * U, P.l3);
        disc(g, o.x, o.y, 8 * U, P.ink);
      }
      desk(g, P, W, H, ledge, U);
      g.strokeStyle = al(P.ink, 0.13);
      g.lineWidth = 2;
      g.beginPath();
      for (let i = 1; i < 9; i++)
        for (let x = 0; x <= W + 30; x += 30) {
          const y = ledge + 20 * U + (i * (H - ledge)) / 9 + Math.sin(x * 0.008 + i) * 4;
          x ? g.lineTo(x, y) : g.moveTo(x, y);
        }
      g.stroke();
      if (wide) {
        at(g, W * 0.035, ledge + 4, 0, U, () => {
          box(g, -16, -40, 32, 42, 5, al(P.hi, 0.45));
          for (const [a, b] of [
            [-7, -8],
            [5, -6],
            [-1, -16],
            [8, -19],
            [-9, -22],
          ])
            disc(g, a, b, 4, P.l3);
          box(g, -18, -46, 36, 9, 3, P.a);
        });
      }
      drawPlates(g, P, cs, t);
      cs.forEach((c, i) => {
        const x = c.px,
          y = ledge + 28 * U;
        disc(g, x, y, 13 * U, P.l3);
        disc(g, x, y, 8 * U, P.ink);
        if (wide) {
          box(g, x + 24 * U, y - 15 * U, 78 * U, 30 * U, 5, P.ink);
          const p = [];
          for (let k = 0; k <= 30; k++)
            p.push([x + 29 * U + k * 2.25 * U, y - wave(i, (30 - k) * 0.05) * 7 * U]);
          line(g, p, 2 * U, sig[i][1]);
        }
      });
      for (const c of cords)
        cord(
          g,
          c.p.map((p) => [p.x + 2, p.y + 5]),
          7 * U,
          al(P.ink, 0.22),
        );
      for (const c of cords) {
        cord(
          g,
          c.p.map((p) => [p.x, p.y]),
          6 * U,
          c.c,
        );
        // a mark as well as a color, for eyes that can't tell the colors apart
        const j = cords.indexOf(c);
        if (j) {
          g.save();
          g.setLineDash([null, [9 * U, 9 * U], [1, 9 * U], [26 * U, 12 * U]][j]);
          cord(
            g,
            c.p.map((p) => [p.x, p.y]),
            (j === 3 ? 1.6 : 2.4) * U,
            al(P.ink, 0.75),
          );
          g.restore();
        }
        const e = c.p[N - 1],
          b = c.p[N - 3];
        disc(g, c.x, c.y, 8 * U, c.c);
        if (c.out && !c.held) disc(g, e.x, e.y, 9 * U, c.c);
        else {
          at(g, e.x, e.y, Math.atan2(e.y - b.y, e.x - b.x), U, () => {
            box(g, -14, -8, 20, 16, 4, c.c);
            box(g, 6, -3, 13, 6, 2, P.l3);
          });
          if (!c.held && c === cords.find((q) => !q.out && !q.held))
            tape(
              g,
              P,
              "NOT PLUGGED IN",
              clamp(e.x, 62 * U + 10, W - 74 * U - 6),
              e.y - 24 * U,
              Math.max(14, 16 * U),
              {
                c: P.hi,
                rot: 0.05,
              },
            );
        }
      }
      for (const o of outs)
        tape(
          g,
          P,
          names[o.k],
          o.x + (wide ? 48 : 0) * U,
          wide ? o.y : o.y + 31 * U,
          wide ? Math.max(14, 17 * U) : 16,
          {
            c: P.hi,
            max: wide ? 90 * U : 74,
          },
        );
    },
  };
  for (let i = 0; i < 60; i++) S.step(1 / 60);
  return S;
};
const THING = {
  // each takes a signal from about -1 to 1
  moon(g, P, x, y, U, s, l, t) {
    const w = { x: x - 52 * U, y: y - 158 * U, w: 104 * U, h: 128 * U };
    pane(
      g,
      P,
      w,
      U * 0.8,
      () => {
        night(g, P, w, U, t);
        const my = w.y + w.h * (0.5 - s * 0.3);
        line(
          g,
          [
            [x, w.y - 4],
            [x, my],
          ],
          2 * U,
          P.hi,
        );
        disc(g, x, my, 25 * U, "#f1efd9");
        disc(g, x + 9 * U, my + 8 * U, 6 * U, "#dcd8bb");
        disc(g, x - 10 * U, my - 7 * U, 4 * U, "#dcd8bb");
        disc(g, x - 5 * U, my + 11 * U, 3 * U, "#dcd8bb");
      },
      { open: true },
    );
  },
  duck(g, P, x, y, U, s) {
    const k = 1 + s * 0.42;
    g.save();
    g.translate(x, y);
    g.scale(1 + s * 0.24, k);
    g.translate(0, -25 * U);
    DUCK(g, P, 54 * U, { open: s > 0.35 });
    g.restore();
  },
  cat(g, P, x, y, U, s, l, t) {
    SIT(g, P, { x, y, r: 60 * U }, t, {
      long: l * (0.62 + s * 0.75),
      up: l > 0.4,
      wide: s > 0.6,
      look: [Math.sin(t * 0.6), 0],
    });
  },
  plant(g, P, x, y, U, s, l, t) {
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * (0.27 + s * 0.13) + Math.sin(t + i) * 0.03,
        L = (74 + s * 34 - Math.abs(i - 3) * 7) * U,
        ex = x + Math.cos(a) * L,
        ey = y - 40 * U + Math.sin(a) * L;
      g.fillStyle = i % 2 ? "#2f8a5a" : "#1f6b4a";
      g.beginPath();
      g.moveTo(x - 5 * U, y - 38 * U);
      g.quadraticCurveTo(x + Math.cos(a - 0.35) * L * 0.6, y - 40 * U + Math.sin(a - 0.35) * L * 0.6, ex, ey);
      g.quadraticCurveTo(
        x + Math.cos(a + 0.35) * L * 0.6,
        y - 40 * U + Math.sin(a + 0.35) * L * 0.6,
        x + 5 * U,
        y - 38 * U,
      );
      g.fill();
      if (i === 3 && s > 0)
        for (let k = 0; k < 6; k++)
          disc(
            g,
            ex + Math.cos((k * TAU) / 6 + t) * 9 * U * s,
            ey + Math.sin((k * TAU) / 6 + t) * 9 * U * s,
            7 * U * s,
            k === 5 ? P.b : P.a,
          );
    }
    g.fillStyle = P.a;
    g.beginPath();
    g.moveTo(x - 26 * U, y - 42 * U);
    g.lineTo(x + 26 * U, y - 42 * U);
    g.lineTo(x + 19 * U, y);
    g.lineTo(x - 19 * U, y);
    g.fill();
    box(g, x - 29 * U, y - 46 * U, 58 * U, 11 * U, 3, mix(P.a, P.hi, 0.2));
    for (const e of [-1, 1]) disc(g, x + e * 7 * U, y - 21 * U, 2.6 * U, P.ink);
    g.strokeStyle = P.ink;
    g.lineWidth = 2 * U;
    g.beginPath();
    g.arc(x, y - 17 * U, 5 * U, 0.2, Math.PI - 0.2);
    g.stroke();
  },
  lamp(g, P, x, y, U, s, l, t) {
    const hop = Math.max(0, s) * 16 * U,
      by = y - hop,
      a = -1.9 + s * 0.35,
      e = [x + Math.cos(a) * 62 * U, by - 8 * U + Math.sin(a) * 62 * U],
      b = -0.75 - s * 0.4,
      h = [e[0] + Math.cos(b) * 62 * U, e[1] + Math.sin(b) * 62 * U];
    box(g, x - 28 * U, by - 11 * U, 56 * U, 11 * U, 5, P.ink);
    line(g, [[x, by - 8 * U], e, h], 6 * U, P.ink);
    disc(g, e[0], e[1], 7 * U, P.a);
    at(g, h[0], h[1], 0.75 + s * 0.45, U, () => {
      if (l > 0.2) {
        g.fillStyle = al("#ffe59a", 0.34 * l * (0.6 + 0.4 * s));
        g.beginPath();
        g.moveTo(-20, 18);
        g.lineTo(20, 18);
        g.lineTo(62, 130);
        g.lineTo(-62, 130);
        g.fill();
      }
      oval(g, 0, 16, 13, 10, s > -0.2 && l > 0.3 ? "#fff2bd" : P.l3);
      g.fillStyle = P.a;
      g.beginPath();
      g.moveTo(-10, -16);
      g.lineTo(10, -16);
      g.lineTo(30, 16);
      g.lineTo(-30, 16);
      g.fill();
    });
  },
};
