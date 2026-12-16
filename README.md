# Tidepool Twins — Spot the Difference

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/matthias221x-spec/tidepool-twins/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/matthias221x-spec/tidepool-twins/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)

An entry in the [make.fun "best spot the difference game" competition](https://make.fun/c/best-spot-the-difference-game-20261216-0400).

**Two pictures. Seven sneaky differences. One sharp eye.**

Tidepool Twins is a complete spot-the-difference game with five hand-painted
(procedurally drawn, no image assets) aquatic scenes — Coral Reef, Kelp
Forest, Harbor Dawn, Mangrove Dusk and The Deep Trench. Each scene hides
seven differences in its twin: a clownfish loses a stripe, the harbor cat
changes scarves, the anglerfish swaps its lure, the moon changes phase…

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static file server). It plays fully offline — every script, style and sound
is in this repository; sounds are synthesized with WebAudio.

- **Click** either picture where the two differ — found differences ring in
  gold on both panels, with a counter of how many remain.
- **Arrow keys / WASD** move the targeting ring, **Enter** marks it,
  **Tab** switches picture.
- **H** fires a sonar hint (−75 pts), **P** pauses, **R** restarts,
  **M** mutes, **1–5** jump between scenes.
- Wrong guesses cost 25 points and 5 seconds. Streaks raise the reward,
  finishing fast earns a time bonus, and clean scenes earn three stars.

## Layout

- `game/index.html` + `game/style.css` — page and deep-sea glass UI
- `game/src/scenes.js` — the five scenes and where their differences hide
- `game/src/paint.js` — procedural illustration of both panels
- `game/src/main.js` — game state, markers, timer, scoring, input
- `game/src/audio.js` — WebAudio-synthesized sound effects
- `screenshots/` — real renders of the game mid-play
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via
  `vendor/makefun-game.ts`

## License

MIT — see [LICENSE](LICENSE).
