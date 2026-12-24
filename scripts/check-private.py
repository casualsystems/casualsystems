#!/usr/bin/env python3
"""Look for private details and broken symlinks before they become public.

    python3 scripts/check-private.py [folder]      every file git would publish
    python3 scripts/check-private.py --history     and who the commits say wrote them

Finds mail addresses, phone numbers, private network addresses and host names, home folders, compiled
files, and text hidden in images. It can't know a name when it sees one. Give it those in PRIVATE_WORDS (separated by commas) or in
a file called .private-words (one to a line), which git ignores. It never prints the word it found.

Also holds CLAUDE.md to being a symlink to AGENTS.md. Standard library only.
"""

import argparse
import json
import os
import re
import struct
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit

SKIP = {
    ".git",
    ".jj",
    "node_modules",
    "dist",
    "_site",
    "tmp",
    ".astro",
    ".direnv",
    ".devenv",
}
RULES = {
    "a mail address": r"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b",
    "a phone number": r"(?<![\w.-])(?:\+\d{1,3}[ .-])?\(?\d{3}\)?[.-]\d{3}[.-]\d{4}(?![\w.-])",
    "a private network address": r"(?<![\w.])(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01])|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.\d{1,3}\.\d{1,3}(?![\w.])",
    "a private host name": r"\b[a-z0-9-]+\.(?:local|lan|internal|intranet|home\.arpa|ts\.net)\b",
    "someone's home folder": r"(?:/home/|/Users/|[A-Z]:\\Users\\)[A-Za-z][\w.-]+",
}
# Addresses that point at no one.
FINE = re.compile(
    r"@(?:users\.noreply\.github\.com|example\.(?:com|org|net))$|^noreply@"
)
COMPILED = re.compile(r"\.(?:py[co]|class|o|so|dylib|dll|exe|wasm)$")
PNG_FINE = {
    b"IHDR",
    b"PLTE",
    b"IDAT",
    b"IEND",
    b"tRNS",
    b"sRGB",
    b"sBIT",
    b"gAMA",
    b"cHRM",
    b"pHYs",
    b"bKGD",
}


def git(root, *args):
    """What git says, or None where there is no git or no repository, as in the Nix sandbox."""
    try:
        r = subprocess.run(
            ["git", "-C", str(root), *args], capture_output=True, text=True
        )
    except OSError:
        return None
    return r.stdout if r.returncode == 0 else None


def files(root):
    listed = git(root, "ls-files", "-z", "--cached", "--others", "--exclude-standard")
    if listed and (root / ".git").exists():
        return [root / f for f in listed.split("\0") if f]
    out = []
    for folder, dirs, names in os.walk(root):
        dirs[:] = [d for d in dirs if d not in SKIP]
        out += [Path(folder) / n for n in names]
    return out


def private_words(root):
    raw = os.environ.get("PRIVATE_WORDS", "").split(",")
    own = root / ".private-words"
    if own.exists():
        raw += own.read_text(encoding="utf-8").splitlines()
    return [w.strip() for w in raw if len(w.strip()) > 1]


def image(data):
    """What a picture carries besides the picture, or None."""
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        i = 8
        while i + 8 <= len(data):
            size, kind = struct.unpack(">I4s", data[i : i + 8])
            if kind not in PNG_FINE:
                return f"a {kind.decode('latin-1')} block of metadata"
            i += 12 + size
    elif data[:2] == b"\xff\xd8" and (
        b"Exif\0" in data or b"http://ns.adobe.com" in data
    ):
        return "camera or editor metadata"
    elif data[:4] == b"wOF2" and struct.unpack(">I", data[32:36])[0]:
        return "a metadata block"
    return None


def own_hosts(root):
    """Any name under the site's own domain but www: nothing else there is this site's to mention."""
    host = urlsplit(
        json.loads((root / "site.json").read_text(encoding="utf-8"))["url"]
    ).hostname
    return re.compile(rf"\b(?!www\.)[a-z0-9_-]+\.{re.escape(host)}\b", re.IGNORECASE)


def look(text, words, hosts):
    """Names of the rules a piece of text breaks."""
    # Path data is full of numbers that look like addresses. Only the two rules about numbers skip it, and
    # only where it is nothing but path data: words hidden in a d="" are still read.
    plain = re.sub(r"""\bd=(["'])[MmZzLlHhVvCcSsQqTtAaEe0-9\s,.+-]*\1""", "", text)
    for what, rule in RULES.items():
        numbers = what in ("a phone number", "a private network address")
        for m in re.finditer(rule, plain if numbers else text):
            if not (what == "a mail address" and FINE.search(m[0])):
                yield what
    for m in hosts.finditer(text):
        if not m[0].startswith("_github-pages-challenge-"):
            yield "a host under the site's own domain"
    for w in words:
        if re.search(rf"(?<![^\W_]){re.escape(w)}(?![^\W_])", text, re.IGNORECASE):
            yield "a word on your private list"


def check(root, history=False):
    bad = []
    words, hosts = private_words(root), own_hosts(root)
    link = root / "CLAUDE.md"
    if not link.is_symlink() or os.readlink(link) != "AGENTS.md":
        bad.append("CLAUDE.md is not a symlink to AGENTS.md")
    for f in files(root):
        rel = f.relative_to(root)
        if f.name == ".private-words" or not (f.exists() or f.is_symlink()):
            continue
        bad += [f"{rel}: its name has {w}" for w in look(str(rel), words, hosts)]
        if f.is_symlink():
            to = os.readlink(f)
            inside = f.resolve().is_relative_to(root.resolve())
            if os.path.isabs(to) or not f.exists() or not inside:
                bad.append(f"{rel}: a symlink that leads nowhere, or outside")
            bad += [f"{rel}: it points at {w}" for w in look(to, words, hosts)]
            continue
        if COMPILED.search(f.name):
            bad.append(f"{rel}: a compiled file, which records where it was built")
            continue
        data = f.read_bytes()
        if hidden := image(data):
            bad.append(f"{rel}: carries {hidden}")
        if b"\0" in data[:4096]:
            continue
        for n, line in enumerate(data.decode("utf-8", "replace").splitlines(), 1):
            bad += [f"{rel}:{n}: {w}" for w in look(line, words, hosts)]
    if history:
        log = git(
            root, "log", "--all", "--format=%h%x00%an%x00%ae%x00%cn%x00%ce%x00%B%x01"
        )
        if log is None:  # asked to look and couldn't: that is a failure, not a pass
            bad.append("the commits could not be read (no git here, or no repository)")
            log = ""
        for entry in filter(str.strip, log.split("\x01")):
            commit, *who, message = entry.strip().split("\0")
            for w in look(" ".join(who) + "\n" + message, words, hosts):
                bad.append(f"commit {commit}: {w}")
    return bad


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument(
        "folder", nargs="?", type=Path, default=Path(__file__).resolve().parents[1]
    )
    ap.add_argument("--history", action="store_true", help="look at commits too")
    a = ap.parse_args()
    bad = check(a.folder.resolve(), a.history)
    for b in bad:
        print(b, file=sys.stderr)
    print(f"check-private: {len(bad)} problems")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
