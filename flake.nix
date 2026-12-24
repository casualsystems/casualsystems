{
  description = "Casual Systems: a static Astro site, built and checked by Nix, deployed by GitHub Pages";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    git-hooks = {
      url = "github:cachix/git-hooks.nix";
      inputs.nixpkgs.follows = "nixpkgs";
    };
    flake-parts = {
      url = "github:hercules-ci/flake-parts";
      inputs.nixpkgs-lib.follows = "nixpkgs";
    };
    treefmt-nix = {
      url = "github:numtide/treefmt-nix";
      inputs.nixpkgs.follows = "nixpkgs";
    };
  };

  outputs =
    inputs@{ flake-parts, ... }:
    flake-parts.lib.mkFlake { inherit inputs; } {
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "x86_64-darwin"
        "aarch64-darwin"
      ];

      imports = [
        inputs.treefmt-nix.flakeModule
        inputs.git-hooks.flakeModule
        ./nix/checks.nix
        ./nix/bombadil.nix
        ./nix/treefmt.nix
      ];

      perSystem =
        {
          pkgs,
          self',
          config,
          ...
        }:
        let
          inherit (pkgs) lib;
          treefmtWrapper = config.treefmt.build.wrapper;
          # site.json names the site once; the package and the Astro site both read it.
          site = builtins.fromJSON (builtins.readFile ./site.json);
          # Only what the build reads, so editing the README, CI or scripts does not rebuild the site.
          siteSrc = lib.fileset.toSource {
            root = ./.;
            fileset = lib.fileset.unions [
              ./package.json
              ./package-lock.json
              ./astro.config.mjs
              ./tsconfig.json
              ./vitest.config.ts
              ./site.json
              ./src
              ./public
              ./tests
              # a unit test holds the workflow to GitHub's own runners
              ./.github/workflows/site.yml
              # and another holds the README to what a profile page needs
              ./README.md
              ./AGENTS.md
              ./LICENSE-APACHE
              ./LICENSE-MIT
              ./art
            ];
          };
          npmRoot = lib.fileset.toSource {
            root = ./.;
            fileset = lib.fileset.unions [
              ./package.json
              ./package-lock.json
            ];
          };
          npmBuild =
            {
              pname,
              buildPhase ? null,
              installPhase,
            }:
            pkgs.buildNpmPackage (
              {
                inherit pname installPhase;
                version = "0.1.0";
                src = siteSrc;
                # importNpmLock derives the dependency fetch from package-lock.json,
                # so there is no npmDepsHash to keep in sync.
                npmDeps = pkgs.importNpmLock { inherit npmRoot; };
                npmConfigHook = pkgs.importNpmLock.npmConfigHook;
                nodejs = pkgs.nodejs_24;
                env.ASTRO_TELEMETRY_DISABLED = "1";
              }
              // (if buildPhase == null then { } else { inherit buildPhase; })
            );
        in
        {
          # nix/checks.nix builds its checks with the same helper and reads the same site.json.
          _module.args = { inherit npmBuild site; };

          packages.default = npmBuild {
            pname = site.name;
            installPhase = ''
              runHook preInstall
              cp -r dist $out
              runHook postInstall
            '';
          };

          # The hooks the shell installs. They run in the working tree, not in a sandbox: the check on
          # commit authors needs git, and checks.private and checks.treefmt already cover the files.
          pre-commit.check.enable = false;
          pre-commit.settings.hooks = {
            treefmt = {
              enable = true;
              package = treefmtWrapper;
            };
            # Before a commit, and before a push for the commits' own authors: later is too late.
            private = {
              enable = true;
              entry = "python3 scripts/check-private.py --history";
              language = "system";
              pass_filenames = false;
              always_run = true;
              stages = [
                "pre-commit"
                "pre-push"
              ];
            };
          };

          # A plain shell, so that the whole flake evaluates without --impure.
          devShells.default = pkgs.mkShell {
            packages = [
              pkgs.nodejs_24
              pkgs.python3
              (pkgs.writeShellScriptBin "dev" "npm run dev")
              (pkgs.writeShellScriptBin "build" "npm run build")
              (pkgs.writeShellScriptBin "check-site" "npm run build && python3 scripts/check-site.py dist")
              (pkgs.writeShellScriptBin "test-browser" (
                if pkgs.stdenv.hostPlatform.isLinux then
                  "npm run build && npm run test:bombadil"
                else
                  "echo 'test-browser: Bombadil runs on Linux only (nix flake check runs it there).' >&2; exit 1"
              ))
              (pkgs.writeShellScriptBin "check-deploy" ''python3 scripts/check-deploy.py "$@"'')
            ];

            env = {
              ASTRO_TELEMETRY_DISABLED = "1";
            }
            # Bombadil drives this Chromium. nixpkgs builds Chromium for Linux
            # only, and the browser properties are run on Linux only.
            // lib.optionalAttrs pkgs.stdenv.hostPlatform.isLinux {
              CHROME = lib.getExe pkgs.chromium;
            };

            shellHook = ''
              ${config.pre-commit.installationScript}
              # The packages the lock file names, when they are missing or the lock file is newer.
              if [ -f package-lock.json ]; then
                if [ ! -d node_modules ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
                  npm ci
                fi
              fi
              echo "${site.url} dev environment"
              echo "  dev          - Astro dev server"
              echo "  build        - build the site to dist/"
              echo "  check-site   - build, then check links, headings and icon names"
              echo "  test-browser - build, then run the Bombadil browser properties"
              echo "  check-deploy - check that ${site.url} serves dist/ and its 404 page"
            ''
            + lib.optionalString (!pkgs.stdenv.hostPlatform.isLinux) ''
              echo "  (Bombadil runs on Linux only: test-browser is off here)"
            '';
          };

          checks.build = self'.packages.default;

          checks.astro-check = npmBuild {
            pname = "${site.name}-astro-check";
            buildPhase = ''
              runHook preBuild
              npm run check
              runHook postBuild
            '';
            installPhase = ''
              runHook preInstall
              touch $out
              runHook postInstall
            '';
          };
        };
    };
}
