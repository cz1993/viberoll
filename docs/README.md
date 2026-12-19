# Testing and releases

The engine owns progression. Keep changes to random draws covered by tests with fixed seeds. Preserve old save files through the migration in `src/game/save.ts`. A save uses the key `viberoll.save.v1` in local storage.

## Balance checks

- `pnpm content:lint` checks game text. Blocking issues also fail the test suite.
- `pnpm sim` writes an eight-hour simulation over five seeds to `docs/balance-report.md`.
- `pnpm sim:first` measures early play. `pnpm sim:away` compares time away under several schedules.

## Publish a build

1. Run the checks in the [README](../README.md). Use a new package version for each release.
2. Run `pnpm package:site`. It builds the game for `/viberoll/` and packages the static files in `dist/viberoll-web-<version>.tgz`.
3. Run `pnpm preview`. In a fresh browser profile, start the game, collect a discovery, prompt again and reload. Check that your island returns and that scripts, styles and license files load under `/viberoll/`.
4. Attach the archive to the corresponding GitHub release for the reviewed commit. Update the versioned archive URL and npm lockfile in [ci-zhu-profile](https://github.com/cz1993/ci-zhu-profile). Test the combined site before deploying it.

To roll back, restore the last working archive URL and lockfile and deploy the profile again. Check that the earlier version can read current saves before rolling back a save format change.

## Pull and artwork checks

Run `pnpm art:build` after changing the drawings in `src/ui/art/`. Commit the regenerated `inventory.png` alongside the source. The inventory tests compare its decoded pixels to every artifact, relic and model and check for duplicate images.

For the browser regression, run `pnpm exec playwright install chromium webkit` once. Run `pnpm build` and `pnpm test:pulls`. The check serves the built game on loopback and opens fresh browser contexts with seeded saves. It collects Starfall alloy, rolls another Until budget, checks map centering and tries both ways of skipping repeat pulls. The WebKit case simulates a failed card flight. Set `CHROME_CHANNEL=chrome` to use an installed Chrome for the Chromium cases.
