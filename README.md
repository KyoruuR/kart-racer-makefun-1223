# Turbo Tumble: 12 Racers, 4 Tracks, 8 Items — Drift-Boost Sunset Cup Kart GP

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/KyoruuR/kart-racer-makefun-1223/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/KyoruuR/kart-racer-makefun-1223/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

A complete kart racer built for the [make.fun](https://make.fun) bounty
"Make the best kart racer game". Twelve karts, four circuits, eight items,
one Sunset Cup — drift to charge a boost while the pack behind you is armed.

## The cup

- **12 racers, 4 tracks, 3 laps each**: Coral Coast (sunset beach GP),
  Mangrove Maze (jungle esses), Volcano Ridge (cliff hairpins) and
  Moonlit Pier (night boardwalk). Pick a circuit on the title screen
  (click a card or press 1–4); cup points (15-12-10-8-7-6-5-4-3-2-1-0)
  carry across all four races to crown a cup champion. You start 8th
  and earn the lead.
- **Drift with intent**: hold Shift into a bend, charge the meter through
  white → blue → pink, release for a boost. Clean lines beat bumping.
- **8 items from floating crates** (five rows of four per lap), drawn
  comeback-style — the further back you are, the spicier the draw:
  Chili Boost, Bubble Shield, homing Seeker Seed, Mud Pie, Seed Trio
  (three seekers, three targets), Storm Surge (slows every kart ahead),
  Magnet Pull (drags you up to the kart ahead) and Ghost Pepper (phase
  through rivals at full speed). Leaders drop mud; chasers fire seeds;
  a shield blocks exactly one hit, and a hit spins you exactly once.
- **A shortcut on every track**: the paved cut inside the big bend is
  shorter than the bend — signposted, but you still have to commit.
- Rocket start, live 12-racer standings panel with gaps, lap/best-lap
  timing, minimap with every racer, big FINAL LAP banner, always-on
  drift/boost meter, cup results table, pause and restart.
- All art is drawn in code and all sound is WebAudio synth — no image or
  audio files, no network, no build step.

## Controls

| Key | Action |
| --- | --- |
| 1–4 | Pick circuit (title screen) |
| W / ↑ | Accelerate (hold through the countdown for a rocket start) |
| S / ↓ | Brake |
| A D / ← → | Steer |
| Shift | Hold to drift, release for boost |
| Space / E | Use item (or click the item slot) |
| P | Pause |
| M | Sound on/off |
| R | Restart race |

Mouse and touch work too: click a circuit card and START CUP RACE, hold
the left/right of the screen to steer, tap the item slot to fire.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Any static file server pointed at `game/` works just as well; the game
plays fully offline. `main.ts` is the make.fun hand-in program: it copies
`game/` and `screenshots/` to `/output` and writes the dossier with the
vendored library (`MAKEFUN_OUTPUT_DIR=out node main.ts` locally).

## Layout

- `game/src/config.js` — tuning, palette, 12 racers, 8 items, cup points
- `game/src/track.js` — the 4 Sunset Cup circuits, scenery, crates, shortcuts
- `game/src/race.js` — player physics, drift/boost, AI rivals, items, cup points
- `game/src/render.js` — pseudo-3D road, vector karts/scenery, standings HUD, screens
- `game/src/audio.js` — synthesized engine, effects and music
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/shots.js` — deterministic `?shot=` screenshot scenes
- `game/src/main.js` — title → countdown → race → cup results state machine

MIT licensed.
