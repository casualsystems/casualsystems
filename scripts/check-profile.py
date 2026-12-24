#!/usr/bin/env python3
"""Is the organization's profile page following this repository's README?

    python3 scripts/check-profile.py casualsystems

GitHub shows <organization>/.github/profile/README.md on the organization's page. A scheduled workflow in
that repository copies README.md from here once a day. GitHub switches a scheduled workflow off after 60
days without activity in its repository, so this looks, on every push here, at whether it is still on.

Passes if the two are the same, or differ while the copying is switched on and working. Passes too, with a
warning, if GitHub can't be asked. GH_TOKEN is used if set; both
repositories are public, so any token will do.
"""

import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]


def api(path, accept="application/vnd.github+json"):
    req = urllib.request.Request(
        f"https://api.github.com/{path}",
        headers={"Accept": accept, "User-Agent": "casualsystems-profile-check"},
    )
    if os.environ.get("GH_TOKEN"):
        req.add_header("Authorization", f"Bearer {os.environ['GH_TOKEN']}")
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise


def verdict(ours, theirs, state, last, owner):
    """(ok, what to say). theirs is None if there is no copy, state is None if there is no workflow,
    last is how its newest finished run ended."""
    page = f"https://github.com/{owner}/.github/actions/workflows/profile.yml"
    if theirs is None or state is None:
        return (
            True,
            f"{owner}/.github isn't set up yet. AGENTS.md says how, under The organization's profile page.",
        )
    if state != "active":
        return (
            False,
            f"GitHub has switched the daily copy off ({state}). Open {page}, press Enable workflow, then Run workflow.",
        )
    if ours == theirs:
        return True, "the organization page matches README.md"
    if last not in (None, "success"):
        return (
            False,
            f"the organization page is behind README.md and the last copy failed ({last}): {page}",
        )
    return (
        True,
        f"the organization page is behind README.md and will follow within a day. To hurry it: {page}, Run workflow.",
    )


def main():
    owner = sys.argv[1]
    flow = api(f"repos/{owner}/.github/actions/workflows/profile.yml")
    runs = api(
        f"repos/{owner}/.github/actions/workflows/profile.yml/runs?status=completed&per_page=1"
    )
    runs = json.loads(runs)["workflow_runs"] if runs else []
    ok, say = verdict(
        (HERE / "README.md").read_bytes(),
        api(
            f"repos/{owner}/.github/contents/profile/README.md",
            "application/vnd.github.raw+json",
        ),
        json.loads(flow)["state"] if flow else None,
        runs[0]["conclusion"] if runs else None,
        owner,
    )
    print(f"::{'notice' if ok else 'error'}::{say}")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError) as e:
        print(f"::warning::couldn't ask GitHub about the organization page: {e}")
