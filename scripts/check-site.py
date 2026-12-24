#!/usr/bin/env python3
"""Check the built site (dist/ or the Nix output) without a browser.

    python3 scripts/check-site.py [dist] [site.json]

Fails when
  - a same-site link, script, image or stylesheet points at a file that is not in the build,
  - a link's #fragment names no id on the target page,
  - a page's visible text shows "undefined", "NaN", "Infinity", "null" or "[object Object]",
  - a page has no <title> or not exactly one <h1>,
  - a link has neither text nor an aria-label, or an <svg> is neither hidden nor labelled,
  - the links off the site are not exactly the two named in site.json.
Standard library only.
"""

import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

SLIPS = re.compile(r"\b(undefined|NaN|Infinity|null)\b|\[object Object\]")


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids, self.refs, self.links, self.text = set(), [], [], []
        self.title = ""
        self.h1 = 0
        self.svgs_unlabeled = 0
        self.nameless, self._link = [], None
        self._skip = 0
        self._in_title = False
        self._svg_depth = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.ids.add(a["id"])
        if tag == "a" and a.get("name"):
            self.ids.add(a["name"])
        for k in ("href", "src"):
            if a.get(k) and tag in ("a", "link", "img", "script", "use", "source"):
                self.refs.append(a[k])
        if tag == "a":
            self.links.append(a.get("href", "?"))
            self._link = [a.get("href", "?"), (a.get("aria-label") or "").strip()]
        if tag in ("script", "style"):
            self._skip += 1
        if tag == "title":
            self._in_title = True
        if tag == "h1":
            self.h1 += 1
        if tag == "svg":
            if self._svg_depth == 0 and not (
                a.get("role") == "img" and a.get("aria-label")
            ):
                if a.get("aria-hidden") != "true":
                    self.svgs_unlabeled += 1
            self._svg_depth += 1

    def handle_endtag(self, tag):
        if tag == "a" and self._link:
            if not self._link[1]:
                self.nameless.append(self._link[0])
            self._link = None
        if tag in ("script", "style"):
            self._skip -= 1
        if tag == "title":
            self._in_title = False
        if tag == "svg":
            self._svg_depth -= 1

    def handle_data(self, data):
        if self._link:
            self._link[1] += data.strip()
        if self._in_title:
            self.title += data
        if not self._skip:
            self.text.append(data)


def target(site, page, ref, base="/"):
    """The file a same-site reference resolves to, or None for an off-site one."""
    u = urlsplit(ref)
    if u.scheme or u.netloc:
        return None, None
    path = unquote(u.path)
    if not path:
        return page, u.fragment
    if path.startswith("/"):
        if not (path + "/").startswith(base):
            return Path("/outside-the-site") / path.lstrip("/"), u.fragment
        p = (site / path[len(base) :]).resolve()
    else:
        p = (page.parent / path).resolve()
    if p.is_dir() or path.endswith("/"):
        p = p / "index.html"
    return p, u.fragment


def main():
    site = Path(sys.argv[1] if len(sys.argv) > 1 else "dist").resolve()
    names_file = (
        Path(sys.argv[2])
        if len(sys.argv) > 2
        else Path(__file__).resolve().parents[1] / "site.json"
    )
    names = json.loads(names_file.read_text(encoding="utf-8"))
    base = urlsplit(names["url"]).path.rstrip("/") + "/"
    pages = {p.resolve(): Page() for p in site.rglob("*.html")}
    for p, parsed in pages.items():
        parsed.feed(p.read_text(encoding="utf-8"))
    errors = []
    for p, parsed in pages.items():
        rel = p.relative_to(site)
        for ref in parsed.refs:
            if ref.startswith(("mailto:", "tel:", "data:")):
                continue
            t, frag = target(site, p, ref, base)
            if t is None:
                continue
            if not t.exists():
                errors.append(f"{rel}: broken link {ref}")
            elif frag and t in pages and frag not in pages[t].ids:
                errors.append(f"{rel}: {ref} names no #{frag} on its page")
        text = " ".join(parsed.text)
        for m in SLIPS.finditer(text):
            ctx = text[max(0, m.start() - 40) : m.end() + 40].replace("\n", " ")
            errors.append(f"{rel}: shows {m.group(0)!r}: …{ctx}…")
        for ref in parsed.nameless:
            errors.append(f"{rel}: link {ref} has no name")
        if not parsed.title.strip():
            errors.append(f"{rel}: no <title>")
        if parsed.h1 != 1:
            errors.append(f"{rel}: {parsed.h1} <h1> elements")
        if parsed.svgs_unlabeled:
            errors.append(
                f"{rel}: {parsed.svgs_unlabeled} <svg> without role=img and aria-label"
            )
    off = {
        r
        for parsed in pages.values()
        for r in parsed.links
        if urlsplit(r).scheme or urlsplit(r).netloc
    }
    home = names["url"].rstrip("/") + "/"
    html = (site / "index.html").read_text(encoding="utf-8")
    for need in (f'rel="canonical" href="{home}"', f'content="{home}og.png"'):
        if need not in html:
            errors.append(f"index.html: no {need}, so shared links would be wrong")
    want = {names["github"], names["forge"]}
    if off != want:
        errors.append(f"links off the site are {sorted(off)}, expected {sorted(want)}")
    for e in errors:
        print(e, file=sys.stderr)
    print(f"check-site: {len(pages)} pages, {len(errors)} problems")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
