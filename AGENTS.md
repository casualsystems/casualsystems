# Managing this repository

For anyone working here, coding agents included. `CLAUDE.md` is a symlink to this file: edit this one.

A static Astro site: one canvas, six "desks", eight icons, one pause button. `README.md` is also the organization's
profile page, so it is written for visitors. Everything about running the repository is here.

## Rules

- `trunk` is the main branch. Never create or push `main`. A push to `trunk` publishes the site.
- This repository is public. No names, mail addresses, employers, host names, network addresses or other projects, in
  files, images or commits. `scripts/check-private.py` looks for the usual slips; it can't know what is private.
- Commits are signed `Casual Systems <casualsystems@users.noreply.github.com>`, set for this repository only (below). GitHub
  still shows which account pushed and which one started a workflow. No setting hides that.
- `runs-on` is always `ubuntu-latest`. Never a self-hosted runner and never `pull_request_target`: a pull request from a
  fork runs its author's code.
- The only links off the site are the two in `site.json`.
- Only the cat, the duck and the panel pals have faces. Not the toaster, the moon, the gears, the toast, the suns, the
  cloud or the fern pot. On purpose.
- The two icons on the right, GitHub and 2¹⁴, stay as they are.
- No inline `<script>`, `<style>` or `style=""` in the pages: the content policy blocks them silently. Setting
  `element.style.left` from a script is fine.
- Every link and picture in `README.md` is a full address, because its bytes are shown from two repositories.

## Commands

| To | Run | Without Nix |
| --- | --- | --- |
| Start | `nix develop` or `direnv allow` | `npm ci` |
| Edit with live reload | `dev` | `npm run dev` |
| Build into `dist/` | `build` | `npm run build` |
| Test: rules, desks, and the built page | `npm test` | the same (it builds first) |
| Check types | `npm run check` | the same |
| Check the built pages' links and names | `check-site` | `python3 scripts/check-site.py` |
| Look for private details and broken symlinks | `python3 scripts/check-private.py` | the same |
| Drive it in Chromium with Bombadil | `test-browser` (Linux) | not available |
| Format | `nix fmt` | `npx prettier@3 --write .` |
| Everything, as CI does it | `nix flake check` | the rows above |

Before a push to `trunk`: `nix flake check`, or at least `npm test`, `npm run check` and the two Python
scripts. Push only when they pass.

