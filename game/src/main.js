// Turbo Tumble — game state machine and main loop.
// Title (circuit picker) → countdown → race → cup results → next track.
import { VIEW } from './config.js';
import { buildTrack, CIRCUITS } from './track.js';
import { createRace, updateRace, useItem, spawnFx, awardCupPoints } from './race.js';
import { renderWorld, renderHUD, renderTitle, renderCountdown, renderResults, renderPause, BUTTONS } from './render.js';
import { initInput, keys, pressed, pointer, clearPressed, steerInput } from './input.js';
import { initAudio, engineSound, musicTick, sfx, setMuted, isMuted } from './audio.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.w; canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
initInput(canvas, VIEW);

function mulberry(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

let selectedTrack = 0;                 // circuit picked on the title screen
let track = buildTrack(selectedTrack);
let state = createRace(track, mulberry(Date.now() % 100000));
let mode = 'title'; // title | countdown | race | paused | results
let countdown = 0, lastCount = 4, resultsAt = 0;

function freshCup(round, firstCircuit = 0) {
  return { round, points: new Array(12).fill(0), awarded: false, nextCircuit: firstCircuit };
}

function newRace(circuitIndex, cup) {
  selectedTrack = ((circuitIndex % CIRCUITS.length) + CIRCUITS.length) % CIRCUITS.length;
  track = buildTrack(selectedTrack);
  state = createRace(track, mulberry((Date.now() / 1000) | 0), cup);
  mode = 'countdown'; countdown = 3.4; lastCount = 4;
  status.textContent = `${track.name}. Three laps, twelve racers, cup race ${state.cup.round} of 4.`;
}

function startCupFromTitle() {
  // A full 4-race cup starting at the picked circuit, wrapping around.
  newRace(selectedTrack, freshCup(1, selectedTrack));
}

function nextCupRace() {
  const cup = state.cup;
  if (cup.round >= CIRCUITS.length) {
    newRace(0, freshCup(1, 0));        // cup finished: start a new one
  } else {
    cup.round += 1;
    cup.awarded = false;
    cup.nextCircuit = (selectedTrack + 1) % CIRCUITS.length;
    newRace(cup.nextCircuit, cup);     // next circuit in cup order
  }
}

function backToTitle() {
  track = buildTrack(selectedTrack);
  state = createRace(track, mulberry(11));
  mode = 'title';
}

function hit(b) { return pointer.x >= b.x && pointer.x <= b.x + b.w && pointer.y >= b.y && pointer.y <= b.y + b.h; }

function handleEvents() {
  for (const e of state.events) {
    if (e === 'pickup') { sfx.pickup(); spawnFx(state, 90, 620, '#ffd93d', 16, 200); }
    else if (e === 'roulette') sfx.roulette();
    else if (e === 'itemReady') sfx.pickup();
    else if (e === 'boost' || e === 'magnet' || e === 'ghost') sfx.boost();
    else if (e === 'driftBoost1') sfx.driftBoost(1);
    else if (e === 'driftBoost2') sfx.driftBoost(2);
    else if (e === 'shield' || e === 'shieldBlock') sfx.shield();
    else if (e === 'launch' || e === 'storm') sfx.launch();
    else if (e === 'drop') sfx.splat();
    else if (e === 'spin') { sfx.spin(); spawnFx(state, VIEW.w / 2, 560, '#ffd93d', 22, 300); }
    else if (e === 'seedHit') sfx.splat();
    else if (e === 'bump') { sfx.bump(); spawnFx(state, VIEW.w / 2, 640, '#f8f4ec', 10, 220); }
    else if (e === 'lap') sfx.lap();
    else if (e === 'warning') sfx.launch();
    else if (e === 'finish') {
      sfx.fanfare(); resultsAt = state.time + 1.6;
      const cols = ['#ffd93d', '#ff5d8f', '#4cc9f0', '#80b918'];
      for (let i = 0; i < 4; i++) spawnFx(state, 300 + i * 220, 240, cols[i], 30, 340);
      status.textContent = `Finished ${state.position} of 12.`;
    }
  }
  state.events.length = 0;
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  const p = state.player;

  if (pointer.clicked || pressed.confirm || pressed.item) initAudio();
  if (pressed.mute) setMuted(!isMuted());

  if (mode === 'title') {
    // Attract cruise behind the logo: the pack tours the picked circuit.
    updateRace(state, dt, { steer: Math.max(-1, Math.min(1, -p.x * 1.4)), up: true, down: false, drift: false });
    if (p.dist > track.length * 0.9) state = createRace(track, mulberry(7));
    if (pressed.track >= 0 && pressed.track !== selectedTrack) {
      selectedTrack = pressed.track;
      track = buildTrack(selectedTrack);
      state = createRace(track, mulberry(7));
      sfx.click();
    }
    if (pointer.clicked) {
      const card = BUTTONS.trackCards.findIndex((c) => hit(c));
      if (card >= 0 && card !== selectedTrack) {
        selectedTrack = card;
        track = buildTrack(selectedTrack);
        state = createRace(track, mulberry(7));
        sfx.click();
      } else if (hit(BUTTONS.start)) { sfx.click(); startCupFromTitle(); }
    }
    if (pressed.confirm) { sfx.click(); startCupFromTitle(); }
  } else if (mode === 'countdown') {
    countdown -= dt;
    const n = Math.ceil(countdown);
    if (n !== lastCount && n >= 0) { lastCount = n; sfx.countdown(n === 0); }
    p.speed = keys.up ? 1400 + Math.sin(state.time * 30) * 300 : 0; // revving
    state.time += dt;
    if (countdown <= -0.55) {
      mode = 'race';
      if (keys.up) { p.boost = 1.15; state.message = 'ROCKET START!'; state.messageT = 1.6; sfx.boost(); }
    }
  } else if (mode === 'race') {
    if (pressed.pause) mode = 'paused';
    else if (pressed.restart) newRace(selectedTrack, { ...state.cup, awarded: false });
    else {
      if (pressed.item || (pointer.clicked && hit(BUTTONS.item))) useItem(state);
      updateRace(state, dt, { steer: steerInput(), up: keys.up || pointer.down, down: keys.down, drift: keys.drift });
      if (p.drifting && Math.random() < 0.85) {
        const col = p.driftCharge > 1.5 ? '#ff5d8f' : p.driftCharge > 0.55 ? '#4cc9f0' : '#f8f4ec';
        spawnFx(state, VIEW.w / 2 - p.driftDir * 130, VIEW.h - 40, col, 2, 150);
      }
      if (p.finished && state.time >= resultsAt) {
        awardCupPoints(state);
        mode = 'results';
      }
    }
  } else if (mode === 'paused') {
    if (pressed.pause || pressed.confirm) mode = 'race';
    if (pressed.restart) newRace(selectedTrack, { ...state.cup, awarded: false });
  } else if (mode === 'results') {
    updateRace(state, dt, { steer: 0, up: true, down: false, drift: false });
    if (pressed.confirm || pressed.restart || (pointer.clicked && hit(BUTTONS.again))) { sfx.click(); nextCupRace(); }
    else if (pointer.clicked && hit(BUTTONS.title)) { sfx.click(); backToTitle(); }
  }

  handleEvents();
  engineSound(mode === 'race' || mode === 'countdown' ? p.speed / 9200 : 0, p.drifting);
  musicTick(dt, mode === 'race');

  renderWorld(ctx, state, mode === 'paused' ? 0 : dt);
  if (mode === 'title') renderTitle(ctx, state, pointer, selectedTrack);
  else if (mode === 'results') renderResults(ctx, state, pointer);
  else {
    renderHUD(ctx, state);
    if (mode === 'countdown') renderCountdown(ctx, countdown);
    if (mode === 'paused') renderPause(ctx);
  }
  clearPressed();
}

// Deterministic screenshot scenes freeze a real race state for the camera.
// Each shot uses a different circuit so the set shows the cup's variety.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  const shotCircuit = { cover: 0, grid: 0, drift: 2, finish: 1, title: 3 }[shot] ?? 0;
  selectedTrack = shotCircuit;
  track = buildTrack(shotCircuit);
  const cup = { round: shotCircuit + 1, points: new Array(12).fill(0), awarded: false };
  state = createRace(track, mulberry(20261223), cup);
  const setup = setupShot(state, shot);
  mode = setup.mode; countdown = setup.countdown;
  renderWorld(ctx, state, 0);
  if (mode === 'title') renderTitle(ctx, state, pointer, selectedTrack);
  else if (mode === 'results') renderResults(ctx, state, pointer);
  else {
    renderHUD(ctx, state);
    if (mode === 'countdown') renderCountdown(ctx, countdown);
  }
} else {
  requestAnimationFrame(frame);
}
