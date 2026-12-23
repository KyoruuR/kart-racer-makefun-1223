// Deterministic screenshot scenes (?shot=cover|grid|drift|finish|title).
// Each one arranges a real race state — the same simulation and renderer
// a player sees — so screenshots are honest renders of the game.
import { TOTAL_LAPS, CUP_POINTS } from './config.js';
import { spawnFx, awardCupPoints } from './race.js';

function place(state, playerFrac, lap, rivalOffsets) {
  const L = state.track.length, p = state.player;
  p.dist = (lap - 1) * L + playerFrac * L;
  p.lap = lap;
  state.rivals.forEach((r, i) => {
    const off = rivalOffsets[i % rivalOffsets.length];
    r.dist = p.dist + off.dz;
    r.x = off.x; r.lane = off.x;
    r.speed = 7800;
    r.spin = off.spin || 0;
    r.slowT = off.slow || 0;
  });
}

export function setupShot(state, shot) {
  const p = state.player;
  state.time = 47.3;
  if (shot === 'title') {
    return { mode: 'title', countdown: 0 };
  }
  if (shot === 'grid') {
    // On the grid under the gantry, GO! just lit, twelve karts away.
    // The whole grid rolls back so the rows ahead fill the frame.
    p.speed = 0; p.x = 0.15; p.dist -= 3550; state.time = 0;
    state.rivals.forEach((r) => { r.speed = 0; r.dist -= 2400; });
    state.position = 8;
    return { mode: 'countdown', countdown: 0 };
  }
  if (shot === 'drift') {
    // Volcano Ridge, lap 2 in the shortcut: drift charged pink, shield
    // up, a rival spinning from a seed, another caught in Storm Surge,
    // mud on the road and a seeker already flying.
    place(state, state.track.circuit.shortcutAt + 0.035, 2, [
      { dz: 2600, x: 0.1, spin: 0.45 }, { dz: 5400, x: -0.55, slow: 2.4 },
      { dz: 8200, x: 0.45 }, { dz: 11500, x: -0.3 }, { dz: 15200, x: 0.6 },
      { dz: -350, x: -0.85 }, { dz: -2600, x: 0.5 }, { dz: -5200, x: -0.45 },
      { dz: -8200, x: 0.15 }, { dz: -11800, x: -0.6 }, { dz: -15500, x: -0.15 },
    ]);
    p.x = 0.82; p.speed = 9800; p.steerVis = 1.5;
    p.drifting = true; p.driftDir = 1; p.driftCharge = 1.42;
    p.shield = 6; p.item = 'storm'; p.inShortcut = true;
    p.bestLap = 28.4; state.position = 6; state.time = 61.8;
    state.message = 'SHORTCUT!'; state.messageT = 2.0;
    state.hazards.push({ dist: p.dist + 6800, x: -0.15, owner: 2, age: 1 });
    state.seeds.push({ dist: p.dist + 4300, x: 0.35, target: state.rivals[2], fromPlayer: true });
    for (let i = 0; i < 30; i++) spawnFx(state, 480 + i * 12, 672 - (i % 5) * 10, i % 2 ? '#ff5d8f' : '#4cc9f0', 1, 90);
    return { mode: 'race', countdown: 0 };
  }
  if (shot === 'finish') {
    // Mangrove Maze cup race won: full 12-racer table with cup points.
    const L = state.track.length;
    p.dist = TOTAL_LAPS * L + 2600; p.finished = true; p.finishTime = 86.4;
    p.lap = TOTAL_LAPS; p.bestLap = 27.9; p.speed = 5200; p.x = 0;
    const gaps = [1.8, 3.4, 5.1, 7.9, 11.2, 15.6, 21.3, 24.0, 27.5, 31.2, 36.8];
    state.rivals.forEach((r, i) => {
      r.finished = true; r.finishTime = 86.4 + gaps[i];
      r.dist = TOTAL_LAPS * L + 1800 - i * 1500;
      r.x = [-0.5, 0.5, -0.3, 0.35, -0.6, 0.6, -0.2, 0.25, -0.45, 0.55, 0][i];
      r.speed = 5000;
    });
    state.position = 1; state.time = 86.4;
    // Points from the cup race already run, then award this race's.
    state.cup.round = 2;
    state.cup.points = CUP_POINTS.slice();
    awardCupPoints(state);
    const cols = ['#ffd93d', '#ff5d8f', '#4cc9f0', '#80b918', '#f4841f'];
    for (let i = 0; i < 70; i++) spawnFx(state, 220 + (i * 37) % 840, 100 + (i * 53) % 340, cols[i % cols.length], 1, 40);
    return { mode: 'results', countdown: 0 };
  }
  // cover: FINAL LAP on Coral Coast, third in a tight pack of twelve,
  // drift charged and boost lit, a row of four item crates ahead,
  // Seed Trio in hand and the standings panel telling the story.
  place(state, 0.245, TOTAL_LAPS, [
    { dz: 1950, x: -0.55 }, { dz: 3500, x: 0.5 }, { dz: 5400, x: -0.15 },
    { dz: 7800, x: 0.58 }, { dz: -15200, x: -0.5 }, { dz: -19500, x: 0.2 },
    { dz: -380, x: 0.88 }, { dz: -2900, x: -0.55 }, { dz: -5600, x: 0.45 },
    { dz: -8800, x: -0.2 }, { dz: -12400, x: 0.6 },
  ]);
  p.x = 0.05; p.speed = 11600; p.boost = 1.9; p.steerVis = -0.9;
  p.drifting = true; p.driftDir = -1; p.driftCharge = 1.18;
  p.item = 'trio'; p.bestLap = 29.1; state.position = 5; state.time = 74.6;
  state.message = 'FINAL LAP!'; state.messageT = 2.0;
  state.hazards.push({ dist: p.dist + 6100, x: 0.18, owner: 3, age: 1 });
  for (let i = 0; i < 26; i++) spawnFx(state, 500 + i * 11, 676 - (i % 5) * 9, i % 2 ? '#4cc9f0' : '#ffd93d', 1, 90);
  return { mode: 'race', countdown: 0 };
}
