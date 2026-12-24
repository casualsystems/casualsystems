// Property-based browser check of the built site. Run after `npm run build`.
//   node tests/bombadil/run.mjs [site]   (default dist/; `nix flake check` passes the built package)
// BOMBADIL names the binary (default: the npm package's), CHROME the browser. After a clean run
// the trace must show every page of the site (tests/bombadil/coverage.mjs); BOMBADIL_COVERAGE=0
// skips that for a short local run.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync } from "node:fs";
import { chmod, cp, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "../e2e/serve.mjs";
import { checkCoverage } from "./coverage.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const dist = path.resolve(process.argv[2] || path.join(ROOT, "dist"));
if (!existsSync(path.join(dist, "index.html")))
  throw new Error(`${dist}/index.html missing: run npm run build first`);
const bombadil = process.env.BOMBADIL || path.join(ROOT, "node_modules/.bin/bombadil");
mkdirSync(path.join(ROOT, "tmp"), { recursive: true });

// The devShell sets CHROME to the flake-pinned Chromium on Linux (see flake.nix), so the
// browser is the one flake.lock names. Bombadil runs on Linux only; outside the shell, set CHROME.
function chromiumPath() {
  const p = process.env.CHROME || process.env.CHROMIUM;
  if (!p || !existsSync(p))
    throw new Error("CHROME is not set to a Chromium binary: run inside `nix develop`, or set CHROME");
  return p;
}

// The two links off the site lead to pages in a copy of the build instead. Following them for real would test
// someone else's site, and the sandbox has no network. Coverage then proves that both can be clicked.
const names = JSON.parse(await readFile(path.join(ROOT, "site.json"), "utf8"));
const copy = await mkdtemp(path.join(ROOT, "tmp/site-"));
await cp(dist, copy, { recursive: true, dereference: true });
await chmod(copy, 0o755); // the Nix store is read-only, and so is a copy of it
const home = path.join(copy, "index.html");
let html = await readFile(home, "utf8");
for (const [at, link] of [
  ["off-github", names.github],
  ["off-forge", names.forge],
]) {
  if (!html.includes(`href="${link}"`)) throw new Error(`index.html doesn't link ${link}`);
  html = html.replace(`href="${link}"`, `href="/${at}/"`);
  await mkdir(path.join(copy, at));
  await writeFile(
    path.join(copy, at, "index.html"),
    `<!doctype html><html lang="en"><title>${at}</title><main><h1>${at}</h1><a href="/">Back</a></main></html>`,
  );
}
await chmod(home, 0o644);
await writeFile(home, html);

const server = await serve(copy, 0);
try {
  const traceDir = await mkdtemp(path.join(ROOT, "tmp/bombadil-"));
  const args = [
    "browser",
    "test",
    "--headless",
    "--no-sandbox",
    "--exit-on-violation",
    "--time-limit",
    process.env.BOMBADIL_TIME_LIMIT || "90s",
    "--output-path",
    path.join(traceDir, "trace.bin"),
    `http://127.0.0.1:${server.port}/`,
    "tests/bombadil/specification.ts",
  ];
  console.log(`Bombadil trace: ${traceDir}/trace.bin`);
  const child = spawn(bombadil, args, {
    cwd: ROOT,
    env: { ...process.env, CHROME: chromiumPath() },
    stdio: "inherit",
  });
  const [code, signal] = await once(child, "exit");
  if (signal) throw new Error(`Bombadil stopped by ${signal}`);
  process.exitCode = code;
  if (code === 0 && process.env.BOMBADIL_COVERAGE !== "0") {
    const missing = checkCoverage(path.join(traceDir, "trace.bin"), copy, bombadil);
    if (missing.length) process.exitCode = 1;
  }
} finally {
  await server.close();
}
