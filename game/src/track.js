// The Coral Coast circuit: a loop of road segments with curves, hills,
// scenery, item crates and one dirt shortcut through the hairpin.
import { SEG_LEN, RUMBLE } from './config.js';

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

export function buildTrack() {
  const segs = [];
  // A lap with a story: start straight, beach sweep, lighthouse climb,
  // hairpin (shortcut inside), coral esses, home straight downhill.
  addRoad(segs, 25, 25, 25, 0, 0);        // start straight past the grandstand
  addRoad(segs, 30, 30, 30, 2, 6);        // gentle right, rising
  addRoad(segs, 25, 25, 25, -3, -4);      // beach sweep left
  addRoad(segs, 20, 20, 20, 0, 14);       // lighthouse climb
  addRoad(segs, 28, 28, 28, 4, 4);        // cliff-top right
  addRoad(segs, 18, 18, 18, -5, -10);     // plunge left
  addRoad(segs, 22, 26, 22, 6, 0);        // THE HAIRPIN — shortcut cuts inside
  addRoad(segs, 25, 25, 25, -2, 8);       // coral esses begin
  addRoad(segs, 25, 25, 25, 3, -6);       // esses flip
  addRoad(segs, 30, 30, 30, -1, -12);     // downhill home
  addRoad(segs, 20, 20, 20, 0, 0);        // back to the line
  // Close the loop smoothly back to y=0.
  const dy = -lastY(segs) / SEG_LEN;
  addRoad(segs, 15, 15, 15, 1, dy);

  const rand = mulberry(20261223);
  const kinds = ['palm', 'palm', 'rock', 'umbrella', 'coral', 'palm', 'rock', 'coral'];
  for (let i = 8; i < segs.length; i += 2) {
    if (rand() < 0.72) segs[i].sprites.push({ kind: kinds[Math.floor(rand() * kinds.length)], offset: -(1.7 + rand() * 2.6), size: 0.8 + rand() * 0.7 });
    if (rand() < 0.72) segs[i].sprites.push({ kind: kinds[Math.floor(rand() * kinds.length)], offset: 1.7 + rand() * 2.6, size: 0.8 + rand() * 0.7 });
  }
  // Landmarks: grandstand + gantry at the start, lighthouse on the climb.
  segs[2].sprites.push({ kind: 'grandstand', offset: -3.9, size: 1.05 });
  segs[6].sprites.push({ kind: 'grandstand', offset: 3.9, size: 1.05 });
  for (const f of [0.22, 0.52, 0.74]) segs[Math.floor(segs.length * f)].sprites.push({ kind: 'sign', offset: 1.65, size: 0.8 });
  const climb = Math.floor(segs.length * 0.34);
  segs[climb].sprites.push({ kind: 'lighthouse', offset: -3.2, size: 2.2 });
  segs[Math.floor(segs.length * 0.62)].sprites.push({ kind: 'balloon', offset: 4.5, size: 1.4 });
  segs[Math.floor(segs.length * 0.85)].sprites.push({ kind: 'balloon', offset: -4.2, size: 1.1 });

  // The hairpin shortcut: a paved cut on the inside (right) of the bend.
  const hairpinStart = Math.floor(segs.length * 0.455);
  for (let i = hairpinStart; i < hairpinStart + 46 && i < segs.length; i++) segs[i].shortcut = true;
  segs[hairpinStart - 4].sprites.push({ kind: 'shortcutSign', offset: 1.55, size: 1 });

  // Item crates: four rows a lap, spread across the tarmac.
  const crateRows = [0.10, 0.36, 0.58, 0.82];
  for (const f of crateRows) {
    const i = Math.floor(segs.length * f);
    for (const x of [-0.62, 0, 0.62]) segs[i].crates.push({ x, taken: 0 });
  }
  for (let i = 0; i < 4; i++) segs[i].startLine = true;

  return {
    segments: segs,
    length: segs.length * SEG_LEN,
    mapPoints: buildMapPoints(),
    shortcutStart: hairpinStart,
  };
}

// The minimap outline: a hand-drawn coastal loop (start straight along
// the bottom, lighthouse climb top-left, hairpin bulge on the right),
// sampled smooth so racer dots glide around it by race progress.
function buildMapPoints() {
  const ctrl = [
    [0.16, 0.86], [0.08, 0.52], [0.2, 0.2], [0.48, 0.08], [0.76, 0.14],
    [0.9, 0.36], [0.8, 0.58], [0.94, 0.8], [0.66, 0.94], [0.4, 0.8],
  ];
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
