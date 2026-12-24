// Runs one desk at a time on one canvas: draws it, passes it touches and keys, and swaps it for another.
// Over the canvas lies a layer of real, invisible inputs, one for each control, so that a keyboard or a screen
// reader has the same desk a finger has. See "How a desk becomes a page" in AGENTS.md.
import { deskFrom, DESKS, pickDesk } from "../lib/desks";
import { al, box, clamp, hyp } from "./core.js";
import { nameSpot, nameTape, PAL, quip, stepCtl } from "./kit.js";
import { gears } from "./desks/gears.js";
import { pals } from "./desks/pals.js";
import { patch } from "./desks/patch.js";
import { scenery } from "./desks/scenery.js";
import { toast } from "./desks/toast.js";
import { weather } from "./desks/weather.js";

const MAKE = { weather, patch, gears, toast, pals, scenery };
const $ = (id) => document.getElementById(id);
const root = document.documentElement,
  cv = $("view"),
  g = cv.getContext("2d"),
  nav = $("icons"),
  live = $("live"),
  still = $("still"),
  layer = $("controls");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const STEP = 1 / 60; // the desks always move in steps of this, whatever the screen's refresh rate
const PIXELS = 6e6; // the most the canvas may hold, to keep big screens cool

let id = pickDesk(location.search, location.hash);
let S = null; // the running desk
let W = 0, // the canvas in CSS pixels
  H = 0,
  D = 1, // canvas pixels to a CSS pixel
  Z = 1, // CSS pixels to a layout unit: large screens get a larger desk, not a sparser one
  X0 = 0, // where the desk starts, in layout units, when the canvas is wider than the desk
  X1 = 0, // and what is left over to its right
  OFF = 0, // how far the canvas reaches left of the stage, under a notch, in CSS pixels
  SW = 0, // the stage's width, to notice a notch that moves while the canvas stays the same size
  LW = 0, // the desk in layout units
  LH = 0;
let t = 0,
  left = 0, // time not yet stepped through
  prev = 0,
  raf = 0,
  wake = 0;
let playing = !calm.matches,
  act = null, // what a finger is holding
  says = null,
  idle = 3.5,
  dim = 0,
  faults = 0,
  good = 0,
  hinted = false,
  aided = false, // a keyboard or a screen reader has used the inputs: nothing turns by itself any more
  selfMoved = false; // the last thing to turn a dial was the desk itself

// ---------- drawing ----------
const announce = (s) => {
  live.textContent = ""; // or the same words twice running are only read once
  setTimeout(() => (live.textContent = s), 40);
};
const say = (x, y, s, quiet) => {
  says = { x, y, s, t };
  if (!quiet) announce(s);
};
const bubble = (q) => {
  const age = t - q.t,
    P = PAL;
  g.globalAlpha = clamp((4 - age) * 3, 0, 1) * clamp(age * 9, 0, 1);
  g.font = '600 16px "Instrument Sans",sans-serif';
  g.textAlign = "center";
  const w = Math.min(g.measureText(q.s).width + 28, LW - 16),
    x = clamp(q.x, w / 2 + 8, LW - w / 2 - 8),
    y = clamp(q.y - 30, 78, LH - 30),
    px = clamp(q.x, x - w / 2 + 20, x + w / 2 - 20);
  box(g, x - w / 2 + 2, y - 15, w, 36, 18, al(P.ink, 0.35));
  box(g, x - w / 2, y - 18, w, 36, 18, P.hi);
  g.beginPath();
  g.moveTo(px - 8, y + 16);
  g.lineTo(px, y + 28);
  g.lineTo(px + 8, y + 16);
  g.fill();
  g.fillStyle = P.ink;
  g.fillText(q.s, x, y + 5.5, w - 20);
  g.globalAlpha = 1;
};
const paint = () => {
  if (!S) return;
  if (density() !== D) resolution();
  const k = D * Z;
  g.setTransform(k, 0, 0, k, X0 * k, 0);
  g.globalAlpha = 1;
  g.save();
  g.beginPath();
  g.rect(0, 0, LW, LH);
  g.clip();
  S.draw(g, t, () => nameTape(g, PAL, nameSpot(LW, LH)));
  if (says) bubble(says);
  g.restore();
  // Wider than the desk, or reaching under a notch: let its walls and worktop run on, by stretching the
  // outermost column on each side.
  const m0 = X0 > 0.01 ? Math.ceil(X0 * k) : 0,
    m1 = X1 > 0.01 ? Math.ceil(X1 * k) : 0;
  if (m0 || m1) g.setTransform(1, 0, 0, 1, 0, 0);
  if (m0) g.drawImage(cv, m0 + 1, 0, 1, cv.height, 0, 0, m0 + 1, cv.height);
  if (m1) g.drawImage(cv, cv.width - m1 - 2, 0, 1, cv.height, cv.width - m1 - 1, 0, m1 + 1, cv.height);
  if (dim > 0) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = al(PAL.ink, clamp(dim, 0, 1) * 0.9);
    g.fillRect(0, 0, cv.width, cv.height);
  }
};

