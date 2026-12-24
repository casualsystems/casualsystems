// The built page, run in jsdom with a stand-in canvas: clicks, fingers, keys, sizes and faults.
// `npm test` builds dist/ first. jsdom has no layout, so the test says how big the window is.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { JSDOM, VirtualConsole } from "jsdom";
import { afterEach, describe, expect, it } from "vitest";
import { DESKS } from "../../src/lib/desks";
import { SITE } from "../../src/lib/site";
import { paper } from "./paper";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const dist = new URL("../../dist/", import.meta.url);
if (!existsSync(new URL("index.html", dist))) throw new Error("no dist/: run npm run build first");
const html = readFileSync(new URL("index.html", dist), "utf8").replace(/<script.*?<\/script>/gs, "");
const bundle = readdirSync(new URL("_astro/", dist))
  .filter((f) => f.endsWith(".js"))
  .map((f) => readFileSync(new URL(`_astro/${f}`, dist), "utf8"))
  .join("\n");

let open: Any[] = [];
afterEach(() => {
  open.forEach((w) => w.close());
  open = [];
});

function visit(
  search = "",
  { w = 390, h = 700, reduce = false, canvas = true, before = (_: Any) => {} } = {},
) {
  const errors: string[] = [];
  const quiet = new VirtualConsole();
  quiet.on("jsdomError", (e: Error) => errors.push(e.message));
  quiet.on("error", (e: unknown) => errors.push(String(e)));
  let now = 0;
  let frames: ((t: number) => void)[] = [];
  let resize = () => {};
  const size = { w, h };
  const { ctx, log } = paper();
  const dom = new JSDOM(html, {
    url: `https://desk.example/${search}`,
    runScripts: "outside-only",
    pretendToBeVisual: true,
    virtualConsole: quiet,
    beforeParse(win: Any) {
      win.performance.now = () => now;
      win.requestAnimationFrame = (f: Any) => frames.push(f);
      win.matchMedia = () => ({ matches: reduce, addEventListener() {} });
      win.ResizeObserver = class {
        constructor(f: Any) {
          resize = f;
        }
        observe() {}
      };
      win.document.fonts = { load: async () => {} };
      win.HTMLCanvasElement.prototype.getContext = () => (canvas ? ctx : null);
      win.HTMLCanvasElement.prototype.setPointerCapture = () => {};
      win.Element.prototype.getBoundingClientRect = () => ({
        width: size.w,
        height: size.h,
        left: 0,
        top: 0,
      });
      before(win);
    },
  });
  const win: Any = dom.window;
  const doc = win.document;
  open.push(win);
  win.eval(`(()=>{${bundle}\n})()`);
  const page = {
    win,
    doc,
    log,
    ctx,
    errors,
    size,
    resize: () => resize(),
    pending: () => frames.length,
    /** Let n sixtieths of a second go by. */
    run(n: number) {
      for (let i = 0; i < n; i++) {
        now += 1000 / 60;
        const due = frames;
        frames = [];
        due.forEach((f) => f(now));
      }
    },
    desk: () => doc.documentElement.dataset.desk,
    chosen: () => [...doc.querySelectorAll("[aria-current]")].map((a: Any) => a.dataset.desk),
    click(el: Any, init = {}) {
      const e = new win.MouseEvent("click", { bubbles: true, cancelable: true, ...init });
      el.dispatchEvent(e);
      return e;
    },
    finger(type: string, x: number, y: number, id = 1) {
      const e = new win.MouseEvent(type, { clientX: x, clientY: y, bubbles: true });
      e.pointerId = id;
      doc.getElementById("view").dispatchEvent(e);
    },
    input: (name: string) => doc.querySelector(`#controls [aria-label="${name}"]`),
    slide(name: string, value: number) {
      const el = page.input(name);
      el.value = String(value);
      el.dispatchEvent(new win.Event("input"));
      return el;
    },
  };
  page.run(3);
  return page;
}

