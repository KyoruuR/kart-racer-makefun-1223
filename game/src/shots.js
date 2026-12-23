// Deterministic screenshot scenes (?shot=cover|grid|drift|finish).
// Each one arranges a real race state — the same simulation and renderer
// a player sees — so screenshots are honest renders of the game.
import { TOTAL_LAPS } from './config.js';
import { spawnFx } from './race.js';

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
  });
}

export function setupShot(state, shot) {
  const p = state.player;
  state.time = 47.3;
  if (shot === 'grid') {
    // On the grid under the gantry, GO! just lit, eight karts away.
    p.speed = 0; p.x = 0.45; p.dist -= 5200; state.time = 0;
    state.rivals.forEach((r) => { r.speed = 0; r.dist -= 5200; });
    return { mode: 'countdown', countdown: 0 };
  }
  if (shot === 'drift') {
    // Final lap, deep in the hairpin shortcut: drift charged, shield up,
    // a rival spinning from a seeker seed just ahead.
    place(state, 0.478, TOTAL_LAPS, [
      { dz: 2500, x: 0.15, spin: 0.45 }, { dz: 6200, x: -0.5 }, { dz: 9800, x: 0.4 },
      { dz: -2400, x: -0.4 }, { dz: -5200, x: 0.5 }, { dz: 14000, x: -0.2 }, { dz: -9000, x: 0.1 },
    ]);
    p.x = 0.82; p.speed = 8600; p.steerVis = 1.5;
    p.drifting = true; p.driftDir = 1; p.driftCharge = 1.32;
    p.shield = 6; p.item = 'seed'; p.inShortcut = true;
    p.bestLap = 28.4; state.position = 2;
    state.message = 'FINAL LAP!'; state.messageT = 2.0;
    for (let i = 0; i < 26; i++) spawnFx(state, 500 + i * 11, 668 - (i % 5) * 9, i % 2 ? '#4cc9f0' : '#ffd93d', 1, 90);
    return { mode: 'race', countdown: 0 };
  }
  if (shot === 'finish') {
    const L = state.track.length;
    p.dist = TOTAL_LAPS * L + 2600; p.finished = true; p.finishTime = 86.4;
    p.lap = TOTAL_LAPS; p.bestLap = 27.9; p.speed = 5200; p.x = 0;
    const gaps = [1.8, 3.4, 5.1, 7.9, 11.2, 15.6, 21.3];
    state.rivals.forEach((r, i) => {
      r.finished = true; r.finishTime = 86.4 + gaps[i];
      r.dist = TOTAL_LAPS * L + 1800 - i * 1500;
      r.x = [-0.5, 0.5, -0.3, 0.35, -0.6, 0.6, 0][i]; r.speed = 5000;
    });
    state.position = 1; state.time = 86.4;
    const cols = ['#ffd93d', '#ff5d8f', '#4cc9f0', '#80b918', '#f4841f'];
    for (let i = 0; i < 60; i++) spawnFx(state, 240 + (i * 37) % 800, 120 + (i * 53) % 300, cols[i % cols.length], 1, 40);
    return { mode: 'results', countdown: 0 };
  }
  // cover: lap 2 on the beach sweep, chili boost lit, pack ahead,
  // item crates coming up, third place and hunting.
  place(state, 0.332, 2, [
    { dz: 3400, x: -0.42 }, { dz: 6100, x: 0.38 }, { dz: 10200, x: -0.1 },
    { dz: -2600, x: 0.5 }, { dz: 14800, x: 0.55 }, { dz: -5800, x: -0.45 }, { dz: 19600, x: -0.55 },
  ]);
  p.x = 0.08; p.speed = 11800; p.boost = 1.8; p.steerVis = -0.35;
  p.item = 'chili'; p.bestLap = 29.1; state.position = 3;
  return { mode: 'race', countdown: 0 };
}