// ---------- time ----------
const fidget = () => {
  // with nobody about, something turns by itself
  selfMoved = true;
  if (S.auto) return S.auto(Math.random);
  const c = S.cs.filter((c) => !c.free && c.k !== "gauge"),
    k = c[Math.floor(Math.random() * c.length)];
  k.v =
    k.k === "flip"
      ? 1 - k.v
      : k.n
        ? Math.floor(Math.random() * k.n) / (k.n - 1)
        : 0.08 + Math.random() * 0.84;
};
const step = () => {
  t += STEP;
  dim = Math.max(0, dim - STEP * 4);
  for (const c of S.cs) stepCtl(c, STEP);
  S.step(STEP);
  if (says && t - says.t > 4) says = null;
  if (!hinted && t > 1.4) {
    hinted = true;
    if (S.hint) say(...S.hint, "go on, turn something", true);
  }
  if (!act && playing && !aided) {
    idle -= STEP;
    if (idle < 0) {
      idle = 3.6;
      fidget();
    }
  }
};
// Paused or asking for less motion, a touch still wakes the desk for a few seconds so it can answer.
const running = () => S && !document.hidden && (playing || act || performance.now() < wake);
const frame = (now) => {
  raf = 0;
  try {
    if (!running()) {
      dim = 0;
      paint();
      return;
    }
    const gap = now - prev;
    // about 30 frames a second at rest, every frame while someone is playing
    if (act || now < wake || gap > 30) {
      left += clamp(gap / 1000, 0, 0.05);
      prev = now;
      for (; left >= STEP; left -= STEP) step();
      paint();
      if (++good > 60) faults = 0; // a second of real frames, not of skipped ones
      if (now > synced + 500) sync(now);
    }
  } catch (e) {
    // One bad frame is dropped. A desk that keeps failing is started afresh, then given up on.
    faults++;
    good = 0;
    for (let i = 0; i < 9; i++) g.restore(); // whatever the bad frame left open
    if (faults === 1) console.error(e);
    left = 0;
    if (faults === 5) {
      try {
        build(false);
      } catch {
        /* counted by the next frame */
      }
    }
    if (faults > 10) return giveUp();
  }
  raf = requestAnimationFrame(frame);
};
const go = () => {
  if (!raf) {
    prev = performance.now();
    raf = requestAnimationFrame(frame);
  }
};
const stir = () => {
  selfMoved = false;
  hinted = true;
  idle = 25;
  wake = performance.now() + (calm.matches ? 3000 : 5000);
  go();
};
const giveUp = () => {
  // the words in index.astro show whenever no desk is marked as running
  S = null;
  layer.replaceChildren();
  still.hidden = true;
  cv.hidden = true;
  delete root.dataset.desk;
};

// ---------- size ----------
const density = () => Math.min(2, window.devicePixelRatio || 1, Math.sqrt(PIXELS / Math.max(1, W * H)));
const resolution = () => {
  D = density();
  cv.width = Math.round(W * D);
  cv.height = Math.round(H * D);
};
const place = (el, x, y, w, h) => {
  // allowed by the content policy: it bars style attributes in the page, not styles set from here
  const s = el.style;
  s.left = `${(X0 + x - w / 2) * Z - OFF}px`;
  s.top = `${(y - h / 2) * Z}px`;
  s.width = `${w * Z}px`;
  s.height = `${h * Z}px`;
};

// ---------- the layer of real inputs ----------
let inputs = [],
  synced = 0;
