{
  perSystem = _: {
    treefmt = {
      projectRootFile = "flake.nix";
      programs.nixfmt.enable = true;
      programs.prettier.enable = true;
      programs.ruff-format.enable = true;
      # Shipped verbatim or generated: never reformat. Mirrored in .prettierignore.
      settings.global.excludes = [
        "public/*.txt"
        "**/package-lock.json"
        "*.woff2"
        "*.svg"
        "*.md"
      ];
    };
  };
}
