import { readFileSync } from "node:fs";
import { defineConfig } from "astro/config";

// site.json is the one place the site's name and address live.
const site = JSON.parse(readFileSync(new URL("./site.json", import.meta.url), "utf8"));
const url = new URL(site.url);

// The page's Content-Security-Policy (src/layouts/Base.astro) allows styles and scripts from this site only,
// with no 'unsafe-inline', so Astro must always write them as separate files. checks.csp-output enforces it.
export default defineConfig({
  site: url.origin,
  base: url.pathname, // "/" on a domain of its own, "/casualsystems" at casualsystems.github.io
  trailingSlash: "ignore",
  build: { inlineStylesheets: "never", format: "directory" },
  // The oldest browsers that run this are Safari 14, Chrome 88 and Firefox 85, from around the start of 2021.
  vite: { build: { assetsInlineLimit: 0, target: ["safari14", "chrome88", "firefox85"] } },
});