const near = (q) => (q.words ? q.at() : Math.round(q.at() / 5) * 5);
const words = (q) => (q.words ? q.words[q.at()] : `${near(q)} percent`);
const slider = (q) => {
  const el = document.createElement("input");
  el.type = "range";
  el.min = "0";
  el.max = q.words ? String(q.words.length - 1) : "100";
  el.step = q.words ? "1" : "5";
  el.addEventListener("input", () => {
    aided = true;
    q.set(Number(el.value));
    el.setAttribute("aria-valuetext", words(q));
    stir();
  });
  q.show = () => {
    if (el.value !== String(near(q))) el.value = String(near(q));
    const w = words(q);
    if (el.getAttribute("aria-valuetext") !== w) el.setAttribute("aria-valuetext", w);
  };
  return el;
};
const button = (q) => {
  const el = document.createElement("button");
  el.type = "button";
  el.addEventListener("click", () => {
    aided = true;
    q.press();
    stir();
  });
  return el;
};
const toggle = (q) => {
  const el = document.createElement("input");
  el.type = "checkbox";
  el.setAttribute("role", "switch");
  el.addEventListener("change", () => {
    aided = true;
    q.set(el.checked ? 1 : 0);
    stir();
  });
  q.show = () => (el.checked = q.at() > 0.5);
  return el;
};
const describe = (c) => {
  // what a control is to someone who can't see it
  const where = () => (c.free ? [c.x, c.y, c.r * 2.4, c.r * 2.4] : [c.px, c.py, c.pw, c.ph]),
    name = c.name || c.label[0] + c.label.slice(1).toLowerCase(),
    speak = () => c.say && say(c.x, c.y - c.r * 1.1, quip(c), true);
  if (c.k === "gauge") return null; // only a readout, and every one of them is a joke about another control
  if (c.k === "button" || c.k === "crank")
    return {
      name,
      where,
      make: button,
      press: () => {
        tapCtl(c);
        if (c.say) say(c.x, c.y - c.r * 1.1, c.say);
      },
    };
  if (c.k === "flip") return { name, where, make: toggle, at: () => c.v, set: (v) => ((c.v = v), speak()) };
  const top = c.words ? c.words.length - 1 : 100;
  return {
    name,
    where,
    words: c.words,
    make: slider,
    at: () => (c.words ? Math.round(c.v * top) : c.v * top),
    set: (v) => ((c.v = v / top), speak()),
  };
};
const furnish = () => {
  const extras = (S.extras || []).map((e) =>
    e.words
      ? { ...e, make: slider }
      : { ...e, make: button, where: () => [...e.tap(), 56, 56], press: () => down(...e.tap())?.up() },
  );
  inputs = [...S.cs.map(describe).filter(Boolean), ...extras];
  layer.setAttribute("aria-label", `${DESKS.find((d) => d.id === id).name} controls`);
  const held = [...layer.children].indexOf(document.activeElement);
  layer.replaceChildren(
    ...inputs.map((q) => {
      q.el = q.make(q);
      q.el.setAttribute("aria-label", q.name);
      return q.el;
    }),
  );
  sync(performance.now(), true);
  if (held >= 0) inputs[held]?.el.focus(); // a resize mustn't lose a keyboard's place
};
// A dial the desk turned by itself keeps its old value in its input until a hand or a key next moves something:
// a screen reader may be resting on it, and a value that changes unasked is read out, or worse, not.
const sync = (now, fresh) => {
  synced = now;
  for (const q of inputs) {
    if (fresh || !selfMoved) q.show?.();
    place(q.el, ...q.where());
  }
};
layer.addEventListener("focusin", () => (aided = true));

