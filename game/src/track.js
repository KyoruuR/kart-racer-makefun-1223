// The Sunset Cup: 4 circuits, each a loop of road segments with its own
// curves, hills, palette, scenery, item-crate rows and a signposted
// shortcut. Pick one on the title screen (keys 1-4) or race all four
// in cup order for points.
import { SEG_LEN, RUMBLE, PALETTE } from './config.js';

const BASE_PALETTE = { ...PALETTE };
const easeIn = (a, b, t) => a + (b - a) * t * t;
const easeInOut = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);
const lastY = (segs) => (segs.length === 0 ? 0 : segs[segs.length - 1].p2.world.y);

function addSegment(segs, curve, y) {
  const n = segs.length;
  segs.push({
    index: n, curve, sprites: [], crates: [], shortcut: false, startLine: false,
    p1: { world: { y: lastY(segs), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    color: Math.floor(n / RUMBLE) % 2,
  });
}

function addRoad(segs, enter, hold, leave, curve, dy) {
  const startY = lastY(segs), endY = startY + dy * SEG_LEN, total = enter + hold + leave;
  for (let n = 0; n < enter; n++) addSegment(segs, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (let n = 0; n < hold; n++) addSegment(segs, curve, easeInOut(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++) addSegment(segs, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}

// Deterministic scenery scatter so every visit sees the same coast.
function mulberry(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// sections: [enter, hold, leave, curve, dy] per stretch of road.
export const CIRCUITS = [
  {
    name: 'CORAL COAST', tag: 'Sunset beach · lighthouse',
    seed: 20261223, shortcutAt: 0.455, crateRows: [0.10, 0.30, 0.50, 0.68, 0.86],
    scenery: ['palm', 'palm', 'rock', 'umbrella', 'coral', 'palm', 'rock', 'coral'],
    landmark: 'lighthouse', palette: {},
    mapCtrl: [[0.16, 0.86], [0.08, 0.52], [0.2, 0.2], [0.48, 0.08], [0.76, 0.14],
      [0.9, 0.36], [0.8, 0.58], [0.94, 0.8], [0.66, 0.94], [0.4, 0.8]],
    sections: [
      [25, 25, 25, 0, 0], [30, 30, 30, 2, 6], [25, 25, 25, -3, -4],
      [20, 20, 20, 0, 14], [28, 28, 28, 4, 4], [18, 18, 18, -5, -10],
      [22, 26, 22, 6, 0], [25, 25, 25, -2, 8], [25, 25, 25, 3, -6],
      [30, 30, 30, -1, -12], [20, 20, 20, 0, 0],
    ],
  },
  {
    name: 'MANGROVE MAZE', tag: 'Jungle esses, twisty',
    seed: 777001, shortcutAt: 0.40, crateRows: [0.08, 0.27, 0.46, 0.64, 0.83],
    scenery: ['palm', 'pine', 'palm', 'rock', 'pine', 'coral', 'palm', 'pine'],
    landmark: 'balloon',
    palette: {
      skyTop: '#06281e', skyMid: '#0d5c46', skyLow: '#2a9d6e', horizon: '#b7e4a8',
      sea: '#0b4f4a', seaLight: '#17877b', sand: '#7a9a52', sandDark: '#68854a',
      grass: '#1e7a3c', grassDark: '#176332', road: '#3d4450', roadDark: '#363c46',
      rumbleA: '#ffd93d', dirt: '#6e5636', dirtDark: '#5d482c',
    },
    mapCtrl: [[0.5, 0.92], [0.14, 0.78], [0.1, 0.4], [0.34, 0.16], [0.62, 0.3],
      [0.86, 0.12], [0.92, 0.48], [0.68, 0.62], [0.82, 0.88]],
    sections: [
      [22, 22, 22, 0, 0], [20, 24, 20, -4, 3], [20, 24, 20, 4, -2],
      [18, 20, 18, -5, 5], [22, 22, 22, 3, -6], [16, 22, 16, 6, 0],
      [20, 20, 20, -3, 7], [20, 20, 20, 5, -4], [24, 24, 24, -2, -8],
      [20, 20, 20, 2, 0], [18, 18, 18, 0, 0],
    ],
  },
  {
    name: 'VOLCANO RIDGE', tag: 'Cliff hairpins, big drops',
    seed: 424242, shortcutAt: 0.50, crateRows: [0.09, 0.29, 0.48, 0.67, 0.85],
    scenery: ['rock', 'torch', 'rock', 'pine', 'torch', 'rock', 'coral', 'torch'],
    landmark: 'lighthouse',
    palette: {
      skyTop: '#1a0b2e', skyMid: '#5c1a3a', skyLow: '#c73e2e', horizon: '#ff9a3d',
      sea: '#3a1c4d', seaLight: '#5c2a6e', sand: '#5a4038', sandDark: '#4d362f',
      grass: '#6e4a2f', grassDark: '#5d3e28', road: '#38323e', roadDark: '#322c38',
      rumbleA: '#ff7b1c', dirt: '#8a5a33', dirtDark: '#75502d',
    },
    mapCtrl: [[0.2, 0.88], [0.08, 0.44], [0.3, 0.14], [0.58, 0.26], [0.8, 0.08],
      [0.94, 0.4], [0.72, 0.6], [0.9, 0.86], [0.52, 0.94]],
    sections: [
      [24, 24, 24, 0, 2], [24, 28, 24, 3, 12], [20, 20, 20, -4, 8],
      [22, 26, 22, 5, -6], [18, 18, 18, -6, -14], [20, 24, 20, 4, 4],
      [18, 24, 18, 6, 10], [22, 22, 22, -3, -10], [24, 24, 24, 2, -12],
      [26, 26, 26, -1, -4], [18, 18, 18, 0, 0],
    ],
  },
  {
    name: 'MOONLIT PIER', tag: 'Night boardwalk lanterns',
    seed: 909090, shortcutAt: 0.36, crateRows: [0.11, 0.31, 0.51, 0.70, 0.88],
    scenery: ['lantern', 'palm', 'lantern', 'rock', 'umbrella', 'lantern', 'coral', 'palm'],
    landmark: 'balloon',
    palette: {
      skyTop: '#050a2e', skyMid: '#12275e', skyLow: '#2a4a8f', horizon: '#7fb2e5',
      sea: '#0a2a52', seaLight: '#17508c', sand: '#4a5a78', sandDark: '#3f4e68',
      grass: '#274a5e', grassDark: '#203e50', road: '#2e3448', roadDark: '#282e40',
      rumbleA: '#4cc9f0', dirt: '#7a6248', dirtDark: '#68543e',
    },
    mapCtrl: [[0.14, 0.8], [0.3, 0.5], [0.12, 0.18], [0.44, 0.1], [0.7, 0.3],
      [0.9, 0.16], [0.88, 0.58], [0.64, 0.82], [0.38, 0.92]],
    sections: [
      [28, 28, 28, 0, 0], [26, 26, 26, -2, 4], [24, 24, 24, 3, -3],
      [20, 24, 20, -4, 6], [24, 24, 24, 2, -5], [18, 22, 18, 6, 0],
      [24, 24, 24, -3, 5], [24, 24, 24, 4, -7], [28, 28, 28, -1, -6],
      [22, 22, 22, 1, 0], [18, 18, 18, 0, 0],
    ],
  },
];
export const CUP_NAME = 'SUNSET CUP';

export function buildTrack(circuitIndex = 0) {
  const circuit = CIRCUITS[((circuitIndex % CIRCUITS.length) + CIRCUITS.length) % CIRCUITS.length];
  Object.assign(PALETTE, BASE_PALETTE, circuit.palette);
  const segs = [];
  for (const [enter, hold, leave, curve, dy] of circuit.sections) {
    addRoad(segs, enter, hold, leave, curve, dy);
  }
  // Close the loop smoothly back to y=0.
  const dy = -lastY(segs) / SEG_LEN;
  addRoad(segs, 15, 15, 15, 1, dy);

  const rand = mulberry(circuit.seed);
  const kinds = circuit.scenery;
  for (let i = 8; i < segs.length; i += 2) {
    if (rand() < 0.78) segs[i].sprites.push({ kind: kinds[Math.floor(rand() * kinds.length)], offset: -(1.7 + rand() * 2.6), size: 0.8 + rand() * 0.7 });
    if (rand() < 0.78) segs[i].sprites.push({ kind: kinds[Math.floor(rand() * kinds.length)], offset: 1.7 + rand() * 2.6, size: 0.8 + rand() * 0.7 });
  }
  // Landmarks: grandstands + gantry at the start, a signature sight mid-lap.
  segs[2].sprites.push({ kind: 'grandstand', offset: -3.9, size: 1.05 });
  segs[6].sprites.push({ kind: 'grandstand', offset: 3.9, size: 1.05 });
  for (const f of [0.22, 0.52, 0.74]) segs[Math.floor(segs.length * f)].sprites.push({ kind: 'sign', offset: 1.65, size: 0.8 });
  const climb = Math.floor(segs.length * 0.34);
  segs[climb].sprites.push({ kind: circuit.landmark, offset: -3.2, size: 2.2 });
  segs[Math.floor(segs.length * 0.62)].sprites.push({ kind: 'balloon', offset: 4.5, size: 1.4 });
  segs[Math.floor(segs.length * 0.85)].sprites.push({ kind: 'balloon', offset: -4.2, size: 1.1 });

  // The shortcut: a paved cut on the inside (right) of the big bend.
  const hairpinStart = Math.floor(segs.length * circuit.shortcutAt);
  for (let i = hairpinStart; i < hairpinStart + 46 && i < segs.length; i++) segs[i].shortcut = true;
  segs[hairpinStart - 4].sprites.push({ kind: 'shortcutSign', offset: 1.55, size: 1 });

  // Item crates: five rows a lap, four crates spread across the tarmac.
  for (const f of circuit.crateRows) {
    const i = Math.floor(segs.length * f);
    for (const x of [-0.72, -0.24, 0.24, 0.72]) segs[i].crates.push({ x, taken: 0 });
  }
  for (let i = 0; i < 4; i++) segs[i].startLine = true;

  return {
    segments: segs,
    length: segs.length * SEG_LEN,
    mapPoints: buildMapPoints(circuit.mapCtrl),
    shortcutStart: hairpinStart,
    circuit,
    circuitIndex: CIRCUITS.indexOf(circuit),
    name: circuit.name,
  };
}

// The minimap outline: a hand-drawn loop per circuit, sampled smooth so
// racer dots glide around it by race progress.
function buildMapPoints(ctrl) {
  const pts = [];
  for (let i = 0; i < ctrl.length; i++) {
    const p0 = ctrl[(i - 1 + ctrl.length) % ctrl.length], p1 = ctrl[i];
    const p2 = ctrl[(i + 1) % ctrl.length], p3 = ctrl[(i + 2) % ctrl.length];
    for (let j = 0; j < 40; j++) {
      const t = j / 40, t2 = t * t, t3 = t2 * t;
      const cat = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      pts.push({ x: cat(p0[0], p1[0], p2[0], p3[0]), y: cat(p0[1], p1[1], p2[1], p3[1]) });
    }
  }
  return pts;
}

export function findSegment(track, z) {
  const n = track.segments.length;
  const idx = Math.floor(z / SEG_LEN) % n;
  return track.segments[(idx + n) % n];
}

export function wrapZ(track, z) {
  const L = track.length;
  return ((z % L) + L) % L;
}
