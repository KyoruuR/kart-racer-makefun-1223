// Turbo Tumble — every tuning number, palette and name in one place.
// 12 racers, 8 items, 4 circuits in the Sunset Cup, 3 laps each.

export const VIEW = { w: 1280, h: 720 };
export const SEG_LEN = 200;              // world units per road segment
export const RUMBLE = 3;                 // segments per rumble-strip band
export const ROAD_W = 2100;              // half-width of the tarmac, world units
export const CAM_H = 1150;               // camera height above the road
export const CAM_DEPTH = 0.84;           // 1 / tan(fov/2)
export const DRAW_DIST = 110;            // segments drawn ahead
export const PLAYER_Z = CAM_H * CAM_DEPTH;
export const MAX_SPEED = 9200;           // world units per second
export const BOOST_SPEED = 12500;
export const OFFROAD_SPEED = 3400;
export const ACCEL = 5200;
export const BRAKE = 9000;
export const DECEL = 2600;
export const CENTRIFUGAL = 0.31;
export const TOTAL_LAPS = 3;
export const FOG_DENSITY = 4.2;
export const RACER_COUNT = 12;
export const CUP_POINTS = [15, 12, 10, 8, 7, 6, 5, 4, 3, 2, 1, 0];

// Base palette (Coral Coast sunset). Each circuit overrides some of
// these; track.js restores the base before applying a circuit's tint.
export const PALETTE = {
  skyTop: '#2a1a5e', skyMid: '#7b2d8b', skyLow: '#e85d75', horizon: '#ffb26b',
  sun: '#ffd93d', sea: '#1d6f8e', seaLight: '#2fa3c0',
  sand: '#e8b06a', sandDark: '#d99a4e', grass: '#3f9e4d', grassDark: '#358a41',
  road: '#4a4a58', roadDark: '#43434f', lane: '#f5f0e1',
  rumbleA: '#e63946', rumbleB: '#f8f4ec', dirt: '#b07a45', dirtDark: '#9c6a39',
  ink: '#1b1035', paper: '#fff8ec', gold: '#ffc93c',
};

// Twelve racers, distinct colours so every kart reads at a glance.
export const RACERS = [
  { name: 'YOU',  body: '#00b4a2', dark: '#00796b', helmet: '#ffd93d', skin: '#f2c094' },
  { name: 'PIP',  body: '#e63946', dark: '#a41623', helmet: '#f8f4ec', skin: '#8d5a3b' },
  { name: 'ZOLA', body: '#7b2d8b', dark: '#521d5e', helmet: '#ff8fab', skin: '#f2c094' },
  { name: 'BRAM', body: '#f4841f', dark: '#b85c0d', helmet: '#1b1035', skin: '#c98a5a' },
  { name: 'NIA',  body: '#2f6fd0', dark: '#1d4c94', helmet: '#ffd93d', skin: '#6e4525' },
  { name: 'OTTO', body: '#43aa3c', dark: '#2c7a27', helmet: '#f8f4ec', skin: '#f2c094' },
  { name: 'FAYE', body: '#ff5d8f', dark: '#c22a5c', helmet: '#2a1a5e', skin: '#8d5a3b' },
  { name: 'REX',  body: '#3a3a44', dark: '#22222a', helmet: '#e63946', skin: '#c98a5a' },
  { name: 'MIRA', body: '#ffd93d', dark: '#d9a514', helmet: '#2f6fd0', skin: '#8d5a3b' },
  { name: 'KOBO', body: '#00c2d1', dark: '#00838f', helmet: '#ff8fab', skin: '#f2c094' },
  { name: 'TARA', body: '#9b5de5', dark: '#6d3bbd', helmet: '#f8f4ec', skin: '#6e4525' },
  { name: 'JUNO', body: '#ef476f', dark: '#b81f4a', helmet: '#ffd93d', skin: '#c98a5a' },
];

// Eight items you pick up from the floating crates. Comeback-flavoured:
// racers at the back draw stronger items than the leader does.
export const ITEMS = {
  chili:  { label: 'CHILI BOOST',   blurb: 'A fiery burst of speed',          color: '#ff6b6b' },
  bubble: { label: 'BUBBLE SHIELD', blurb: 'Blocks one hit, keeps you safe',  color: '#4cc9f0' },
  seed:   { label: 'SEEKER SEED',   blurb: 'Homes in on the kart ahead',      color: '#80b918' },
  mud:    { label: 'MUD PIE',       blurb: 'Drop it behind you. Splat!',      color: '#e8b06a' },
  trio:   { label: 'SEED TRIO',     blurb: 'Three seekers, three targets',    color: '#a7c957' },
  storm:  { label: 'STORM SURGE',   blurb: 'Slows every kart ahead of you',   color: '#c39bff' },
  magnet: { label: 'MAGNET PULL',   blurb: 'Drags you up to the kart ahead',  color: '#00c2d1' },
  ghost:  { label: 'GHOST PEPPER',  blurb: 'Phase through rivals, full speed', color: '#f1fa8c' },
};
export const ITEM_KEYS = Object.keys(ITEMS);

export function drawItemForPosition(position, rand) {
  // position 1 (leading) .. 12 (last). The further back, the spicier.
  const table = position <= 3
    ? ['mud', 'mud', 'bubble', 'chili', 'ghost']
    : position <= 7
      ? ['chili', 'bubble', 'mud', 'seed', 'magnet', 'ghost']
      : position <= 10
        ? ['chili', 'chili', 'seed', 'trio', 'magnet', 'bubble']
        : ['trio', 'storm', 'chili', 'seed', 'magnet'];
  return table[Math.floor(rand() * table.length)];
}

export const CONTROLS = [
  ['W / ↑', 'Accelerate'], ['S / ↓', 'Brake'], ['A D / ← →', 'Steer'],
  ['SHIFT', 'Hold to drift, release for boost'], ['SPACE / E', 'Use item'],
  ['1-4', 'Pick circuit (title)'], ['P', 'Pause'],
  ['M', 'Sound on/off'], ['R', 'Restart race'],
];