// ---------- which desk ----------
const build = (keep) => {
  // S is replaced whole, so nothing of the old desk goes on running
  const r = cv.getBoundingClientRect(),
    st = cv.parentElement.getBoundingClientRect();
  if (r.width < 40 || r.height < 40) return;
  W = r.width;
  H = r.height;
  // The canvas reaches under a notch on either side, where the stage doesn't. The desk is laid out on the
  // stage, and its edges are stretched over the rest.
  const under = [st.left - r.left, r.left + r.width - st.left - st.width].map((v) =>
      v > 0.5 && v < W / 3 ? v : 0,
    ),
    w = W - under[0] - under[1];
  OFF = under[0];
  SW = st.width;
  Z = Math.max(1, Math.min(w / (w > H * 1.15 ? 1500 : 540), H / 860)) * Math.min(1, w / 320, H / 300);
  LH = H / Z;
  LW = Math.min(w / Z, Math.max(320, LH * 2.1));
  X0 = under[0] / Z + (w / Z - LW) / 2;
  X1 = W / Z - LW - X0;
  resolution();
  const old = keep && S ? S.cs.map((c) => c.v) : [],
    cables = keep && S ? (S.extras || []).map((e) => e.words && e.at()) : [];
  act = null;
  says = null;
  S = MAKE[id](LW, LH);
  S.cs.forEach((c, i) => {
    if (old[i] != null) c.v = c.s = old[i];
  });
  (S.extras || []).forEach((e, i) => {
    if (e.words && cables[i] < e.words.length) e.set(cables[i]);
  });
  for (let i = 0; i < 80; i++) {
    for (const c of S.cs) stepCtl(c, STEP);
    S.step(STEP);
  }
  const d = DESKS.find((d) => d.id === id),
    tape = nameSpot(LW, LH);
  root.dataset.desk = id;
  cv.hidden = false;
  document.title = `${d.name} · ${nav.dataset.site}`;
  cv.setAttribute("aria-label", d.about);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", S.dark ? "#76ab9b" : "#143c40");
  for (const el of [nav, still]) el.classList.toggle("dark", !!S.dark);
  for (const a of nav.querySelectorAll("a[data-desk]")) {
    if (a.dataset.desk === id) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  still.hidden = false;
  still.style.left = `${(X0 + tape.end) * Z + 2 - OFF}px`;
  still.style.top = `${tape.y * Z - 22}px`;
  furnish();
  if (!playing && !hinted && S.hint) {
    // nothing will move until it is touched, so say so in the still picture
    say(...S.hint, "go on, turn something", true);
    says.t = t - 1;
  }
  go();
};
const change = (to) => {
  if (!g || (to === id && S)) return;
  id = to;
  dim = calm.matches ? 0 : 1;
  idle = 3.5;
  faults = 0;
  build(false);
  announce(DESKS.find((d) => d.id === id).name);
};
const address = (to) => {
  try {
    history.replaceState(null, "", `?desk=${to}`);
  } catch {
    /* the address is only a nicety */
  }
};
nav.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-desk]"); // the two links off the site are left alone
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; // let new tabs be new tabs
  e.preventDefault();
  change(a.dataset.desk);
  address(a.dataset.desk);
});
addEventListener("hashchange", () => {
  const to = deskFrom(location.hash.slice(1));
  if (!to) return;
  change(to);
  address(to);
});
const showStill = () => {
  still.classList.toggle("paused", !playing);
  still.setAttribute("aria-label", playing ? "Pause the desk" : "Play the desk");
  still.title = playing ? "Pause" : "Play";
};
still.addEventListener("click", () => {
  playing = !playing;
  wake = 0;
  showStill();
  go();
});

// ---------- hands ----------
const hit = (x, y) =>
  S.cs.find((c) => c.free && hyp(x - c.x, y - c.y) < Math.max(c.r * 1.55, 26)) ||
  S.cs.find((c) => !c.free && Math.abs(x - c.px) < c.pw / 2 && Math.abs(y - c.py) < c.ph / 2);
