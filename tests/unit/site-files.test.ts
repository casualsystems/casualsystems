// The handful of files that have to agree with each other.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DESKS } from "../../src/lib/desks";
import { SITE } from "../../src/lib/site";

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

describe("site.json", () => {
  it("names a package, an https address and two https links", () => {
    expect(SITE.name).toMatch(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/);
    expect(SITE.url).toMatch(/^https:\/\/([a-z0-9-]+\.)+[a-z]{2,}(\/[\w.-]+)*\/?$/);
    expect(SITE.github).toMatch(/^https:\/\/github\.com\//);
    expect(SITE.forge).toMatch(/^https:\/\//);
  });
  it("agrees with package.json, package-lock.json and robots.txt", () => {
    expect(JSON.parse(read("package.json")).name).toBe(SITE.name);
    expect(JSON.parse(read("package-lock.json")).name).toBe(SITE.name);
    expect(/^Disallow: \/$/m.test(read("public/robots.txt"))).toBe(!SITE.listed);
  });
});

describe("the page's policy", () => {
  it("allows nothing inline and nothing from elsewhere", () => {
    const base = read("src/layouts/Base.astro");
    expect(base).toContain("default-src 'none'");
    expect(base).not.toMatch(/"[^"]*unsafe-(inline|eval)/);
    expect(base).not.toMatch(/-src [^"]*https?:/);
  });
});

describe("the workflow", () => {
  const yml = read(".github/workflows/site.yml");
  it("only uses GitHub's own runners, because the repository is public", () => {
    const runs = [...yml.matchAll(/^\s*runs-on:\s*(.+)$/gm)].map((m) => m[1].trim());
    expect(runs.length).toBeGreaterThan(0);
    for (const r of runs) expect(r).toBe("ubuntu-latest");
    expect(yml).not.toContain("pull_request_target");
  });
});

describe("the README, which is also the organization's page", () => {
  const md = read("README.md");
  it("opens with the drawing, then one section that starts closed", () => {
    expect(md).toMatch(
      /^<a href="[^"]+"><img src="[^"]+\/art\/sleeping-cat\.svg" width="100%" alt="[^"]{80,}"><\/a>\n\n<details>\n/,
    );
    expect(md.trimEnd().endsWith("</details>")).toBe(true);
    expect(md.match(/<details/g)).toHaveLength(1);
  });
  it("uses full addresses, because it is shown from two repositories", () => {
    const links = [...md.matchAll(/\]\(([^)]+)\)|(?:href|src)="([^"]+)"/g)].map((m) => m[1] ?? m[2]);
    expect(links.length).toBeGreaterThan(8);
    for (const l of links) expect(l).toMatch(/^https:\/\//);
    for (const l of links.filter((l) => l.startsWith(`${SITE.github}/blob/trunk/`)))
      expect(read(l.slice(`${SITE.github}/blob/trunk/`.length)).length).toBeGreaterThan(0);
  });
  it("lists every desk, in order", () => {
    DESKS.forEach((d, i) => expect(md).toContain(`| ${d.name} | \`?desk=${d.id}\` or \`?desk=${i + 1}\` |`));
  });
  it("shows a drawing that GitHub will render and that keeps still when asked", () => {
    const svg = read("art/sleeping-cat.svg");
    expect(svg).not.toMatch(/<script|<foreignObject|(?:href|src)=|@import|url\((?!#)/);
    expect(svg.indexOf("animation:")).toBeGreaterThan(svg.indexOf("prefers-reduced-motion: no-preference"));
    expect(svg).toMatch(/<title[^>]*>[^<]{20,}/);
    expect(svg).not.toMatch(/<text/);
  });
});
