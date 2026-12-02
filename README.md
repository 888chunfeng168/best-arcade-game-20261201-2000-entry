# Nova Harvest

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/888chunfeng168/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/888chunfeng168/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**Nova Harvest** is an original arcade game built for the [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty on [make.fun](https://make.fun).

You pilot the last harvester ship, LUMEN-9, inside a collapsing starfield. Ember drones swarm in from every edge; shatter them and they burst into star shards. Shards are points — chain kills fast to raise your combo multiplier, graze danger for bonus points, and spend a nova bomb when the swarm closes in. Each wave adds faster drones, new enemy types, and tighter spawn patterns. Three lives, one high score.

## How to play

| Control | Action |
| --- | --- |
| WASD / arrow keys | Fly |
| Mouse | Aim |
| Hold click or SPACE | Fire |
| B | Nova bomb (clears the screen) |
| P | Pause |
| M | Mute |
| R / click | Restart after game over |

## The enemies

- **Ember** — chases you, weaving as it closes in.
- **Spinner** — keeps its distance, circles, and shoots.
- **Splitter** — slow and tough; shatters into two fast minis.
- **Mini** — small, fast, and everywhere once a splitter pops.

## Pickups

- **S — Shield**: absorbs one hit.
- **B — Nova**: +1 nova bomb, up to 3.
- **O — Overdrive**: double fire rate for 8 seconds.

## Scoring

- Kills pay their base value times the combo multiplier (up to x12); the combo window is 3.5 seconds.
- Shards are worth 10 points each, times the multiplier.
- Grazing an enemy hull or bullet without dying pays 25, times the multiplier.
- Clearing a wave pays a 250-point bonus, times the multiplier.

## Run it

No build step, no network, no downloads. Serve `game/` with any static server and open it in a desktop browser:

```sh
node serve.ts
# then open http://localhost:8080
```

Screenshots of the game at its best are in `screenshots/` (cover first). The hand-in program is `main.ts` at the repository root — it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; `game/style.css` — page chrome.
- `game/src/config.js` — every tuning number in one place.
- `game/src/audio.js` — all sound synthesized live with WebAudio.
- `game/src/input.js` — keyboard and mouse state.
- `game/src/entities.js` — player, enemies, bullets, shards, pickups, particles.
- `game/src/waves.js` — the wave director: budgets and spawn patterns.
- `game/src/render.js` — canvas drawing: starfield, sprites, HUD, screens.
- `game/src/game.js` — the state machine and the update step.
- `game/src/shots.js` — deterministic screenshot staging (`?shot=start|play|storm|end`).
- `game/src/main.js` — bootstrap and the frame loop.
- `main.ts` — the hand-in program; `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## License

MIT — see [LICENSE](LICENSE).
