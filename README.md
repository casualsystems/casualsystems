<a href="https://casual.systems"><img src="https://github.com/casualsystems/casualsystems/raw/trunk/art/machine.svg" width="100%" alt="A workbench holding up a machine made of other machines: a red cabinet marked LOUDER with a cat asleep on it, a cream one marked MAYBE, a blue one marked FASTER-ISH, a toaster, a bulb in a jar, gears, a gramophone horn, a kettle and a duck. Cables loop between all of them, one of them into the cat. The only power plug lies on the bench beside a label: not plugged in to anything."></a>

<details>
<summary><b>How to work on it, how it's deployed, and the license</b></summary>

<br>

This is the source of [casual.systems](https://casual.systems): six control rooms run by one cat, one picked at random
each time. It is a static [Astro](https://astro.build) site, built and checked by a Nix flake and served by GitHub Pages.

### Visiting

The first six icons switch rooms. An address can name one, too:

| Room | Add to the address |
| --- | --- |
| Weather desk | `?desk=weather` or `?desk=1` |
| Patch bench | `?desk=patch` or `?desk=2` |
| Scratching engine | `?desk=gears` or `?desk=3` |
| Toast control | `?desk=toast` or `?desk=4` |
| Panel pals | `?desk=pals` or `?desk=5` |
| Paper view | `?desk=scenery` or `?desk=6` |

Drag or tap anything. Every control also has a real input behind it, so Tab, the arrow keys, Space and screen readers
work. The button beside the name stops everything, and it starts stopped for anyone who asks for less motion.

### Working on it with Nix

```sh
git clone https://github.com/casualsystems/casualsystems && cd casualsystems
nix develop                 # or: direnv allow
dev                         # a server that reloads as you edit
nix build                   # the finished site, in ./result
nix flake check             # everything CI checks, a real browser included
```

Without Nix, with Node 22.23.4 or later: `npm ci`, then `npm run dev`, and `npm test` before a push. The browser
checks need Linux and the flake.

[AGENTS.md](https://github.com/casualsystems/casualsystems/blob/trunk/AGENTS.md) has the rest: what is where, how to
add a room, and what not to do. It is written for people as much as for agents.

### Deploying

A push to `trunk` that passes every check goes live by itself. The
[Site workflow](https://github.com/casualsystems/casualsystems/actions/workflows/site.yml) asks GitHub Pages for the
site's address, builds for it, deploys, and then compares every file of the live site with the build. Pull requests are
checked and never deployed. It all runs on GitHub's own runners.

### License

The code, the drawings and the words are yours to use under either the
[Apache License 2.0](https://github.com/casualsystems/casualsystems/blob/trunk/LICENSE-APACHE) or the
[MIT license](https://github.com/casualsystems/casualsystems/blob/trunk/LICENSE-MIT), whichever suits you
(`Apache-2.0 OR MIT`). Unless you say otherwise, anything you send in for inclusion here is offered under both, with no
other terms.

Three things here are other people's, under their own terms: the
[B612 Mono](https://github.com/polarsys/b612) and [Instrument Sans](https://github.com/Instrument/instrument-sans) fonts
(SIL Open Font License) and GitHub's mark from [Octicons](https://github.com/primer/octicons) (MIT). Their notices are in
[licenses.txt](https://github.com/casualsystems/casualsystems/blob/trunk/public/licenses.txt).

</details>