const tapCtl = (c, x, y) => {
  if (c.k === "knob") {
    if (c.n) {
      const i = Math.round(c.v * (c.n - 1)) + 1;
      c.v = i >= c.n ? 0 : i / (c.n - 1);
    } else c.v = c.v > 0.98 ? 0 : Math.min(1, c.v + 0.25);
  } else if (c.k === "flip") c.v = 1 - Math.round(c.v);
  else if (c.k === "button") c.press = 1;
  else if (c.k === "gauge") c.w += 14;
  else if (c.k === "crank") c.w2 = 9;
  else if (c.k === "fader") c.v = clamp(0.5 - (y - c.y) / (c.r * 1.6), 0, 1);
  else if (c.k === "lever") c.v = clamp(0.5 + (x - c.x) / (c.r * 1.9), 0, 1);
};
// Press at a point. The answer is what follows the finger: move, up, and cancel if the system takes it away.
const down = (x, y) => {
  const h = S.grab?.(x, y); // a desk's own things first: cable ends, objects on a shelf
  if (h) {
    if (h.say) return say(...h.say);
    const drop = (tapped) => {
      const s = h.up(tapped);
      if (s) say(...s);
    };
    let moved = 0;
    return {
      move(X, Y) {
        moved = Math.max(moved, hyp(X - x, Y - y));
        if (moved >= 6) h.move(X, Y);
      },
      up: () => drop(moved < 6),
      cancel: () => drop(false),
    };
  }
  const c = hit(x, y);
  if (!c) {
    const s = S.tap?.(x, y);
    if (s) say(...s);
    return;
  }
  const v0 = c.v;
  let moved = 0,
    last = Math.atan2(y - c.y, x - c.x);
  c.drag = true;
  return {
    move(X, Y) {
      const dx = X - x,
        dy = Y - y;
      moved = Math.max(moved, hyp(dx, dy));
      if (moved < 6) return;
      if (c.k === "crank") {
        const a = Math.atan2(Y - c.y, X - c.x),
          d = Math.atan2(Math.sin(a - last), Math.cos(a - last));
        c.ang += d;
        last = a;
        c.w2 = clamp(d * 60, -14, 14);
        return;
      }
      let v = v0;
      if (c.k === "knob") v += (dx - dy) / 130;
      if (c.k === "fader") v -= dy / (c.r * 1.6);
      if (c.k === "lever") v += dx / (c.r * 1.9);
      if (c.k === "flip") v = Math.abs(dy) > 9 ? (dy < 0 ? 1 : 0) : v0;
      v = clamp(v, 0, 1);
      c.v = c.n ? Math.round(v * (c.n - 1)) / (c.n - 1) : v;
    },
    up() {
      c.drag = false;
      if (moved < 6) tapCtl(c, x, y);
      if (c.say) say(c.x, c.y - c.r * 1.1, quip(c), c.k !== "button" && c.k !== "crank");
    },
    cancel() {
      c.drag = false;
    },
  };
};
const xy = (e) => {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) / Z - X0, (e.clientY - r.top) / Z];
};
cv.addEventListener("pointerdown", (e) => {
  if (e.button || !S || act) return;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch {
    /* fine without */
  }
  const p = xy(e),
    said = says;
  S.look?.(...p);
  act = down(...p) || null;
  if (act) act.id = e.pointerId;
  if (act || says !== said || !calm.matches) stir(); // a tap on bare wall is no reason to move
});
cv.addEventListener("pointermove", (e) => {
  if (!S) return;
  const p = xy(e);
  if (act) {
    if (e.pointerId !== act.id) return; // a second finger doesn't get a say
    S.look?.(...p);
    act.move(...p);
    stir();
  } else {
    S.look?.(...p);
    if (e.pointerType === "mouse") cv.classList.toggle("grab", !!hit(...p));
  }
});
const release = (how) => (e) => {
  if (!act || e.pointerId !== act.id) return;
  const a = act;
  act = null;
  a[how]();
  stir();
};
// Where the page scrolls (a small window, see main.css), a finger on bare wall scrolls it. A finger that has
// taken hold of a dial or a cable keeps the page still, or a drag up or down would be taken for a scroll.
// pointerdown comes first, so by now act says whether anything was taken hold of. The listener is on the stage,
// not the canvas: over a control lies its invisible input, and Chromium lets a touch be stopped only where
// the topmost box has a listener that might stop it, whether or not that box takes pointers.
const scrolls = matchMedia("(max-width: 480px) and (max-height: 480px)");
cv.parentElement.addEventListener(
  "touchstart",
  (e) => {
    if (scrolls.matches && act && e.target === cv && e.touches.length === 1 && e.cancelable)
      e.preventDefault();
  },
  { passive: false },
);
// On the window as well, in case the canvas never gets to hear that the finger has gone.
for (const el of [cv, window]) el.addEventListener("pointerup", release("up"));
for (const el of [cv, window]) el.addEventListener("pointercancel", release("cancel"));
cv.addEventListener("lostpointercapture", release("cancel"));
addEventListener("blur", () => act && release("cancel")({ pointerId: act.id }));

// ---------- start ----------
if (g) {
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) go();
  });
  let sized = 0;
  const resized = () => {
    const r = cv.getBoundingClientRect(),
      st = cv.parentElement.getBoundingClientRect();
    if (S && Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1 && Math.abs(st.width - SW) < 1) return;
    clearTimeout(sized);
    sized = setTimeout(() => (act ? resized() : build(true)), S ? 150 : 0); // never pull a desk out of a hand
  };
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(resized);
    ro.observe(cv);
    ro.observe(cv.parentElement);
  } else addEventListener("resize", resized);
  calm.addEventListener?.("change", () => {
    playing = !calm.matches;
    showStill();
    go();
  });
  showStill();
  build(false);
  address(id); // a desk landed on by chance gets its address too, so the address always shows what is on screen
  // Canvas text can't use a font until it has loaded, so ask for both and paint again.
  Promise.all(
    ['700 20px "B612 Mono"', '600 16px "Instrument Sans"'].map((f) =>
      document.fonts?.load(f, "CASUAL systems").catch(() => {}),
    ),
  ).then(go);
}
