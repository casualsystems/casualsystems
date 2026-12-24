#!/usr/bin/env python3
"""Write the address the site will be served at into site.json. The deploy workflow runs this.

    python3 scripts/set-address.py https://casual.systems
    python3 scripts/set-address.py https://casualsystems.github.io/casualsystems/

The scheme is always https: Pages answers http for a domain whose certificate is still on its way.
"""

import json
import re
import sys
from pathlib import Path

FILE = Path(__file__).resolve().parents[1] / "site.json"


def clean(url):
    m = re.fullmatch(
        r"(?:https?://)?((?:[a-z0-9-]+\.)+[a-z]{2,})((?:/[A-Za-z0-9._-]+)*)/?",
        url.strip(),
    )
    if not m:
        sys.exit(f"not an address this site can be served at: {url!r}")
    return f"https://{m[1]}{m[2]}"


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    site = json.loads(FILE.read_text(encoding="utf-8"))
    site["url"] = clean(sys.argv[1])
    FILE.write_text(
        json.dumps(site, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    print(f"site.json: {site['url']}")


if __name__ == "__main__":
    main()