describe("the icon row", () => {
  it("leaves the two links off the site alone", () => {
    const p = visit("?desk=toast");
    const off = [...p.doc.querySelectorAll("#icons .off")] as Any[];
    expect(off.map((a) => a.getAttribute("href"))).toEqual([SITE.github, SITE.forge]);
    for (const a of off) {
      let stopped = false;
      p.win.addEventListener(
        "click",
        (e: Any) => {
          stopped = e.defaultPrevented;
          e.preventDefault(); // jsdom can't navigate
        },
        { once: true },
      );
      p.click(a.querySelector("svg"));
      expect(stopped, a.title).toBe(false);
    }
  });
  it("switches to every desk, says so, and puts it in the address", async () => {
    const p = visit("?desk=scenery");
    for (const d of DESKS) {
      const e = p.click(p.doc.querySelector(`#icons [data-desk=${d.id}] svg`));
      expect(e.defaultPrevented).toBe(true);
      expect([p.desk(), ...p.chosen()]).toEqual([d.id, d.id]);
      expect(p.win.location.search).toBe(`?desk=${d.id}`);
      expect(p.doc.title).toBe(`${d.name} · ${SITE.title}`);
      await new Promise((r) => setTimeout(r, 60));
      expect(p.doc.getElementById("live").textContent).toBe(d.name);
      p.run(30);
      expect(p.pending()).toBe(1); // one clock, however many desks have been and gone
    }
    expect(p.errors).toEqual([]);
  });
  it("gives a random desk an address when its own icon is pressed", () => {
    const p = visit();
    p.click(p.doc.querySelector(`#icons [data-desk=${p.desk()}]`));
    expect(p.win.location.search).toBe(`?desk=${p.desk()}`);
  });
  it("follows a # typed into the address, and tidies it", () => {
    const p = visit("?desk=weather");
    p.win.location.hash = "#toast";
    p.win.dispatchEvent(new p.win.Event("hashchange"));
    expect([p.desk(), p.win.location.search, p.win.location.hash]).toEqual(["toast", "?desk=toast", ""]);
  });
  it("leaves clicks that ask for a new tab alone", () => {
    const p = visit("?desk=toast");
    p.win.addEventListener("click", (e: Any) => e.preventDefault());
    p.click(p.doc.querySelector("[data-desk=pals]"), { metaKey: true });
    expect(p.desk()).toBe("toast");
  });
});

describe("stopping", () => {
  it("stops for the button and starts again", () => {
    const p = visit("?desk=weather");
    const b = p.doc.getElementById("still");
    p.run(400);
    expect(b.getAttribute("aria-label")).toBe("Pause the desk");
    p.click(b);
    p.run(400);
    expect(p.pending()).toBe(0);
    expect(b.getAttribute("aria-label")).toBe("Play the desk");
    p.click(b);
    p.run(5);
    expect(p.pending()).toBe(1);
  });
  it("starts still when less motion is asked for, and answers a touch for three seconds", () => {
    const p = visit("?desk=gears", { reduce: true });
    p.run(10);
    expect(p.pending()).toBe(0);
    p.finger("pointerdown", 60, 560);
    p.finger("pointerup", 60, 560);
    p.run(60);
    expect(p.pending()).toBe(1);
    p.run(190);
    expect(p.pending()).toBe(0);
    p.finger("pointerdown", 200, 60); // bare wall
    p.finger("pointerup", 200, 60);
    p.run(5);
    expect(p.pending()).toBe(0);
  });
});

describe("hands", () => {
  it("follows one finger at a time", () => {
    const p = visit("?desk=weather", { w: 1000, h: 660 });
    const wind = () => Number(p.input("Wind").value);
    const at = p.input("Wind").style;
    const [x, y] = [parseFloat(at.left) + parseFloat(at.width) / 2, parseFloat(at.top) + 60];
    p.finger("pointerdown", x, y);
    p.finger("pointermove", x, y - 20);
    p.run(60);
    const held = wind();
    p.finger("pointermove", x, y - 200, 2);
    p.finger("pointerup", x, y - 200, 2);
    p.run(60);
    expect(wind()).toBe(held);
    p.finger("pointermove", x, y - 200);
    p.run(60);
    expect(wind()).toBe(100);
  });
  it("moves a cable with two taps, no dragging needed", () => {
    const p = visit("?desk=patch", { w: 1000, h: 660 });
    p.run(60);
    const cable = p.input("Cable from nope to");
    expect(cable.getAttribute("aria-valuetext")).toBe("nothing");
    p.finger("pointerdown", 930, 432);
    p.finger("pointerup", 930, 432);
    p.finger("pointerdown", 500, 280); // the cat
    p.finger("pointerup", 500, 280);
    p.run(60);
    expect(cable.getAttribute("aria-valuetext")).toBe("the cat");
  });
});

