// Race simulation: player physics (drift, boost, off-road), seven AI
// rivals with rubber-banding, items, hazards and lap/position tracking.
import {
  MAX_SPEED, BOOST_SPEED, OFFROAD_SPEED, ACCEL, BRAKE, DECEL,
  CENTRIFUGAL, TOTAL_LAPS, drawItemForPosition,
} from './config.js';
import { findSegment, wrapZ } from './track.js';

export function createRace(track, rand) {
  // Starting grid: two columns behind the line, player in 6th — close
  // enough to fight for the lead, far enough to earn it.
  const gridOrder = [1, 2, 3, 4, 5, 0, 6, 7];
  const slotDist = (slot) => -600 - Math.floor(slot / 2) * 1150;
  const slotX = (slot) => (slot % 2 === 0 ? -0.45 : 0.45);
  const playerSlot = gridOrder.indexOf(0);
  const rivals = gridOrder.filter((i) => i !== 0).map((i) => {
    const slot = gridOrder.indexOf(i);
    return {
      i, dist: slotDist(slot), x: slotX(slot), speed: 0,
      base: 8250 + rand() * 900, lane: slotX(slot), laneT: rand() * 4,
      spin: 0, finished: false, finishTime: 0, itemT: 8 + rand() * 10,
      wobble: rand() * Math.PI * 2,
    };
  });
  return {
    track, rand, time: 0, events: [], hazards: [], seeds: [], fx: [],
    message: '', messageT: 0, position: playerSlot + 1, over: false,
    player: {
      dist: slotDist(playerSlot), x: slotX(playerSlot), speed: 0, steerVis: 0,
      lap: 1, lapStart: 0, lastLap: 0, bestLap: 0, item: null, roulette: 0,
      boost: 0, shield: 0, spin: 0, driftCharge: 0, drifting: false, driftDir: 0,
      bumpCool: 0, finished: false, finishTime: 0, offroad: false, inShortcut: false,
    },
    rivals,
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function playerSegment(state) {
  return findSegment(state.track, wrapZ(state.track, state.player.dist));
}

function say(state, text, secs = 2.2) { state.message = text; state.messageT = secs; }

export function spawnFx(state, x, y, color, n = 14, spread = 260) {
  for (let i = 0; i < n; i++) {
    const a = state.rand() * Math.PI * 2, s = 60 + state.rand() * spread;
    state.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, life: 0.5 + state.rand() * 0.5, color, size: 3 + state.rand() * 6 });
  }
}

function spinOut(state, who) {
  if (who === state.player) {
    if (state.player.shield > 0) {
      state.player.shield = 0; state.events.push('shieldBlock');
      say(state, 'SHIELD BLOCKED IT!');
      return;
    }
    state.player.spin = 1.25; state.events.push('spin');
    say(state, 'SPUN OUT!');
  } else {
    who.spin = 1.25;
  }
}

export function useItem(state) {
  const p = state.player;
  if (!p.item || p.spin > 0 || p.finished) return;
  const item = p.item; p.item = null;
  if (item === 'chili') { p.boost = Math.max(p.boost, 2.6); state.events.push('boost'); }
  if (item === 'bubble') { p.shield = 9; state.events.push('shield'); }
  if (item === 'mud') {
    state.hazards.push({ dist: p.dist - 700, x: p.x, owner: 0, age: 0 });
    state.events.push('drop');
  }
  if (item === 'seed') {
    const ahead = state.rivals.filter((r) => r.dist > p.dist && r.dist - p.dist < 11000)
      .sort((a, b) => a.dist - b.dist)[0];
    state.seeds.push({ dist: p.dist + 400, x: p.x, target: ahead || null, fromPlayer: true });
    state.events.push('launch');
    if (ahead) say(state, 'SEEKER SEED AWAY!', 1.4);
  }
}

