{ self, ... }:
{
  perSystem =
    {
      pkgs,
      self',
      npmBuild,
      site,
      ...
    }:
    {
      # Unit tests (vitest) against the locked deps; no network needed.
      checks.unit = npmBuild {
        pname = "${site.name}-unit";
        buildPhase = ''
          runHook preBuild
          export CI=1
          npm test
          runHook postBuild
        '';
        installPhase = ''
          runHook preInstall
          touch $out
          runHook postInstall
        '';
      };

      # Same-site links resolve, every page has a title and one h1, every icon has a name, and the
      # only links off the site are the two in site.json.
      checks.site-links = pkgs.runCommand "site-links" { nativeBuildInputs = [ pkgs.python3 ]; } ''
        python3 -I ${./../scripts/check-site.py} ${self'.packages.default} ${./../site.json}
        echo ok > $out
      '';

      # The CSP forbids inline script and style, and the browser blocks them
      # silently: turn that into a build failure.
      checks.csp-output = pkgs.runCommand "csp-output" { } ''
        set -euo pipefail
        site=${self'.packages.default}
        status=0
        for f in $(find "$site" -name '*.html'); do
          if grep -q '<style' "$f"; then echo "csp-output: <style> in $f" >&2; status=1; fi
          if grep -q ' style=' "$f"; then echo "csp-output: style= in $f" >&2; status=1; fi
          if grep -oE '<script[^>]*>' "$f" | grep -v 'application/ld+json' | grep -vq ' src='; then
            echo "csp-output: inline <script> in $f" >&2; status=1
          fi
          if grep -qE ' on[a-z]+=' "$f"; then echo "csp-output: inline event handler in $f" >&2; status=1; fi
        done
        [ "$status" -eq 0 ]
        echo ok > $out
      '';

      # Nothing private in the files, and CLAUDE.md is still a symlink. Planted slips prove it looks.
      checks.private = pkgs.runCommand "private" { nativeBuildInputs = [ pkgs.python3 ]; } ''
        python3 -I ${self}/scripts/check-private.py ${self}
        cp -r ${self} src && chmod -R u+w src
        printf 'someone@corp.%s 192.168.%s /home/%s box.casual.%s\n' io 1.4 bob systems > src/notes.txt
        rm src/CLAUDE.md && ln -s gone src/CLAUDE.md
        touch src/notes.pyc
        if python3 -I src/scripts/check-private.py src 2> found; then
          echo "check-private missed the planted slips" >&2; exit 1
        fi
        for slip in 'a mail address' 'a private network address' 'home folder' 'own domain' 'compiled file' 'leads nowhere'; do
          grep -q "$slip" found || { echo "check-private missed $slip" >&2; exit 1; }
        done
        echo ok > $out
      '';

      # site.json "listed" decides whether search engines are let in. Unlisted: every page says noindex
      # and robots.txt disallows all. Listed: neither is left behind. Never a mail address either way
      # (licenses.txt carries other people's notices word for word, so it is not searched).
      checks.robots = pkgs.runCommand "robots" { } ''
        set -euo pipefail
        site=${self'.packages.default}
        listed=${if site.listed then "1" else "0"}
        status=0
        for f in $(find "$site" -name '*.html'); do
          has=0; grep -q 'name="robots" content="noindex' "$f" && has=1
          # The not-found page has no address of its own, so it says noindex whatever site.json says.
          if [ "$(basename "$f")" = 404.html ]; then
            if [ "$has" = 0 ]; then echo "robots: no noindex on $f" >&2; status=1; fi
            continue
          fi
          if [ "$has" = "$listed" ]; then echo "robots: noindex on $f disagrees with site.json" >&2; status=1; fi
        done
        has=0; grep -qx 'Disallow: /' "$site/robots.txt" && has=1
        if [ "$has" = "$listed" ]; then echo "robots: robots.txt disagrees with site.json" >&2; status=1; fi
        if grep -rIqE --exclude=licenses.txt '[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}' "$site"; then
          echo "robots: mail address in output" >&2; status=1
        fi
        [ "$status" -eq 0 ]
        echo ok > $out
      '';
    };
}
