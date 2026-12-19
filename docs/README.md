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