function updatePlayer(state, dt, input) {
  const p = state.player, track = state.track;
  const seg = playerSegment(state);
  const speedPct = p.speed / MAX_SPEED;
  p.inShortcut = seg.shortcut && p.x > 0.4 && p.x < 1.5;
  p.offroad = Math.abs(p.x) > 1 && !p.inShortcut;

  // Steering, with drift: hold Shift into a bend to charge a boost.
  const wantDrift = input.drift && input.steer !== 0 && p.speed > 4200 && p.spin <= 0;
  if (wantDrift && !p.drifting) { p.drifting = true; p.driftDir = input.steer; p.driftCharge = 0; }
  if (p.drifting && (!input.drift || p.speed < 3000)) {
    if (p.driftCharge > 1.5) { p.boost = Math.max(p.boost, 1.9); state.events.push('driftBoost2'); say(state, 'SUPER DRIFT BOOST!', 1.3); }
    else if (p.driftCharge > 0.55) { p.boost = Math.max(p.boost, 1.1); state.events.push('driftBoost1'); say(state, 'DRIFT BOOST!', 1.1); }
    p.drifting = false; p.driftCharge = 0;
  }
  if (p.drifting) p.driftCharge += dt;

  const steerPower = dt * 2.35 * Math.min(1, speedPct + 0.25) * (p.drifting ? 1.45 : 1);
  if (p.spin <= 0) p.x += steerPower * input.steer;
  p.x -= steerPower * speedPct * seg.curve * CENTRIFUGAL;
  p.x = clamp(p.x, -2.45, 2.45);
  p.steerVis += ((p.drifting ? p.driftDir * 1.6 : input.steer) - p.steerVis) * Math.min(1, dt * 9);

  // Speed: boost raises the ceiling, grass and sand drag you down.
  let cap = p.boost > 0 ? BOOST_SPEED : MAX_SPEED;
  if (p.offroad) cap = Math.min(cap, OFFROAD_SPEED);
  if (p.spin > 0) cap = 1400;
  if (input.up && p.spin <= 0) p.speed += ACCEL * dt * (p.boost > 0 ? 1.7 : 1);
  else if (input.down) p.speed -= BRAKE * dt;
  else p.speed -= DECEL * dt;
  if (p.speed > cap) p.speed = Math.max(cap, p.speed - 6500 * dt);
  p.speed = clamp(p.speed, 0, BOOST_SPEED);

  const prevDist = p.dist;
  const gain = p.inShortcut ? 1.38 : 1; // the cut is shorter than the hairpin
  p.dist += p.speed * dt * gain;

  // Lap and finish crossing.
  const L = track.length;
  const prevLap = Math.floor(Math.max(0, prevDist) / L);
  const newLap = Math.floor(Math.max(0, p.dist) / L);
  if (newLap > prevLap && !p.finished) {
    if (p.dist >= TOTAL_LAPS * L) {
      p.finished = true; p.finishTime = state.time; state.over = true;
      state.events.push('finish');
    } else {
      p.lap = newLap + 1;
      p.lastLap = state.time - p.lapStart; p.lapStart = state.time;
      if (!p.bestLap || p.lastLap < p.bestLap) p.bestLap = p.lastLap;
      state.events.push('lap');
      say(state, p.lap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${p.lap} / ${TOTAL_LAPS}`);
    }
  }

  // Item crates on this segment.
  for (const crate of seg.crates) {
    if (crate.taken <= 0 && !p.item && p.roulette <= 0 && Math.abs(p.x - crate.x) < 0.38 && p.speed > 800) {
      crate.taken = 7; p.roulette = 0.95; state.events.push('pickup');
    }
  }
  if (p.roulette > 0) {
    p.roulette -= dt;
    if (Math.floor(state.time * 12) !== Math.floor((state.time - dt) * 12)) state.events.push('roulette');
    if (p.roulette <= 0) { p.item = drawItemForPosition(state.position, state.rand); state.events.push('itemReady'); }
  }

  // Bumping rivals costs speed — clean lines win races.
  p.bumpCool -= dt;
  for (const r of state.rivals) {
    const dz = r.dist - p.dist;
    if (dz > -260 && dz < 520 && Math.abs(r.x - p.x) < 0.44 && p.bumpCool <= 0) {
      p.speed *= 0.8; p.bumpCool = 0.6;
      p.x += (p.x < r.x ? -1 : 1) * 0.16;
      state.events.push('bump');
    }
  }

  p.boost = Math.max(0, p.boost - dt);
  p.shield = Math.max(0, p.shield - dt);
  p.spin = Math.max(0, p.spin - dt);
}

function updateRival(state, r, dt) {
  const track = state.track, p = state.player;
  const seg = findSegment(track, wrapZ(track, r.dist + 2600));
  // Slow for bends, rubber-band gently toward the player, never cheat hard.
  const curveFactor = 1 - Math.min(0.26, Math.abs(seg.curve) * 0.04);
  const gap = p.dist - r.dist;
  const rubber = clamp(1 + gap / 70000, 0.88, 1.12);
  let target = r.base * curveFactor * rubber;
  if (r.spin > 0) target = 1300;
  if (r.finished) target = 5200;
  r.speed += clamp(target - r.speed, -5200 * dt, 3400 * dt);
  const inCut = seg.shortcut && r.x > 0.4;
  r.dist += r.speed * dt * (inCut ? 1.38 : 1);

  // Lane wandering, plus taking the shortcut when the hairpin comes.
  r.laneT -= dt;
  if (seg.shortcut && r.i % 2 === 0) r.lane = 0.85;
  else if (r.laneT <= 0) { r.lane = -0.68 + state.rand() * 1.36; r.laneT = 2.5 + state.rand() * 4; }
  r.x += clamp(r.lane - r.x, -dt * 0.85, dt * 0.85);
  r.spin = Math.max(0, r.spin - dt);

  if (!r.finished && r.dist >= TOTAL_LAPS * track.length) {
    r.finished = true; r.finishTime = state.time;
  }

  // AI items: leaders drop mud, chasers fire seeds — sparingly.
  r.itemT -= dt;
  if (r.itemT <= 0 && !r.finished && state.time > 6) {
    r.itemT = 11 + state.rand() * 12;
    if (r.dist > p.dist && r.dist - p.dist < 6500 && state.rand() < 0.75) {
      state.hazards.push({ dist: r.dist - 500, x: r.x, owner: r.i, age: 0 });
    } else if (r.dist < p.dist && p.dist - r.dist < 5200 && state.rand() < 0.6) {
      state.seeds.push({ dist: r.dist + 400, x: r.x, target: 'player', fromPlayer: false });
      say(state, 'INCOMING SEEKER SEED!', 1.5);
      state.events.push('warning');
    }
  }
}

function updateHazardsAndSeeds(state, dt) {
  const p = state.player;
  for (const seg of state.track.segments) for (const c of seg.crates) if (c.taken > 0) c.taken -= dt;
  state.hazards = state.hazards.filter((h) => {
    h.age += dt;
    if (h.age > 25) return false;
    if (h.owner !== 0 && Math.abs(p.dist - h.dist) < 240 && Math.abs(p.x - h.x) < 0.3 && p.speed > 1500) {
      spinOut(state, p); return false;
    }
    for (const r of state.rivals) {
      if (h.owner !== r.i && Math.abs(r.dist - h.dist) < 240 && Math.abs(r.x - h.x) < 0.3 && r.speed > 1500) {
        spinOut(state, r); return false;
      }
    }
    return true;
  });
  state.seeds = state.seeds.filter((s) => {
    s.dist += 13800 * dt;
    const target = s.target === 'player' ? p : s.target;
    if (!target) return s.dist - p.dist < 14000;
    s.x += clamp(target.x - s.x, -dt * 2.6, dt * 2.6);
    if (s.dist >= target.dist - 120) {
      spinOut(state, target === p ? p : target);
      if (target !== p) { say(state, 'SEED HIT! THEY SPIN!', 1.6); state.events.push('seedHit'); }
      return false;
    }
    return s.dist - (s.fromPlayer ? p.dist : target.dist) < 16000;
  });
}

export function standings(state) {
  const all = [
    { i: 0, dist: state.player.dist, finished: state.player.finished, finishTime: state.player.finishTime },
    ...state.rivals.map((r) => ({ i: r.i, dist: r.dist, finished: r.finished, finishTime: r.finishTime })),
  ];
  return all.sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.dist - a.dist;
  });
}

export function updateRace(state, dt, input) {
  state.time += dt;
  state.messageT = Math.max(0, state.messageT - dt);
  updatePlayer(state, dt, input);
  for (const r of state.rivals) updateRival(state, r, dt);
  updateHazardsAndSeeds(state, dt);
  state.position = standings(state).findIndex((s) => s.i === 0) + 1;
  for (const f of state.fx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 520 * dt; f.life -= dt; }
  state.fx = state.fx.filter((f) => f.life > 0);
}

export function formatTime(t) {
  if (!t && t !== 0) return '--:--.-';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}
