# VibeRoll

[**Play VibeRoll**](https://ci-zhu.com/viberoll/) · [Project notes](https://ci-zhu.com/#viberoll)

Your first model has a campfire, a few tokens and an island hidden in fog. Press **PROMPT** to see what it finds. A flint tool can unlock a new craft. A hallucination that slips past the verifier can leave you paying for repairs.

Spend your discoveries on a bigger squad, cheaper attempts or better checks. Guide the island through the Stone Age, Brass & Paper, the Terminal Age and the Glass Age.

## Start playing

1. Choose **Start Game**. The **Prologue** and **How to play** are optional.
2. Enter a wish or keep the suggestion, then choose **Begin**.
3. Tap the glowing card to reveal it. Choose **Collect** to place your discovery on the map.
4. Stoke the fire for tokens. Use **Prompt** to try again. **Space** advances a reveal or starts the next prompt.

Use the magnifier to enlarge the map, then drag or scroll to inspect discoveries. **Esc** closes the current panel. In portrait mode, panels appear along the bottom as they unlock. The lightning button changes motion settings.

After the tutorial, choose **Skip & collect** to finish a repeat pull immediately. Turn on **Skip repeat pulls** below Prompt (under **Rules** on a phone) to do this automatically. Copies, upgrades, grounding and insight still count. New artifacts, relics and models always get a reveal.

The models are fictional and run on game rules. No account, payment or AI service key is required. Progress stays in this browser. You earn tokens for up to four hours away. Maintenance and prompt banking continue for up to eight hours. Clearing site data removes the save.

## Run locally

Use Node.js 24 and pnpm 11.9.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:5173/viberoll/](http://localhost:5173/viberoll/). Development mode adds a settings button with a faster clock and a sandbox.

```sh
pnpm test
pnpm lint && pnpm format:check && pnpm typecheck
pnpm build
pnpm preview
```

## Explore the code

- [Engine](src/engine/) holds the seeded TypeScript rules, content and progression. The [parity test](src/engine/__tests__/parity.test.ts) replays a session against the original version 13 engine. New games use rules version 16.
- [Game store](src/game/) connects the rules to the clock, browser saves and tutorial.
- [Interface](src/ui/), [island](src/world/), [story](src/story/) and [sound](src/audio/) render the game with React, Canvas, Three.js and Web Audio.
- [Simulator](src/sim/) plays scripted sessions without a browser. See [testing and releases](docs/README.md) for commands.

The [third-party notices](public/licenses/) cover pixelarticons, pixelfx and the bundled fonts. The production build also includes the bundled dependency licenses. Fontsource packages the typefaces locally.
