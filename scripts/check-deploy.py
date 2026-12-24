#!/usr/bin/env python3
"""Check that the live site is this build.

    python3 scripts/check-deploy.py [--base URL] [--dist _site] [--timeout 600]

Waits until every file of the build is served byte for byte, then checks that an address the site
doesn't have answers 404 with the site's own page. The base address defaults to site.json's address.
Standard library only.
"""

import argparse
import json
import sys
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

SITE = json.loads(
    (Path(__file__).resolve().parents[1] / "site.json").read_text(encoding="utf-8")
)


def get(url):
    """(status, body) for a GET; an HTTP error is an answer, not an exception."""
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": f"{SITE['name']}-deploy-check/1",
            "Cache-Control": "no-cache",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()
    except (urllib.error.URLError, TimeoutError) as e:
        return 0, str(e).encode()


def stale(base, dist):
    """Paths of the build that the site doesn't serve as built."""
    out = []
    for f in sorted(p for p in dist.rglob("*") if p.is_file()):
        path = "/" + f.relative_to(dist).as_posix()
        url = path[: -len("index.html")] if path.endswith("/index.html") else path
        status, body = get(base + url)
        if status != 200 or body != f.read_bytes():
            out.append(f"{url} (HTTP {status}, {len(body)} bytes)")
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--base", default=SITE["url"])
    ap.add_argument("--dist", type=Path, default=Path("dist"))
    ap.add_argument("--timeout", type=int, default=600)
    a = ap.parse_args()
    base, dist = a.base.rstrip("/"), a.dist.resolve()
    if not (dist / "index.html").exists():
        sys.exit(f"no build in {dist}")
    end = time.monotonic() + a.timeout
    while left := stale(base, dist):
        if time.monotonic() > end:
            sys.exit(f"{base} does not serve this build: {', '.join(left)}")
        print(f"waiting for {len(left)} files, first {left[0]}", flush=True)
        time.sleep(15)
    status, body = get(f"{base}/no-such-page-{uuid.uuid4().hex[:12]}")
    if status != 404 or b"<title>Not found" not in body:
        sys.exit(
            f"{base}: a missing page answers {status}, without the site's 404 page"
        )
    print(f"{base}: serves this build, and its own 404 page")


if __name__ == "__main__":
    main()
