# Bombadil (property-based browser testing) as a flake package and check.
#
# The npm package @antithesishq/bombadil ships static binaries for linux-x64, linux-arm64 and
# darwin-arm64 inside its tarball. The tarball's URL and sha512 are read from package-lock.json,
# so the fixed-output fetch is pinned to exactly what npm installs and a lockfile bump (Renovate)
# moves both together.
{
  perSystem =
    {
      pkgs,
      lib,
      self',
      ...
    }:
    let
      lock = (builtins.fromJSON (builtins.readFile ./../package-lock.json)).packages;
      entry = lock."node_modules/@antithesishq/bombadil";
      binary =
        {
          x86_64-linux = "bombadil-linux-x64";
          aarch64-linux = "bombadil-linux-arm64";
          aarch64-darwin = "bombadil-darwin-arm64";
        }
        .${pkgs.stdenv.hostPlatform.system} or null;

      bombadil = pkgs.stdenvNoCC.mkDerivation {
        pname = "bombadil";
        inherit (entry) version;
        src = pkgs.fetchurl {
          url = entry.resolved;
          hash = entry.integrity;
        };
        sourceRoot = "package";
        dontConfigure = true;
        dontBuild = true;
        dontStrip = true;
        installPhase = ''
          runHook preInstall
          install -Dm755 binaries/${binary} $out/bin/bombadil
          runHook postInstall
        '';
        doInstallCheck = true;
        installCheckPhase = ''
          $out/bin/bombadil --version | grep -F ${entry.version}
        '';
        meta = {
          description = "Property-based testing for web UIs (prebuilt static binary from npm)";
          homepage = "https://github.com/antithesishq/bombadil";
          license = lib.licenses.mit;
          mainProgram = "bombadil";
          sourceProvenance = [ lib.sourceTypes.binaryNativeCode ];
          platforms = [
            "x86_64-linux"
            "aarch64-linux"
            "aarch64-darwin"
          ];
        };
      };

      # What tests/bombadil/run.mjs reads: the specification and the local server. The site itself is packages.default.
      testSrc = lib.fileset.toSource {
        root = ./..;
        fileset = lib.fileset.unions [
          ./../tests/bombadil
          ./../tests/e2e
          ./../site.json
        ];
      };
    in
    lib.mkMerge [
      (lib.mkIf (binary != null) { packages.bombadil = bombadil; })

      # The browser properties against the built site, with the flake-pinned Chromium, inside
      # the build sandbox (loopback only). nixpkgs builds Chromium for Linux only.
      (lib.mkIf pkgs.stdenv.hostPlatform.isLinux {
        checks.bombadil =
          pkgs.runCommand "bombadil-check"
            {
              nativeBuildInputs = [ pkgs.nodejs_24 ];
              BOMBADIL = lib.getExe bombadil;
              CHROME = lib.getExe pkgs.chromium;
              BOMBADIL_TIME_LIMIT = "180s";
              # rustls in Bombadil reads a CA bundle even for http://127.0.0.1; the sandbox has none.
              SSL_CERT_FILE = "${pkgs.cacert}/etc/ssl/certs/ca-bundle.crt";
              FONTCONFIG_FILE = pkgs.makeFontsConf { fontDirectories = [ pkgs.dejavu_fonts ]; };
            }
            ''
              export HOME=$TMPDIR/home XDG_CONFIG_HOME=$TMPDIR/home/.config XDG_CACHE_HOME=$TMPDIR/home/.cache
              mkdir -p $HOME
              cp -r ${testSrc} src && chmod -R u+w src
              cd src
              node tests/bombadil/run.mjs ${self'.packages.default}
              mkdir -p $out
              cp tmp/bombadil-*/visited.json $out/
            '';
      })
    ];
}
