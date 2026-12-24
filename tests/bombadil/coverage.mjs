// Which pages a Bombadil run reached, read from its trace, against every page in dist/.
//   node tests/bombadil/coverage.mjs <trace.bin> [dist]
// Writes visited.json beside the trace and exits 1 if any page was never reached.
import { execFileSync } from "node:child_process";
import { readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Every page of the built site as a URL path ("/", "/a/b/"), the 404 page aside. */
export function sitePages(dist) {
  const out = [];
  const walk = (dir, rel) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) walk(path.join(dir, e.name), `${rel}${e.name}/`);
      else if (e.name === "index.html") out.push(rel);
    }
  };
  walk(dist, "/");
  return out.sort();
}

/** Count of trace states per URL path. */
export function visitedPages(trace, bombadil) {
  const json = execFileSync(bombadil, ["trace", "--json", trace], {
    encoding: "utf8",
    maxBuffer: 1 << 28,
  });
  const counts = {};
  for (const line of json.split("\n")) {
    if (!line.trim()) continue;
    const url = JSON.parse(line).metadata?.state?.url;
    if (!url) continue;
    const p = new URL(url).pathname;
    counts[p] = (counts[p] ?? 0) + 1;
  }
  return counts;
}

/** Writes visited.json beside the trace; returns the pages never reached. */
export function checkCoverage(trace, dist, bombadil) {
  const visited = visitedPages(trace, bombadil);
  const pages = sitePages(dist);
  const missing = pages.filter((p) => !visited[p]);
  writeFileSync(
    path.join(path.dirname(trace), "visited.json"),
    JSON.stringify({ pages: pages.length, missing, visited }, null, 1) + "\n",
  );
  console.log(`Bombadil reached ${pages.length - missing.length} of ${pages.length} pages`);
  if (missing.length) console.error(`never reached: ${missing.join(" ")}`);
  return missing;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [trace, dist = path.join(ROOT, "dist")] = process.argv.slice(2);
  if (!trace) throw new Error("usage: coverage.mjs <trace.bin> [dist]");
  const bombadil = process.env.BOMBADIL || path.join(ROOT, "node_modules/.bin/bombadil");
  process.exitCode = checkCoverage(trace, dist, bombadil).length ? 1 : 0;
}