describe("keys and screen readers", () => {
  it.each(DESKS.map((d) => d.id))("%s has a named input for everything a finger can do", (id) => {
    const p = visit(`?desk=${id}`);
    const all = [...p.doc.querySelectorAll("#controls > *")] as Any[];
    expect(all.length).toBeGreaterThan(5);
    expect(new Set(all.map((e) => e.getAttribute("aria-label"))).size).toBe(all.length);
    for (const e of all) {
      expect(e.getAttribute("aria-label")).toMatch(/\w{3}/);
      if (e.type === "range") {
        for (const v of [e.min, e.max]) {
          e.value = v;
          e.dispatchEvent(new p.win.Event("input"));
          expect(e.getAttribute("aria-valuetext")).toMatch(/\w/);
        }
      } else p.click(e);
      p.run(4);
    }
    p.run(120);
    expect(p.errors).toEqual([]);
    expect(p.doc.getElementById("view").getAttribute("aria-label")).toBe(
      DESKS.find((d) => d.id === id)!.about,
    );
  });
  it("says what a dial points at, not a percentage", () => {
    const p = visit("?desk=weather");
    expect(p.slide("What is falling", 4).getAttribute("aria-valuetext")).toBe("socks");
    expect(p.slide("Wind", 100).getAttribute("aria-valuetext")).toBe("100 percent");
  });
});

describe("when things go wrong", () => {
  it("shows words, not a blank page, without a canvas", () => {
    const p = visit("?desk=toast", { canvas: false });
    expect(p.desk()).toBeUndefined();
    expect(p.doc.getElementById("words").textContent).toMatch(/plugged in/);
    p.click(p.doc.querySelector("[data-desk=pals]"));
    p.run(5);
    expect(p.desk()).toBeUndefined();
    expect(p.errors).toEqual([]);
  });
  it("survives a bad frame", () => {
    const p = visit("?desk=toast");
    const fill = p.ctx.fill;
    p.ctx.fill = () => {
      throw new Error("bad frame");
    };
    p.run(2);
    p.ctx.fill = fill;
    p.run(60);
    expect(p.pending()).toBe(1);
    expect(p.desk()).toBe("toast");
  });
  it("gives up on a desk that never draws, and says so", () => {
    const p = visit("?desk=toast");
    p.ctx.fill = () => {
      throw new Error("no use");
    };
    p.run(120);
    expect(p.pending()).toBe(0);
    expect(p.desk()).toBeUndefined();
  });
  it("gives up on a desk that breaks after a while, too", () => {
    const p = visit("?desk=toast");
    p.run(600);
    p.ctx.fill = () => {
      throw new Error("worn out");
    };
    p.run(300);
    expect([p.pending(), p.desk()]).toEqual([0, undefined]);
    expect(p.doc.getElementById("view").hidden).toBe(true);
  });
  it("lets go when the finger is lifted somewhere else", () => {
    const p = visit("?desk=weather", { w: 1000, h: 660 });
    const s = p.input("Wind").style;
    p.finger("pointerdown", parseFloat(s.left) + 40, parseFloat(s.top) + 60);
    p.win.dispatchEvent(new p.win.Event("blur"));
    p.finger("pointermove", 0, 0);
    p.run(60);
    const wind = p.input("Wind").value;
    p.finger("pointermove", 0, 600);
    p.run(60);
    expect(p.input("Wind").value).toBe(wind);
  });
  it("runs without roundRect and ResizeObserver, as older browsers must", () => {
    const p = visit("?desk=pals", { before: (win) => delete win.ResizeObserver });
    p.ctx.roundRect = undefined;
    p.run(60);
    expect(p.desk()).toBe("pals");
    expect(p.errors).toEqual([]);
  });
  it.each([
    [60, 60],
    [320, 150],
    [1280, 150],
    [150, 900],
    [5120, 1440],
  ])("draws every desk at %i by %i", (w, h) => {
    for (const d of DESKS) {
      const p = visit(`?desk=${d.id}`, { w, h });
      p.run(90);
      expect(p.errors, d.id).toEqual([]);
      expect(p.desk()).toBe(d.id);
      expect(p.doc.getElementById("view").width * p.doc.getElementById("view").height).toBeLessThan(6.1e6);
    }
  });
  it("keeps the dials and cables where they were when the window changes size", async () => {
    const p = visit("?desk=patch", { w: 1000, h: 660 });
    p.slide("Cable from slow to", 0);
    p.slide("Speed of boing", 100);
    p.input("Speed of nope").focus();
    p.size.w = 900;
    p.resize();
    await new Promise((r) => setTimeout(r, 220));
    p.run(3);
    expect(p.input("Cable from slow to").getAttribute("aria-valuetext")).toBe("the moon");
    expect(p.input("Speed of boing").value).toBe("100");
    expect(p.doc.activeElement.getAttribute("aria-label")).toBe("Speed of nope");
  });
});
