# Turbo Tumble — Coral Coast Kart Grand Prix

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/KyoruuR/kart-racer-makefun-1223/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/KyoruuR/kart-racer-makefun-1223/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A complete kart racer built for the [make.fun](https://make.fun) bounty
"Make the best kart racer game". Sunset over Coral Coast, eight karts on the
grid, three laps — and one sneaky dirt shortcut through the hairpin.

## The race

- **8 racers, 3 laps** on a pseudo-3D coastal circuit: start straight past
  the grandstand, beach sweep, lighthouse climb, cliff-top bend, the hairpin,
  coral esses and a downhill run home. You start 6th and earn the lead.
- **Drift with intent**: hold Shift into a bend, charge the meter through
  white → blue → pink, release for a boost. Clean lines beat bumping.
- **Items from floating crates**, drawn comeback-style (the further back you
  are, the spicier the draw): Chili Boost, Bubble Shield, homing Seeker
  Seed, and a Mud Pie to drop behind you. Leaders drop mud; chasers fire
  seeds; a shield blocks exactly one hit, and a hit spins you exactly once.
- **A shortcut worth finding**: the paved cut inside the hairpin is shorter
  than the bend — signposted, but you still have to commit to it.
- Rocket start off the line, lap/best-lap timing, live position, a minimap
  with every racer on it, results table, pause and restart.
- All art is drawn in code and all sound is WebAudio synth — no image or
  audio files, no network, no build step.

## Controls

| Key | Action |
| --- | --- |
| W / ↑ | Accelerate (hold through the countdown for a rocket start) |
| S / ↓ | Brake |
| A D / ← → | Steer |
| Shift | Hold to drift, release for boost |
| Space / E | Use item (or click the item slot) |
| P | Pause |
| M | Sound on/off |
| R | Restart race |

Mouse and touch work too: click START RACE, hold the left/right of the
screen to steer, tap the item slot to fire.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Any static file server pointed at `game/` works just as well; the game
plays fully offline. `main.ts` is the make.fun hand-in program: it copies
`game/` and `screenshots/` to `/output` and writes the dossier with the
vendored library (`MAKEFUN_OUTPUT_DIR=out node main.ts` locally).

## Layout

- `game/src/config.js` — tuning, palette, racers, items
- `game/src/track.js` — the Coral Coast circuit, scenery, crates, shortcut
- `game/src/race.js` — player physics, drift/boost, AI rivals, items, laps
- `game/src/render.js` — pseudo-3D road, vector karts/scenery, HUD, screens
- `game/src/audio.js` — synthesized engine, effects and music
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/shots.js` — deterministic `?shot=` screenshot scenes
- `game/src/main.js` — title → countdown → race → results state machine

MIT licensed.
