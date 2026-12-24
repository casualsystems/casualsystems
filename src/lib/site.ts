// The site's identity, from site.json at the repo root.
import site from "../../site.json";

export interface Site {
  /** Package name: lowercase letters, digits and hyphens. */
  name: string;
  /**
   * Where the site is served, with a path if it isn't at the root of its host. The deploy workflow replaces
   * this with the address GitHub Pages reports, so a custom domain needs no change here.
   */
  url: string;
  title: string;
  description: string;
  /** Where the two icons at the end of the row go. They are the only links off the site. */
  github: string;
  forge: string;
  /** false: noindex on every page and robots.txt disallows all. checks.robots holds you to it. */
  listed: boolean;
}

export const SITE: Site = site;
/** An address on this site, whatever path it is served under: at("og.png"). */
export const at = (path = "") => `${SITE.url.replace(/\/$/, "")}/${path}`;