To check for words only you know to be private (a surname, a machine's name), put them one to a line in
`.private-words`, which git ignores, or in the `PRIVATE_WORDS` variable, separated by commas. Never write them into a test.

Before the first commit in a new clone:

```sh
git config user.name "Casual Systems"
git config user.email "casualsystems@users.noreply.github.com"
```

Inside the Nix shell, a hook runs the private-details check, on files and on commit authors, before each commit and push. The
same check in CI is only a second look: by then the push is public.

With jj (`jj git init --colocate`), say who you are again, because jj signs commits from its own settings, not git's:

```sh
jj config set --repo user.name "Casual Systems"
jj config set --repo user.email "casualsystems@users.noreply.github.com"
jj metaedit --update-author  # the working copy was made before the two lines above
jj config set --repo git.private-commits \
  "~(author_email(exact:'casualsystems@users.noreply.github.com') & committer_email(exact:'casualsystems@users.noreply.github.com'))"
```

The last line makes jj refuse to push a commit signed by anyone else. It doesn't read files or messages, and jj runs no
hooks, so nothing else checks a commit or a push for you. Run the check yourself, then push the `trunk` bookmark:

```sh
python3 scripts/check-private.py --history && jj git push --bookmark trunk
```

## What is where

| Path | What it is |
| --- | --- |
| `site.json` | Name, address, title, description, the two links, and `listed` (whether search engines are let in). |
| `src/lib/desks.ts` | The six desks: order, names, descriptions, and how one is chosen from an address. |
| `src/lib/icons.ts` | The eight icons, on a 26 unit square (GitHub's on its own 24). |
| `src/scripts/main.js` | The clock, the canvas, pointers, the inputs behind the controls, and switching. |
| `src/scripts/kit.js`, `core.js` | Shared parts (controls, cat, duck, toast, windows, label tape) and drawing helpers. |
| `src/scripts/desks/` | One file per desk. |
| `src/pages/`, `src/layouts/`, `src/styles/` | The page, the not-found page, the head with its content policy, the CSS. |
| `public/` | `og.png` (shown when the address is shared), the tab icon, `robots.txt`, other people's licenses. |
| `art/sleeping-cat.svg` | The drawing in the README. It has its own background, so it suits light and dark pages. It moves only for people who allow motion. |
| `tests/unit/desks.test.ts` | Every desk at many sizes on a canvas that throws on bad numbers. |
| `tests/unit/page.test.ts` | The built page in jsdom: clicks, fingers, inputs, sizes, faults. |
| `tests/bombadil/` | Properties that must hold in a real browser while Bombadil clicks around. |
| `scripts/`, `nix/`, `.github/workflows/site.yml` | The checks, and the one workflow. |

## How a desk becomes a page

A desk is a function that takes a width and a height and returns a scene:

| Part | What it is for |
| --- | --- |
| `cs` | The controls, made with `ctl`: knob, fader, lever, flip, button, gauge or crank. `v` is where one is set (0 to 1), `s` is where it has sprung to. Draw from `s`. Give `name` if the label would puzzle someone who can't see it, and `words` for a knob with positions. |
| `extras` | Everything else a finger can do, so that a keyboard can too: `{ name, tap: () => [x, y] }`, or a slider with `words`, `at`, `set` and `where`. |
| `step(dt)` | Move time on. Always called with a sixtieth of a second. |
| `draw(g, t, name)` | Draw everything. Call `name()` where the label tape goes. No state changes here. |
| `tap(x, y)`, `grab(x, y)`, `look(x, y)`, `auto(random)` | Optional: a tap that hit no control, something to drag, where the pointer is, and what to do when nobody is about. |
| `hint` | Where the "go on, turn something" bubble points. |
| `dark` | True if the wall is light enough to need dark icons. |

`main.js` lays an invisible real input over each control. Fingers go through to the canvas, while the keyboard and screen
readers get the input. It lays desks out between 320 by 300 and about 1800 by 860 and scales the result, so a desk
never sees an extreme size. Below 480 by 480 the page scrolls instead of shrinking: there a finger on bare wall scrolls,
and a finger that starts on a dial or a cable works it. Beside a notch the canvas runs on under it, with the desk's
edges stretched, while the desk itself stays clear.

A dial that turns by itself (nobody about) doesn't change its input's value until a hand or a key next moves something,
and once a keyboard or a screen reader has used an input, nothing turns by itself again.

To add a desk: write the function, then add it to `MAKE` in `main.js`, `DESKS` in `desks.ts`, `DESK_ICONS` in `icons.ts` and
the table in `README.md`. The tests fail until the first three agree. The icon row is full at 320 pixels, so a seventh
desk needs the row to be rethought first.

After changing how anything looks, look at it at 320 by 568, 390 by 844, 844 by 390, 1440 by 900 and 3440 by 1440, with the
dials at both ends. Text on tape and icons must keep a contrast of 4.5 and 3 to 1.

If the weather desk changes much, make `public/og.png` again (1200 by 630, no icons), and keep its metadata empty.

## Deploying

Every push to `trunk` runs `.github/workflows/site.yml`: check, build, deploy, compare the live site with the build. A pull
request gets the first two.

**The address.** The workflow asks Pages where the site lives and builds for that, so moving between
`casualsystems.github.io/casualsystems` and `casual.systems` needs no commit. It does need a new run: after changing the
domain in the settings, open the workflow and press **Run workflow**, or the page will look for its files in the old
place. `url` in `site.json` is what local builds and pull requests use.

**If the last job fails** while the deploy worked, the live site isn't serving the build yet. The usual cause is DNS that
hasn't settled or a certificate still being issued. Run that job again later.

### The first push

In this order. Until the last step the `live` job may be red, which only means DNS or the certificate isn't ready.

1. Create two empty public repositories: `casualsystems` and `.github`. No README or license from GitHub's form.
2. Here, in Settings > Pages, set the source to **GitHub Actions**. Without it the build stops at "Ask Pages for the address".
3. Verify the domain for the organization, then set it as this repository's custom domain, then add the DNS records.
4. Push the `.github` repository, then this one, both to `trunk`. The first branch pushed becomes the default.
5. When GitHub offers it, turn on **Enforce HTTPS**, and run the workflow once more.

If the custom domain can't be saved before there is a site, push first and set it after, then run the workflow again.

### Settings

| Where | What |
| --- | --- |
| Organization > Settings > Pages | Verify `casual.systems`: GitHub gives a TXT record, and it stays in DNS for good. |
| This repository > Settings > Pages | Source: **GitHub Actions**. Custom domain: `casual.systems`. Then **Enforce HTTPS**, once offered (up to a day). |
| DNS, after both | `casual.systems` A `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`; optional AAAA `2606:50c0:8000::153` to `2606:50c0:8003::153`; `www` CNAME `casualsystems.github.io`. Never a wildcard. |
| Organization > Settings > Actions > Runner groups | Self-hosted runners not available to public repositories (the default). |
| This repository > Settings > Actions > General | Require approval for workflow runs from all outside contributors. |

Sources:
[verifying a domain](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages),
[custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site),
[runners and public repositories](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/manage-access).

## The organization's profile page

GitHub shows `profile/README.md` from the public repository `.github`
([docs](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/customizing-your-organizations-profile)).
That file is a copy of `README.md` here. A workflow over there fetches it once a day and commits it if it changed: both
repositories are public, so no token is stored anywhere. The drawing isn't copied, only linked.

- **It lags** by up to a day. To hurry it: `.github` > Actions > Profile > **Run workflow**.
- **It can stop.** GitHub switches a scheduled workflow off after
  [60 days](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) without
  activity in its repository. Every push here checks for that, and the job "Is the organization page still following?"
  fails and says which two buttons to press. The site is deployed either way.
- **It can fail**: a rule that blocks the bot's push, or a repository that has moved. The same job fails and links the run.
- **It refuses** a file that doesn't start with the drawing, so a bad fetch can't blank the page.

Never edit the copy: the next run overwrites it.
