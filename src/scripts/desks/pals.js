// Control panel pals: every machine has a face, and the dials are the face.
import { al, box, disc, glow, line, mix, oval, TAU } from "../core.js";
import {
  cord,
  ctl,
  desk,
  drawCtl,
  LOAF,
  night,
  PAL,
  pane,
  plug,
  screw,
  size,
  tape,
  TOP,
  wall,
} from "../kit.js";

export const pals = (W, H) => {
  const P = PAL,
    wide = W > H * 1.15,
    U = size(W, H),
    T = { t: 0, sing: 1.5, who: 0, look: null, idle: 0 },
    ledge = H * (wide ? 0.86 : 0.88);
  const spec = wide
    ? [
        [0.12, 0, 150, 260, P.a, "gauge", "knob", "grill", "bulb"],
        [0.3, 0, 190, 180, P.l3, "reel", "fader", "flips", "cat"],
        [0.48, 0, 130, 300, P.c, "gauge", "lever", "scope", "dish"],
        [0.66, 0, 200, 210, P.b, "bulb", "knob", "slot", "wires"],
        [0.86, 0, 170, 270, P.l2, "gauge", "fader", "grill", "horn"],
      ]
    : [
        [0.26, 1, 150, 180, P.a, "gauge", "knob", "grill", "bulb"],
        [0.73, 1, 164, 170, P.l3, "reel", "fader", "flips", "cat"],
        [0.24, 0, 140, 196, P.c, "gauge", "lever", "scope", ""],
        [0.72, 0, 176, 186, P.b, "bulb", "knob", "slot", "wires"],
      ];
  const row = wide ? 0 : (ledge - TOP - 14) * 0.47,
    fit = wide ? Math.min(1.2, (ledge - 110) / 340) : Math.min(W / 390, (ledge - TOP - 14) / 470);
  const cs = [],
    pals = spec.map(([x, up, mw, mh, c, eyes, nose, mouth, top], i) => {
      const p = {
        x: W * x,
        base: ledge - (up ? row + 22 * U : 0),
        w: mw * fit,
        h: mh * fit,
        c,
        eyes,
        mouth,
        top,
        i,
        sing: 0,
        sq: 0,
        sv: 0,
        shock: 0,
        tilt: 0,
      };
      p.nose = ctl(nose, "", [0.7, 0.5, 0.6, 0.35, 0.8][i], {
        free: true,
        name: `The ${["red", "cream", "blue", "yellow", "green"][i]} machine's nose`,
        col: [P.b, P.a, P.b, P.a, P.b][i],
        say: [
          "that tickles",
          "careful, that's load-bearing",
          "this is my nose",
          "I came with the desk",
          "honk",
        ][i],
        pal: p,
      });
      cs.push(p.nose);
      return p;
    });
  const S = {
    extras: pals.map((p, i) => ({
      name: `Poke the ${["red", "cream", "blue", "yellow", "green"][i]} machine`,
      tap: () => [p.x + p.w * 0.36, p.base - p.h * 0.3],
    })),
    hint: [pals[1].x, pals[1].base - pals[1].h - 40 * fit],
    cs,
    wide,
    U,
    look(x, y) {
      T.look = [x, y];
      T.idle = 3;
    },
    step(dt) {
      T.t += dt;
      T.idle -= dt;
      T.sing -= dt;
      if (T.sing < 0) {
        const p = pals[T.who % pals.length];
        p.sing = 1.1;
        T.who++;
        T.sing = T.who % pals.length ? 0.55 : 5;
      }
      for (const p of pals) {
        p.sing = Math.max(0, p.sing - dt);
        p.shock = Math.max(0, p.shock - dt);
        p.sv += ((p.sing ? Math.sin(p.sing * 9) * 0.05 : 0) - p.sq) * 160 * dt;
        p.sv *= Math.exp(-7 * dt);
        p.sq += p.sv * dt;
        const n = p.nose,
          fx = p.x,
          k = 1 + p.sq;
        n.r = p.w * (n.k === "fader" ? 0.16 : n.k === "lever" ? 0.2 : 0.165);
        n.x = fx;
        n.y = p.base - p.h * 0.49 * k;
      }
    },
    tap(x, y) {
      const p = [...pals]
        .reverse()
        .find((q) => Math.abs(x - q.x) < q.w / 2 && y < q.base && y > q.base - q.h);
      if (p) {
        p.sv = -2.4;
        p.shock = 1.1;
        p.sing = 0.9;
        return [
          p.x,
          p.base - p.h,
          [
            "what does this do",
            "ooh",
            "one screw left over",
            "not plugged in to anything",
            "I used to be a radio",
          ][p.i],
        ];
      }
    },
    auto(r) {
      const p = pals[(r() * pals.length) | 0];
      p.nose.v = r();
    },
    draw(g, t, name) {
      wall(g, P, W, ledge, U);
      const w = wide
        ? { x: W * 0.36, y: 88, w: W * 0.5, h: ledge * 0.5 }
        : { x: W * 0.12, y: TOP + 4, w: W * 0.76, h: ledge * 0.4 };
      pane(g, P, w, U, () => {
        night(g, P, w, U, t);
        const mx = w.x + w.w * 0.62,
          my = w.y + w.h * 0.34,
          r = w.h * 0.17;
        glow(g, mx, my, r * 2.4, "#fff6d8", 0.3);
        disc(g, mx, my, r, "#f1efd9");
        disc(g, mx + r * 0.4, my + r * 0.4, r * 0.2, "#dcd8bb");
      });
      name();
      const lk =
        T.idle > 0 && T.look
          ? T.look
          : pals[(T.who + pals.length - 1) % pals.length] && [
              pals[(T.who + pals.length - 1) % pals.length].x,
              ledge - 160 * U,
            ];
      desk(g, P, W, H, ledge, U, "#a9683c");
      if (!wide) {
        const y = ledge - row - 22 * U;
        box(g, 8, y + 5, W - 16, 14 * U, 3, al(P.ink, 0.3));
        box(g, 8, y, W - 16, 14 * U, 3, "#a9683c");
      }
      cord(
        g,
        [
          [W * 0.06, H - 8],
          [W * 0.3, H + 4],
          [W * 0.45, H - 26 * U],
        ],
        5 * U,
        P.a,
      );
      plug(g, P, W * 0.45 + 12 * U, H - 28 * U, -0.3, U * 1.1);
      tape(g, P, "NOT PLUGGED IN", W * (wide ? 0.58 : 0.72), H - 24 * U, Math.max(16, 19 * U), {
        c: P.hi,
        rot: 0.03,
      });
      for (const p of pals) PAL_FACE(g, P, p, t, lk, U);
    },
  };
  S.step(0.01);
  return S;
};
const PAL_FACE = (g, P, p, t, lk, U) => {
  const k = 1 + p.sq,
    w = p.w,
    h = p.h,
    d = mix(p.c, P.ink, 0.25),
    mood = p.nose.s,
    eo = w * 0.225,
    ey = -h * 0.72 * k,
    er = w * 0.165,
    blink = Math.sin(t * 0.9 + p.i * 2.3) > 0.975 && !p.shock;
  oval(g, p.x, p.base + 2, w * 0.58, 8 * U, al(P.ink, 0.35));
  g.save();
  g.translate(p.x, p.base);
  g.scale(1 - p.sq * 0.5, 1);
  if (p.top === "bulb") {
    box(g, -w * 0.1, -h * k - 14 * U, w * 0.2, 18 * U, 3, P.ink);
    disc(g, 0, -h * k - 25 * U, 17 * U, p.sing ? "#fff2bd" : al(P.hi, 0.55));
    if (p.sing) disc(g, 0, -h * k - 25 * U, 32 * U, al("#fff2bd", 0.3));
  }
  if (p.top === "dish") {
    line(
      g,
      [
        [0, -h * k],
        [0, -h * k - 28 * U],
      ],
      6 * U,
      P.ink,
    );
    g.save();
    g.translate(0, -h * k - 30 * U);
    g.rotate(-0.6 + Math.sin(t * 0.7) * 0.5);
    g.fillStyle = P.hi;
    g.beginPath();
    g.arc(0, 0, 30 * U, 0, Math.PI);
    g.fill();
    line(
      g,
      [
        [0, 2],
        [0, -18 * U],
      ],
      4 * U,
      P.a,
    );
    disc(g, 0, -20 * U, 6 * U, P.a);
    g.restore();
  }
  if (p.top === "wires")
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * w * 0.13,
        s = Math.sin(t * 2 + i) * 5 * U;
      cord(
        g,
        [
          [x, -h * k + 4],
          [x + (i - 2.5) * 7 * U + s, -h * k - 32 * U],
          [x + (i - 2.5) * 16 * U + s, -h * k - 14 * U],
        ],
        5 * U,
        [P.a, P.c, P.hi][i % 3],
      );
    }
  if (p.top === "horn") {
    g.fillStyle = P.a;
    g.beginPath();
    g.moveTo(-8 * U, -h * k);
    g.quadraticCurveTo(-4 * U, -h * k - 40 * U, -46 * U, -h * k - 62 * U);
    g.lineTo(-20 * U, -h * k - 84 * U);
    g.quadraticCurveTo(12 * U, -h * k - 46 * U, 10 * U, -h * k);
    g.fill();
    oval(g, -33 * U, -h * k - 73 * U, 19 * U, 9 * U, P.ink, -0.7);
  }
  if (p.top === "cat") LOAF(g, P, { x: w * 0.02, y: -h * k + 2, r: w * 0.3 }, t, { up: p.shock > 0 });
  for (const e of [-1, 1]) box(g, e * w * 0.3 - 9 * U, -7 * U, 18 * U, 9 * U, 3, P.ink);
  box(g, -w / 2 + w * 0.045, -h * k + 6 * U, w, h * k - 9 * U, w * 0.09, d);
  box(g, -w / 2, -h * k, w, h * k - 6 * U, w * 0.09, p.c);
  box(g, -w * 0.43, -h * k * 0.955, w * 0.86, h * k * 0.89, w * 0.06, mix(p.c, P.hi, 0.22));
  for (const a of [-1, 1])
    for (const b of [0.93, 0.1])
      if (!(p.i === 1 && a > 0 && b < 0.5)) screw(g, P, a * w * 0.38, -h * k * b, w * 0.024, p.i + a);
  for (const e of [-1, 1]) {
    // eyes
    const x = e * eo,
      a = Math.atan2(lk[1] - (p.base + ey), lk[0] - (p.x + x)),
      big = p.shock ? 1.22 : 1,
      r = er * big;
    if (p.eyes === "bulb") {
      disc(g, x, ey, r * 1.1, P.ink);
      disc(g, x, ey, r * 0.92, blink ? mix(p.c, P.ink, 0.35) : "#fff2bd");
      if (!blink) disc(g, x + Math.cos(a) * r * 0.42, ey + Math.sin(a) * r * 0.42, r * 0.36, P.ink);
    } else if (p.eyes === "reel") {
      disc(g, x, ey, r * 1.12, P.ink);
      disc(g, x, ey, r * 0.94, P.hi);
      g.save();
      g.translate(x + Math.cos(a) * r * 0.2, ey + Math.sin(a) * r * 0.2);
      g.rotate(t * (p.sing ? 6 : 0.8) * e);
      for (let i = 0; i < 3; i++) {
        g.rotate(TAU / 3);
        box(g, -r * 0.1, r * 0.2, r * 0.2, r * 0.42, 2, P.ink);
      }
      disc(g, 0, 0, r * 0.26, P.a);
      g.restore();
      if (blink) {
        disc(g, x, ey, r * 1.12, mix(p.c, P.ink, 0.35));
      }
    } else {
      disc(g, x, ey, r * 1.12, P.ink);
      disc(g, x, ey, r * 0.97, P.hi);
      g.lineWidth = r * 0.13;
      g.lineCap = "butt";
      g.strokeStyle = P.c;
      g.beginPath();
      g.arc(x, ey, r * 0.78, Math.PI * 0.9, Math.PI * 1.7);
      g.stroke();
      g.strokeStyle = P.a;
      g.beginPath();
      g.arc(x, ey, r * 0.78, Math.PI * 1.76, Math.PI * 2.1);
      g.stroke();
      line(
        g,
        [
          [x - Math.cos(a) * r * 0.2, ey - Math.sin(a) * r * 0.2],
          [x + Math.cos(a) * r * 0.66, ey + Math.sin(a) * r * 0.66],
        ],
        r * 0.13,
        P.ink,
      );
      disc(g, x, ey, r * 0.24, P.ink);
      if (blink) {
        g.fillStyle = mix(p.c, P.ink, 0.3);
        g.beginPath();
        g.arc(x, ey, r * 1.12, 0, TAU);
        g.fill();
        line(
          g,
          [
            [x - r * 0.7, ey],
            [x + r * 0.7, ey],
          ],
          r * 0.12,
          P.ink,
        );
      }
    }
    line(
      g,
      [
        [
          x - r * 0.75,
          Math.max(-h * k + 9 * U, ey - r * (1.42 + (p.shock ? 0.35 : 0) + (mood - 0.5) * 0.5 * e)),
        ],
        [
          x + r * 0.75,
          Math.max(-h * k + 9 * U, ey - r * (1.42 + (p.shock ? 0.35 : 0) - (mood - 0.5) * 0.5 * e)),
        ],
      ],
      w * 0.035,
      P.ink,
    ); // brows
  }
  const my = -h * 0.2 * k,
    mw = w * 0.32,
    o = p.sing > 0 ? 0.35 + 0.65 * Math.abs(Math.sin(p.sing * 11)) : p.shock ? 0.6 : 0,
    cv = (mood - 0.35) * h * 0.09; // mouth: the nose sets the mood
  if (p.mouth === "flips") {
    box(g, -mw, my - h * 0.07, mw * 2, h * 0.14, 6, P.ink);
    for (let i = 0; i < 5; i++) {
      const x = -mw * 0.76 + i * mw * 0.38,
        u = Math.sin((i / 4) * Math.PI) * cv * 0.7,
        f = o ? Math.sin(t * 20 + i * 2) * h * 0.03 : 0;
      box(g, x - mw * 0.13, my - h * 0.042 + u + f, mw * 0.26, h * 0.08, 3, P.hi);
    }
  } else if (p.mouth === "scope") {
    box(g, -mw, my - h * 0.075, mw * 2, h * 0.15, 8, P.ink);
    const q = [];
    for (let i = 0; i <= 26; i++) {
      const u = (i / 26) * 2 - 1;
      q.push([
        u * mw * 0.86,
        my + (1 - u * u) * cv * 0.8 - cv * 0.25 + Math.sin(i * 1.3 + t * 18) * o * h * 0.045,
      ]);
    }
    line(g, q, w * 0.03, P.c);
  } else if (p.mouth === "slot") {
    g.fillStyle = P.ink;
    g.beginPath();
    g.moveTo(-mw, my - cv * 0.5);
    g.quadraticCurveTo(0, my + cv * 1.3 - o * h * 0.05, mw, my - cv * 0.5);
    g.quadraticCurveTo(0, my + cv * 1.3 + h * (0.05 + o * 0.15), -mw, my - cv * 0.5);
    g.fill();
    if (!o) {
      g.save();
      g.translate(mw * 0.35, my + cv * 0.4);
      g.rotate(0.12);
      box(g, -mw * 0.3, 0, mw * 0.6, h * 0.15, 2, P.hi);
      for (let i = 0; i < 3; i++)
        box(g, -mw * 0.2, h * (0.05 + i * 0.03), mw * (0.38 - i * 0.07), 2, 1, al(P.ink, 0.5));
      g.restore();
    }
  } else {
    const R2 = mw * (0.62 + o * 0.22);
    g.save();
    g.beginPath();
    g.ellipse(0, my, mw * (1 - o * 0.25), h * (0.05 + o * 0.07) + Math.abs(cv) * 0.35, 0, 0, TAU);
    g.fillStyle = P.ink;
    g.fill();
    g.clip();
    g.fillStyle = mix(P.ink, P.hi, 0.3);
    for (let i = -6; i < 7; i++) g.fillRect(i * mw * 0.17 - 1.5, my - R2, 3, R2 * 2);
    g.restore();
    g.strokeStyle = P.ink;
    g.lineWidth = w * 0.025;
    for (const e of [-1, 1]) {
      g.beginPath();
      g.moveTo(e * mw, my);
      g.quadraticCurveTo(e * mw * 1.14, my, e * mw * 1.14, my - cv * 0.9);
      g.stroke();
    }
  }
  g.restore();
  drawCtl(g, P, p.nose, t);
  if (p.sing > 0)
    for (let i = 0; i < 2; i++) {
      const q = 1 - ((p.sing * 0.9 + i * 0.5) % 1),
        x = p.x + w * (0.42 + q * 0.2) + Math.sin(q * 7) * 6,
        y = p.base - h * 0.85 - q * 70 * U,
        c = [P.a, P.b, P.c][(p.i + i) % 3];
      g.globalAlpha = Math.sin(q * Math.PI);
      oval(g, x, y, 7 * U, 5.4 * U, P.hi, -0.3);
      line(
        g,
        [
          [x + 6 * U, y - 1],
          [x + 6 * U, y - 24 * U],
          [x + 15 * U, y - 18 * U],
        ],
        3 * U,
        P.hi,
      );
      g.globalAlpha = 1;
    }
};
