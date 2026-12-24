// Property-based browser checks of the built site (run after `npm run build`).
// Bombadil clicks around from the home page; these must hold on every page it reaches.
import { always, eventually } from "@antithesishq/bombadil";
import {
  actions,
  extract,
  getFingerprint,
  registerCustomAction,
  weighted,
  type ActionTemplate,
  type Fingerprint,
} from "@antithesishq/bombadil/browser";
import { defaultActions } from "@antithesishq/bombadil/browser/defaults";

export {
  noConsoleErrors,
  noUncaughtExceptions,
  noUnhandledPromiseRejections,
} from "@antithesishq/bombadil/browser/defaults";

const page = extract(({ document, window }) => {
  const root = document.documentElement;
  const robots = document.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "";
  return {
    html: document.contentType === "text/html",
    width: window.innerWidth,
    scrollWidth: root.scrollWidth,
    host: window.location.host,
    robots,
    desk: root.dataset.desk ?? "",
    selected: [...document.querySelectorAll<HTMLElement>('#icons [aria-current="page"]')]
      .map((a) => a.dataset.desk)
      .join(),
    icons: [...document.querySelectorAll<HTMLElement>("#icons a")].map((a) => {
      const r = a.getBoundingClientRect();
      return Math.min(r.width, r.height, r.left >= 0 && r.right <= window.innerWidth ? 99 : 0);
    }),
    canvases: document.querySelectorAll("canvas").length,
    inputs: [...document.querySelectorAll<HTMLElement>("#controls > *")].filter((e) => {
      const r = e.getBoundingClientRect();
      return e.getAttribute("aria-label") && r.width >= 24 && r.height >= 24;
    }).length,
    h1s: document.querySelectorAll("main h1").length,
    title: document.title,
    slips: (/\b(undefined|NaN)\b|\[object Object\]/.exec(document.body?.innerText ?? "") ?? [""])[0],
    deadAnchors: [...document.querySelectorAll('a[href^="#"]')]
      .map((a) => a.getAttribute("href") ?? "")
      .filter((h) => h.length > 1 && !document.getElementById(decodeURIComponent(h.slice(1)))).length,
  };
});

/** Nothing on any page scrolls sideways. */
export const noHorizontalOverflow = always(() => page.current.scrollWidth <= page.current.width + 1);

/** A page of this site, served locally. */
const local = () => page.current.html && /^127\.0\.0\.1/.test(page.current.host);

/** Every page on this host says the same thing to crawlers (all noindex, or none). */
let firstRobots: string | null = null;
export const robotsConsistent = always(() => {
  if (!local()) return true;
  firstRobots ??= page.current.robots;
  return page.current.robots === firstRobots;
});

/** Every page has exactly one main heading. */
export const oneHeading = always(() => !local() || page.current.h1s === 1);

/** No page shows a JavaScript slip as text. */
export const noSlipText = always(() => !local() || page.current.slips === "");

/** In-page links land on something. */
export const anchorsResolve = always(() => !local() || page.current.deadAnchors === 0);

/** The desk page always has exactly one desk, and its icon is the one marked as chosen. */
const deskPage = () => local() && page.current.canvases > 0 && page.current.desk !== "";
export const oneDeskChosen = always(
  () => !deskPage() || (page.current.canvases === 1 && page.current.selected === page.current.desk),
);

/** A desk is running within a few seconds of any visit, whatever the address, and never stops for good. */
export const aDeskStarts = always(() =>
  local() && page.current.canvases > 0
    ? eventually(() => page.current.desk !== "").within(5, "seconds")
    : true,
);

/** Every desk gives the keyboard and screen readers named inputs of a usable size. */
export const controlsHaveInputs = always(() => !deskPage() || page.current.inputs > 5);

/** All eight icons are on screen and big enough to tap, at every width tried. */
export const iconsStayTappable = always(
  () => !deskPage() || (page.current.icons.length === 8 && page.current.icons.every((n) => n >= 34)),
);

/** Clicking around the site never reaches the not-found page: no link is broken. */
export const neverNotFound = always(() => !local() || !/^Not found/.test(page.current.title));

const viewportChanges = actions(() => [
  { SetViewport: { width: 320, height: 568 } },
  { SetViewport: { width: 390, height: 700 } },
  { SetViewport: { width: 844, height: 390 } },
  { SetViewport: { width: 1440, height: 900 } },
]);

// Coverage: random clicks alone can miss a page. This generator
// remembers every page the run has shown and, while the current page links to one it has not,
// clicks that link (scrolling it into view first). On a page with no new links, it opens a page
// it has seen a link to but not visited.
// tests/bombadil/coverage.mjs reads the trace afterwards and fails the run if any page of dist/
// was never reached.
const visited = new Set<string>();
const seen = new Set<string>();

const links = extract(({ document, window }) => {
  if (!document.body || document.contentType !== "text/html") return null;
  const out: { path: string; fingerprint: Fingerprint; point: { x: number; y: number } | null }[] = [];
  for (const a of document.querySelectorAll<HTMLAnchorElement>("a[href]")) {
    if (a.host !== window.location.host || a.target === "_blank") continue;
    if (!a.pathname.endsWith("/")) continue;
    const style = window.getComputedStyle(a);
    if (style.display === "none" || style.visibility === "hidden") continue;
    const r = a.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const inView = x >= 0 && y >= 0 && x <= window.innerWidth && y <= window.innerHeight;
    out.push({ path: a.pathname, fingerprint: getFingerprint(a), point: inView ? { x, y } : null });
  }
  return { here: window.location.pathname, links: out };
});

/** Scroll the first link to `path` into the middle of the viewport, so a later step can click it. */
const reveal = registerCustomAction("revealLink", async (document, _window, path: string) => {
  const a = [...document.querySelectorAll<HTMLAnchorElement>("a[href]")].find((x) => x.pathname === path);
  a?.scrollIntoView({ block: "center" });
});

/** Open a page of this site that some page linked to. */
const open = registerCustomAction("openPage", async (_document, window, path: string) => {
  window.location.assign(path);
});

const towardUnvisited = actions((): ActionTemplate[] => {
  const cur = links.current;
  if (!cur) return [];
  visited.add(cur.here);
  for (const l of cur.links) seen.add(l.path);
  const fresh = cur.links.filter((l) => !visited.has(l.path));
  const clickable = fresh.filter((l) => l.point);
  if (clickable.length)
    return clickable.map((l) => ({ Click: { fingerprint: l.fingerprint, point: l.point! } }));
  if (fresh.length) return [reveal(fresh[0].path)];
  const left = [...seen].find((p) => !visited.has(p));
  return left ? [open(left)] : [];
});

/** Mostly Bombadil's own clicks, scrolls and navigation; a steady pull toward pages not yet seen. */
export const exploration = weighted([
  [10, defaultActions],
  [3, viewportChanges],
  [12, towardUnvisited],
]);
