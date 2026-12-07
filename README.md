# best-soccer-game

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/szh1113/best-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/szh1113/best-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Quorble Cup is a complete original 5-a-side soccer game. The Ember Quorbs host the Azure Quorbs for two minutes of end-to-end football: chase the ball, pass with the mouse, shoot with lift, watch the keeper dive, and hear the crowd jump when the ball crosses the line.

Every pixel is drawn in code — the striped pitch, the nets, the two kits, the spinning ball and the jumping crowd — with a scoreboard and a clock, a goal banner, and a full-time screen with the scorers. No network, no libraries, no build step: plain Canvas 2D and vanilla JavaScript, deterministic from a fixed seed.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No network, no downloads, no build step. Or open `game/index.html` directly from the files.

- **WASD / arrow keys** — move the ringed player (Shift to sprint, stamina bar underneath)
- **Click** — kick toward the mouse: a pass when a teammate is on the aim line, a shot otherwise
- **Space** — shoot at goal · **X** — pass to the most advanced open teammate
- **Tab** — switch player (or click a teammate) · **P** — pause · **R** — restart · **M** — mute

## Layout

- `game/` — the game itself: `index.html` plus `src/` modules (config, seeded random, ball physics, players and AI, input, sound, canvas rendering, screenshot presets), plain Canvas 2D, no libraries, no network requests
- `main.ts` — the entry program (Node 22): hands `game/` and `screenshots/` in as `/output/dossier.json`
- `screenshots/` — four real renders of the game: kickoff, live play, a goal, and full time
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=0pgvyg2y&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
