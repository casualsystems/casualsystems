// Every desk, at every size worth worrying about, played with for a while on a stand-in canvas that
// refuses numbers which aren't numbers. No browser needed.
import { describe, expect, it } from "vitest";
import { DESKS, deskFrom, pickDesk } from "../../src/lib/desks";
import { DESK_ICONS } from "../../src/lib/icons";
import { nameSpot, nameTape, PAL, stepCtl } from "../../src/scripts/kit.js";
import { gears } from "../../src/scripts/desks/gears.js";
import { pals } from "../../src/scripts/desks/pals.js";
import { patch } from "../../src/scripts/desks/patch.js";
import { scenery } from "../../src/scripts/desks/scenery.js";
import { toast } from "../../src/scripts/desks/toast.js";
import { weather } from "../../src/scripts/desks/weather.js";
import { paper } from "./paper";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const MAKE: Record<string, (w: number, h: number) => Any> = { weather, patch, gears, toast, pals, scenery };
// The page never lays a desk out narrower than 320 or shorter than 300, nor wider than 2.1 times its height.
const SIZES = [
  [320, 300],
  [320, 540],
  [375, 300],
  [320, 568],
  [390, 500],
  [390, 700],
  [568, 320],
  [844, 390],
  [1000, 660],
  [1500, 860],
  [1806, 860],
];

describe("choosing a desk", () => {
  it("takes a name or a number from ?desk=, then from #", () => {
    expect(pickDesk("?desk=toast", "")).toBe("toast");
    expect(pickDesk("?desk=TOAST&x=1", "#gears")).toBe("toast");
    expect(pickDesk("?desk=3", "")).toBe("gears");
    expect(pickDesk("", "#pals")).toBe("pals");
  });
  it("falls back to a random desk for anything else, and can reach all six", () => {
    for (const bad of ["", "?desk=", "?desk=0", "?desk=7", "?desk=1e0", "?desk=__proto__", "?desk=<b>"])
      expect(pickDesk(bad, "", () => 0)).toBe("weather");
    const got = DESKS.map((_, i) => pickDesk("", "", () => (i + 0.5) / 6));
    expect(got).toEqual(DESKS.map((d) => d.id));
    expect(pickDesk("", "", () => 1)).toBe("scenery");
    expect(deskFrom(null)).toBeNull();
  });
  it("has an icon and a drawing for each", () => {
    expect(Object.keys(DESK_ICONS)).toEqual(DESKS.map((d) => d.id));
    expect(Object.keys(MAKE).sort()).toEqual(DESKS.map((d) => d.id as string).sort());
  });
});

describe.each(DESKS.map((d) => d.id))("%s", (id) => {
  it.each(SIZES)("runs at %i by %i", (W, H) => {
    const { ctx, log } = paper();
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const S = MAKE[id](W, H);
    for (const c of S.cs) {
      expect(c.x > 0 && c.x < W && c.y > 0 && c.y < H, `${c.label ?? c.k} is on screen`).toBe(true);
      expect(c.y, `${c.label ?? c.k} is below the icon row`).toBeGreaterThan(50);
    }
    for (let i = 0; i < 900; i++) {
      if (i % 45 === 0) {
        const c = S.cs[Math.floor(rnd() * S.cs.length)];
        if (c.k === "button") c.press = 1;
        else if (c.k === "crank") c.w2 = 9;
        else if (c.k !== "gauge") c.v = c.n ? Math.floor(rnd() * c.n) / (c.n - 1) : rnd();
        S.auto?.(rnd);
        S.look?.(rnd() * W, rnd() * H);
        const held = S.grab?.(rnd() * W, rnd() * H);
        held?.move?.(rnd() * W, rnd() * H);
        held?.up?.();
        if (!held) S.tap?.(rnd() * W, rnd() * H);
      }
      for (const c of S.cs) stepCtl(c, 1 / 60);
      S.step(1 / 60);
      if (i % 30 === 0) S.draw(ctx, i / 60, () => nameTape(ctx, PAL, nameSpot(W, H)));
    }
    expect(log.calls).toBeGreaterThan(1000);
    expect(log.saves).toBe(0);
    for (const e of S.extras) {
      expect(e.name).toBeTruthy();
      if (e.words) for (let v = 0; v < e.words.length; v++) (e.set(v), expect(e.at()).toBe(v));
    }
    for (const c of S.cs)
      if (c.k !== "gauge") expect(c.name || c.label, "every control has a name").toBeTruthy();
  });
});

describe("the toaster and the moon", () => {
  it("never have a face, not even borrowed from the toast", () => {
    // TOAST draws a smile with an arc from 0.3; a slice on the moon or against the toaster must not.
    const S = toast(390, 700);
    let stuck = 0;
    for (let i = 0; i < 60 * 240; i++) {
      if (i % 300 === 0) {
        S.cs[1].v = 0.5 + ((i / 300) % 6) / 10;
        S.cs[2].v = 0.45 + ((i / 300) % 5) / 10;
        S.cs[6].press = 1;
      }
      for (const c of S.cs) stepCtl(c, 1 / 60);
      S.step(1 / 60);
      if (i % 60) continue;
      const smiles: number[][] = [];
      let m = [1, 0, 0, 1, 0, 0];
      const stack: number[][] = [];
      const { ctx } = paper();
      ctx.save = () => stack.push([...m]);
      ctx.restore = () => (m = stack.pop()!);
      ctx.translate = (x: number, y: number) =>
        (m = [m[0], m[1], m[2], m[3], m[4] + m[0] * x + m[2] * y, m[5] + m[1] * x + m[3] * y]);
      ctx.rotate = (a: number) => {
        const [c, s] = [Math.cos(a), Math.sin(a)];
        m = [m[0] * c + m[2] * s, m[1] * c + m[3] * s, m[2] * c - m[0] * s, m[3] * c - m[1] * s, m[4], m[5]];
      };
      ctx.scale = (x: number, y: number) => (m = [m[0] * x, m[1] * x, m[2] * y, m[3] * y, m[4], m[5]]);
      ctx.arc = (_x: number, _y: number, _r: number, from: number) =>
        from === 0.3 && smiles.push([m[4], m[5]]);
      S.draw(ctx, i / 60, () => {});
      const { moon, pad, land } = S.places;
      stuck += land.filter((l: Any) => l.moon).length;
      for (const [x, y] of smiles) {
        expect(Math.hypot(x - moon[0], y - moon[1])).toBeGreaterThan(moon[2]);
        expect(Math.hypot(x - pad[0], y - pad[1] + 25)).toBeGreaterThan(45);
      }
    }
    expect(stuck, "some toast reached the moon, or this proves nothing").toBeGreaterThan(0);
  });
});
