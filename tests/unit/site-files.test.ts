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

describe("the README", () => {
  const md = read("README.md");
  it("links only to things that exist", () => {
    const links = [...md.matchAll(/\]\(([^)]+)\)|(?:href|src)="([^"]+)"/g)].map((m) => m[1] ?? m[2]);
    expect(links.length).toBeGreaterThan(8);
    for (const l of links) expect(l).toMatch(/^https:\/\//);
    const ours = links.filter((l) => l.startsWith(`${SITE.github}/blob/trunk/`));
    expect(ours.length).toBeGreaterThan(2);
    for (const l of ours)
      expect(read(l.slice(`${SITE.github}/blob/trunk/`.length)).length).toBeGreaterThan(0);
  });
  it("lists every desk, in order", () => {
    DESKS.forEach((d, i) => expect(md).toContain(`| ${d.name} | \`?desk=${d.id}\` or \`?desk=${i + 1}\` |`));
  });
});
