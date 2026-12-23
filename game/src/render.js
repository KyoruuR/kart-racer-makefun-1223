// Rendering: pseudo-3D sunset coast road, vector karts and scenery,
// HUD with lap/position/item/minimap, title and results screens.
import { VIEW, SEG_LEN, ROAD_W, CAM_H, CAM_DEPTH, DRAW_DIST, PLAYER_Z, PALETTE, RACERS, ITEMS, TOTAL_LAPS, CONTROLS } from './config.js';
import { findSegment, wrapZ } from './track.js';
import { standings, formatTime } from './race.js';

export const BUTTONS = {
  start: { x: 490, y: 470, w: 300, h: 68, label: 'START RACE' },
  again: { x: 400, y: 596, w: 220, h: 54, label: 'RACE AGAIN' },
  title: { x: 660, y: 596, w: 220, h: 54, label: 'TITLE' },
  item: { x: 36, y: 576, w: 118, h: 118 },
};

let skyOffset = 0, hillOffset = 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

function poly(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function project(p, camX, camY, camZ) {
  p.camera.x = (p.world.x || 0) - camX;
  p.camera.y = p.world.y - camY;
  p.camera.z = p.world.z - camZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(VIEW.w / 2 + (p.screen.scale * p.camera.x * VIEW.w) / 2);
  p.screen.y = Math.round(VIEW.h / 2 - (p.screen.scale * p.camera.y * VIEW.h) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_W * VIEW.w) / 2);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function text(ctx, str, x, y, size, color = PALETTE.paper, align = 'center', weight = 900) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 7); ctx.strokeStyle = 'rgba(27,16,53,0.85)';
  ctx.strokeText(str, x, y); ctx.fillStyle = color; ctx.fillText(str, x, y);
}

// ---------- sky, sea and distant coast ----------
function drawSky(ctx, dt, curve, speedPct, time) {
  skyOffset += curve * speedPct * dt * 14;
  hillOffset += curve * speedPct * dt * 42;
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h * 0.62);
  g.addColorStop(0, PALETTE.skyTop); g.addColorStop(0.45, PALETTE.skyMid);
  g.addColorStop(0.78, PALETTE.skyLow); g.addColorStop(1, PALETTE.horizon);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Striped retro sun, low over the sea.
  const sunX = VIEW.w * 0.72 - (skyOffset % 60), sunY = 300, sunR = 92;
  ctx.save(); ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.clip();
  const sg = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
  sg.addColorStop(0, '#ffe66d'); sg.addColorStop(1, '#ff7b54');
  ctx.fillStyle = sg; ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);
  ctx.fillStyle = 'rgba(123,45,139,0.55)';
  for (let i = 0; i < 5; i++) ctx.fillRect(sunX - sunR, sunY + 18 + i * 17, sunR * 2, 3 + i * 2.4);
  ctx.restore();
  // Clouds and birds.
  ctx.fillStyle = 'rgba(255,214,224,0.5)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 - skyOffset * 2.2) % (VIEW.w + 320) + VIEW.w + 320) % (VIEW.w + 320) - 160;
    const cy = 52 + (i % 3) * 46;
    ctx.beginPath(); ctx.ellipse(cx, cy, 58, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 38, cy + 5, 40, 9, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(27,16,53,0.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 331 + time * 26 - skyOffset * 3) % (VIEW.w + 200) + VIEW.w + 200) % (VIEW.w + 200) - 100;
    const by = 92 + (i % 3) * 34 + Math.sin(time * 3 + i) * 5, flap = Math.sin(time * 9 + i * 2) * 6;
    ctx.beginPath(); ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx, by - 6, bx + 1, by);
    ctx.quadraticCurveTo(bx + 8, by - 6, bx + 15, by + flap); ctx.stroke();
  }
  // Sea band with sparkle, then island silhouettes.
  ctx.fillStyle = PALETTE.sea; ctx.fillRect(0, 348, VIEW.w, 66);
  ctx.fillStyle = PALETTE.seaLight;
  for (let i = 0; i < 46; i++) {
    const sx = ((i * 173 - hillOffset * 1.4) % VIEW.w + VIEW.w) % VIEW.w;
    ctx.fillRect(sx, 356 + (i % 5) * 11, 22 + (i % 3) * 14, 3);
  }
  ctx.fillStyle = '#4a2566';
  for (let i = 0; i < 6; i++) {
    const ix = ((i * 389 - hillOffset) % (VIEW.w + 420) + VIEW.w + 420) % (VIEW.w + 420) - 210;
    ctx.beginPath(); ctx.moveTo(ix - 150, 356); ctx.quadraticCurveTo(ix, 282 - (i % 3) * 26, ix + 160, 356); ctx.closePath(); ctx.fill();
  }
}

// ---------- scenery sprites (all drawn, no image files) ----------
function drawSprite(ctx, kind, x, y, unit, time) {
  const s = unit; // pixels per world unit at this depth
  ctx.save(); ctx.translate(x, y);
  if (kind === 'palm') {
    const h = 2500 * s;
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = Math.max(2, 130 * s); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(260 * s, -h * 0.6, 520 * s, -h); ctx.stroke();
    ctx.strokeStyle = '#2c7a27'; ctx.lineWidth = Math.max(2, 90 * s);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 1.25 - 0.15;
      ctx.beginPath(); ctx.moveTo(520 * s, -h);
      ctx.quadraticCurveTo(520 * s + Math.cos(a) * 850 * s, -h - Math.sin(a) * 620 * s,
        520 * s + Math.cos(a) * 1350 * s, -h - Math.sin(a) * 500 * s + 430 * s);
      ctx.stroke();
    }
    ctx.fillStyle = '#5a3a17';
    ctx.beginPath(); ctx.arc(470 * s, -h + 90 * s, 120 * s, 0, Math.PI * 2);
    ctx.arc(600 * s, -h + 110 * s, 105 * s, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'rock' || kind === 'coral') {
    ctx.fillStyle = kind === 'coral' ? '#ff7b9c' : '#8a7f8d';
    ctx.beginPath();
    ctx.moveTo(-700 * s, 0); ctx.lineTo(-420 * s, -620 * s); ctx.lineTo(-60 * s, -900 * s);
    ctx.lineTo(380 * s, -560 * s); ctx.lineTo(720 * s, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = kind === 'coral' ? '#ffb3c6' : '#a89cae';
    ctx.beginPath(); ctx.moveTo(-60 * s, -900 * s); ctx.lineTo(380 * s, -560 * s); ctx.lineTo(120 * s, -180 * s); ctx.lineTo(-260 * s, -420 * s); ctx.closePath(); ctx.fill();
  } else if (kind === 'umbrella') {
    ctx.strokeStyle = '#f8f4ec'; ctx.lineWidth = Math.max(2, 70 * s);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(120 * s, -1250 * s); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#f8f4ec' : '#e63946';
      ctx.beginPath(); ctx.moveTo(120 * s, -1250 * s);
      ctx.arc(120 * s, -1250 * s, 950 * s, Math.PI + (i * Math.PI) / 6, Math.PI + ((i + 1) * Math.PI) / 6);
      ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'sign') {
    ctx.fillStyle = '#6e4525'; ctx.fillRect(-60 * s, -1100 * s, 120 * s, 1100 * s);
    ctx.fillStyle = '#ffd93d'; roundRect(ctx, -620 * s, -1650 * s, 1240 * s, 620 * s, 90 * s); ctx.fill();
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = Math.max(2, 60 * s); ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath(); ctx.moveTo(-320 * s, -1500 * s); ctx.lineTo(180 * s, -1340 * s); ctx.lineTo(-320 * s, -1180 * s); ctx.closePath(); ctx.fill();
    ctx.fillRect(120 * s, -1420 * s, 330 * s, 160 * s);
  } else if (kind === 'shortcutSign') {
    ctx.fillStyle = '#6e4525'; ctx.fillRect(-60 * s, -1300 * s, 120 * s, 1300 * s);
    ctx.fillStyle = '#2c7a27'; roundRect(ctx, -900 * s, -2050 * s, 1800 * s, 760 * s, 110 * s); ctx.fill();
    ctx.strokeStyle = '#f8f4ec'; ctx.lineWidth = Math.max(2, 70 * s); ctx.stroke();
    if (s > 0.012) text(ctx, 'SHORTCUT →', 0, -1670 * s, 430 * s, '#f8f4ec');
  } else if (kind === 'lighthouse') {
    const h = 5200 * s;
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#e63946' : '#f8f4ec';
      const y0 = -h + (h / 5) * i, w0 = (520 - i * 34) * s;
      ctx.beginPath(); ctx.moveTo(-w0, y0 + h / 5); ctx.lineTo(-w0 + 34 * s, y0); ctx.lineTo(w0 - 34 * s, y0); ctx.lineTo(w0, y0 + h / 5); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = PALETTE.ink; ctx.fillRect(-330 * s, -h - 430 * s, 660 * s, 430 * s);
    ctx.fillStyle = '#ffd93d'; ctx.beginPath(); ctx.arc(0, -h - 215 * s, 165 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,61,0.20)';
    const sweep = Math.sin(time * 0.7) * 0.5;
    ctx.beginPath(); ctx.moveTo(0, -h - 215 * s);
    ctx.lineTo((Math.cos(sweep) * 5200) * s, (-h - 215 + Math.sin(sweep) * 1500) * s);
    ctx.lineTo((Math.cos(sweep) * 5200) * s, (-h + 900 + Math.sin(sweep) * 1500) * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.moveTo(-430 * s, -h - 430 * s); ctx.lineTo(0, -h - 900 * s); ctx.lineTo(430 * s, -h - 430 * s); ctx.closePath(); ctx.fill();
  } else if (kind === 'grandstand') {
    ctx.fillStyle = '#5b4a8a'; ctx.fillRect(-2100 * s, -1500 * s, 4200 * s, 1500 * s);
    const crowd = ['#ffd93d', '#ff5d8f', '#4cc9f0', '#80b918', '#f8f4ec', '#f4841f'];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 22; c++) {
      ctx.fillStyle = crowd[(r * 7 + c * 3) % crowd.length];
      ctx.beginPath(); ctx.arc((-1950 + c * 185) * s, (-1320 + r * 210 + Math.sin(time * 6 + c) * 26) * s, 74 * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.moveTo(-2300 * s, -1500 * s); ctx.lineTo(0, -2250 * s); ctx.lineTo(2300 * s, -1500 * s); ctx.closePath(); ctx.fill();
  } else if (kind === 'balloon') {
    const bob = Math.sin(time * 0.9 + x) * 160 * s;
    ctx.translate(0, -3300 * s + bob);
    const cols = ['#e63946', '#ffd93d', '#00b4a2', '#ff5d8f'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = cols[i];
      ctx.beginPath(); ctx.ellipse(0, 0, (950 - i * 210) * s, 1150 * s, 0, 0, Math.PI * 2);
      if (i % 2 === 0) ctx.fill();
    }
    ctx.fillStyle = '#ffd93d'; ctx.beginPath(); ctx.ellipse(0, 0, 330 * s, 1150 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6e4525'; ctx.lineWidth = Math.max(1.5, 45 * s);
    ctx.beginPath(); ctx.moveTo(-420 * s, 950 * s); ctx.lineTo(-260 * s, 1650 * s);
    ctx.moveTo(420 * s, 950 * s); ctx.lineTo(260 * s, 1650 * s); ctx.stroke();
    ctx.fillStyle = '#9c6a39'; ctx.fillRect(-300 * s, 1650 * s, 600 * s, 480 * s);
  }
  ctx.restore();
}

// ---------- the kart itself (rear three-quarter, all vector) ----------
export function drawKart(ctx, cx, baseY, w, racer, opts = {}) {
  const h = w * 0.8, steer = opts.steer || 0;
  ctx.save(); ctx.translate(cx, baseY);
  if (opts.spinAngle) ctx.rotate(opts.spinAngle);
  ctx.rotate(steer * 0.045);
  // Shadow
  ctx.fillStyle = 'rgba(20,8,40,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, h * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  // Boost flames
  if (opts.boost) {
    for (const fx of [-0.19, 0.19]) {
      const fl = h * (0.42 + Math.random() * 0.3);
      const g = ctx.createLinearGradient(0, -h * 0.16, 0, -h * 0.16 + fl);
      g.addColorStop(0, '#fff3b0'); g.addColorStop(0.4, '#ffb703'); g.addColorStop(1, 'rgba(230,57,70,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(w * fx - w * 0.07, -h * 0.18); ctx.lineTo(w * fx + w * 0.07, -h * 0.18);
      ctx.lineTo(w * fx + steer * w * 0.05, -h * 0.18 + fl); ctx.closePath(); ctx.fill();
    }
  }
  // Wheels: fat rears, smaller fronts peeking out
  const wheel = (x, y, ww, hh) => {
    ctx.fillStyle = '#191922'; roundRect(ctx, x - ww / 2, y - hh, ww, hh, ww * 0.32); ctx.fill();
    ctx.fillStyle = '#d9d9e3'; ctx.beginPath(); ctx.arc(x, y - hh / 2, ww * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = racer.body; ctx.beginPath(); ctx.arc(x, y - hh / 2, ww * 0.15, 0, Math.PI * 2); ctx.fill();
  };
  wheel(-w * 0.47, -h * 0.05, w * 0.17, h * 0.34);
  wheel(w * 0.47, -h * 0.05, w * 0.17, h * 0.34);
  wheel(-w * 0.4, -h * 0.3, w * 0.13, h * 0.24);
  wheel(w * 0.4, -h * 0.3, w * 0.13, h * 0.24);
  // Body shell
  ctx.fillStyle = racer.dark;
  ctx.beginPath();
  ctx.moveTo(-w * 0.46, -h * 0.1); ctx.quadraticCurveTo(-w * 0.5, -h * 0.44, -w * 0.3, -h * 0.5);
  ctx.lineTo(w * 0.3, -h * 0.5); ctx.quadraticCurveTo(w * 0.5, -h * 0.44, w * 0.46, -h * 0.1);
  ctx.quadraticCurveTo(0, h * 0.02, -w * 0.46, -h * 0.1); ctx.fill();
  ctx.fillStyle = racer.body;
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, -h * 0.16); ctx.quadraticCurveTo(-w * 0.45, -h * 0.42, -w * 0.27, -h * 0.48);
  ctx.lineTo(w * 0.27, -h * 0.48); ctx.quadraticCurveTo(w * 0.45, -h * 0.42, w * 0.42, -h * 0.16);
  ctx.quadraticCurveTo(0, -h * 0.05, -w * 0.42, -h * 0.16); ctx.fill();
  // Racing stripe + exhausts
  ctx.fillStyle = 'rgba(255,248,236,0.9)'; ctx.fillRect(-w * 0.055, -h * 0.48, w * 0.11, h * 0.34);
  ctx.fillStyle = '#8d99ae';
  for (const fx of [-0.19, 0.19]) { ctx.beginPath(); ctx.arc(w * fx, -h * 0.17, w * 0.045, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#2b2d42';
  for (const fx of [-0.19, 0.19]) { ctx.beginPath(); ctx.arc(w * fx, -h * 0.17, w * 0.026, 0, Math.PI * 2); ctx.fill(); }
  // Seat, driver torso and arms
  ctx.fillStyle = '#23233a'; roundRect(ctx, -w * 0.21, -h * 0.72, w * 0.42, h * 0.34, w * 0.07); ctx.fill();
  ctx.fillStyle = racer.dark; roundRect(ctx, -w * 0.16, -h * 0.78, w * 0.32, h * 0.34, w * 0.09); ctx.fill();
  ctx.strokeStyle = racer.skin; ctx.lineWidth = w * 0.075; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-w * 0.15, -h * 0.66); ctx.quadraticCurveTo(-w * 0.3, -h * 0.58, -w * 0.24 + steer * w * 0.04, -h * 0.5);
  ctx.moveTo(w * 0.15, -h * 0.66); ctx.quadraticCurveTo(w * 0.3, -h * 0.58, w * 0.24 + steer * w * 0.04, -h * 0.5); ctx.stroke();
  // Helmet with stripe
  const hy = -h * 0.9, hr = w * 0.165;
  ctx.fillStyle = racer.helmet; ctx.beginPath(); ctx.arc(steer * w * 0.03, hy, hr, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(steer * w * 0.03, hy, hr, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = racer.body; ctx.fillRect(steer * w * 0.03 - hr * 0.34, hy - hr, hr * 0.68, hr * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath();
  ctx.ellipse(steer * w * 0.03 - hr * 0.42, hy - hr * 0.45, hr * 0.3, hr * 0.16, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Spoiler with number plate
  ctx.fillStyle = '#23233a';
  ctx.fillRect(-w * 0.3, -h * 0.62, w * 0.05, h * 0.16); ctx.fillRect(w * 0.25, -h * 0.62, w * 0.05, h * 0.16);
  ctx.fillStyle = racer.body; roundRect(ctx, -w * 0.4, -h * 0.7, w * 0.8, h * 0.1, w * 0.03); ctx.fill();
  ctx.fillStyle = '#fff8ec'; roundRect(ctx, -w * 0.11, -h * 0.685, w * 0.22, h * 0.075, w * 0.02); ctx.fill();
  if (w > 60) text(ctx, String(opts.number || ''), 0, -h * 0.645, h * 0.07, PALETTE.ink);
  // Bubble shield
  if (opts.shield) {
    ctx.strokeStyle = 'rgba(76,201,240,0.9)'; ctx.lineWidth = Math.max(2, w * 0.018);
    ctx.fillStyle = 'rgba(76,201,240,0.16)';
    ctx.beginPath(); ctx.arc(0, -h * 0.48, w * 0.58, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.arc(0, -h * 0.48, w * 0.5, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke();
  }
  ctx.restore();
}

export function drawItemIcon(ctx, item, x, y, size) {
  ctx.save(); ctx.translate(x, y);
  const s = size / 100;
  if (item === 'chili') {
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.moveTo(-8 * s, -34 * s);
    ctx.quadraticCurveTo(38 * s, -18 * s, 30 * s, 22 * s);
    ctx.quadraticCurveTo(24 * s, 44 * s, -6 * s, 40 * s);
    ctx.quadraticCurveTo(-30 * s, 10 * s, -8 * s, -34 * s); ctx.fill();
    ctx.fillStyle = '#2c7a27';
    ctx.beginPath(); ctx.ellipse(2 * s, -38 * s, 20 * s, 10 * s, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2c7a27'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(8 * s, -42 * s); ctx.quadraticCurveTo(24 * s, -56 * s, 36 * s, -52 * s); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-8 * s, -6 * s, 7 * s, 20 * s, 0.35, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'bubble') {
    ctx.fillStyle = 'rgba(76,201,240,0.35)'; ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 6 * s;
    ctx.beginPath(); ctx.arc(0, 0, 38 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 27 * s, Math.PI * 1.1, Math.PI * 1.5); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(16 * s, 18 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'seed') {
    ctx.fillStyle = '#80b918';
    ctx.beginPath(); ctx.ellipse(0, 6 * s, 30 * s, 38 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a7c957';
    ctx.beginPath(); ctx.ellipse(-9 * s, -4 * s, 13 * s, 24 * s, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#386641';
    ctx.beginPath(); ctx.moveTo(0, -30 * s);
    ctx.quadraticCurveTo(-34 * s, -52 * s, -40 * s, -24 * s);
    ctx.quadraticCurveTo(-16 * s, -18 * s, 0, -30 * s);
    ctx.quadraticCurveTo(16 * s, -18 * s, 40 * s, -24 * s);
    ctx.quadraticCurveTo(34 * s, -52 * s, 0, -30 * s); ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath(); ctx.arc(-10 * s, 2 * s, 4.5 * s, 0, Math.PI * 2); ctx.arc(10 * s, 2 * s, 4.5 * s, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'mud') {
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath(); ctx.ellipse(0, 14 * s, 40 * s, 26 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9c6a39';
    ctx.beginPath(); ctx.ellipse(-6 * s, -2 * s, 28 * s, 22 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b07a45';
    ctx.beginPath(); ctx.ellipse(2 * s, -18 * s, 16 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a3a17';
    for (const [dx, dy] of [[-26, 26], [24, 30], [34, 8], [-36, 4]]) {
      ctx.beginPath(); ctx.arc(dx * s, dy * s, 6 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// ---------- road + world ----------
function renderSegment(ctx, seg) {
  const { p1, p2 } = seg, c = seg.color;
  const ground = c ? PALETTE.sand : PALETTE.sandDark;
  ctx.fillStyle = ground; ctx.fillRect(0, p2.screen.y, VIEW.w, p1.screen.y - p2.screen.y);
  // Grass verge between sand and rumble strips.
  poly(ctx, p1.screen.x - p1.screen.w * 1.32, p1.screen.y, p1.screen.x + p1.screen.w * 1.32, p1.screen.y,
    p2.screen.x + p2.screen.w * 1.32, p2.screen.y, p2.screen.x - p2.screen.w * 1.32, p2.screen.y,
    c ? PALETTE.grass : PALETTE.grassDark);
  const r1 = p1.screen.w / 7, r2 = p2.screen.w / 7;
  poly(ctx, p1.screen.x - p1.screen.w - r1, p1.screen.y, p1.screen.x - p1.screen.w, p1.screen.y,
    p2.screen.x - p2.screen.w, p2.screen.y, p2.screen.x - p2.screen.w - r2, p2.screen.y, c ? PALETTE.rumbleA : PALETTE.rumbleB);
  poly(ctx, p1.screen.x + p1.screen.w + r1, p1.screen.y, p1.screen.x + p1.screen.w, p1.screen.y,
    p2.screen.x + p2.screen.w, p2.screen.y, p2.screen.x + p2.screen.w + r2, p2.screen.y, c ? PALETTE.rumbleA : PALETTE.rumbleB);
  poly(ctx, p1.screen.x - p1.screen.w, p1.screen.y, p1.screen.x + p1.screen.w, p1.screen.y,
    p2.screen.x + p2.screen.w, p2.screen.y, p2.screen.x - p2.screen.w, p2.screen.y,
    c ? PALETTE.road : PALETTE.roadDark);
  if (seg.shortcut) {
    // Paved cut on the inside of the hairpin, edged in green paint.
    poly(ctx, p1.screen.x + p1.screen.w * 0.42, p1.screen.y, p1.screen.x + p1.screen.w * 1.48, p1.screen.y,
      p2.screen.x + p2.screen.w * 1.48, p2.screen.y, p2.screen.x + p2.screen.w * 0.42, p2.screen.y,
      c ? PALETTE.dirt : PALETTE.dirtDark);
    poly(ctx, p1.screen.x + p1.screen.w * 1.42, p1.screen.y, p1.screen.x + p1.screen.w * 1.52, p1.screen.y,
      p2.screen.x + p2.screen.w * 1.52, p2.screen.y, p2.screen.x + p2.screen.w * 1.42, p2.screen.y, '#2c7a27');
  }
  if (c && !seg.startLine) {
    const l1 = p1.screen.w / 42, l2 = p2.screen.w / 42;
    for (const laneX of [-0.34, 0.34]) {
      poly(ctx, p1.screen.x + p1.screen.w * laneX - l1, p1.screen.y, p1.screen.x + p1.screen.w * laneX + l1, p1.screen.y,
        p2.screen.x + p2.screen.w * laneX + l2, p2.screen.y, p2.screen.x + p2.screen.w * laneX - l2, p2.screen.y, PALETTE.lane);
    }
  }
  if (seg.startLine) {
    const cols = 10;
    for (let i = 0; i < cols; i++) {
      const t0 = -1 + (2 * i) / cols, t1 = -1 + (2 * (i + 1)) / cols;
      poly(ctx, p1.screen.x + p1.screen.w * t0, p1.screen.y, p1.screen.x + p1.screen.w * t1, p1.screen.y,
        p2.screen.x + p2.screen.w * t1, p2.screen.y, p2.screen.x + p2.screen.w * t0, p2.screen.y,
        (i + seg.index) % 2 ? '#f8f4ec' : '#191922');
    }
  }
  if (seg.fog > 0.02) {
    ctx.fillStyle = `rgba(255,150,110,${(seg.fog * 0.82).toFixed(3)})`;
    ctx.fillRect(0, p2.screen.y, VIEW.w, p1.screen.y - p2.screen.y);
  }
}

function screenPosFor(state, dist, x) {
  const track = state.track;
  const seg = findSegment(track, wrapZ(track, dist));
  const pct = ((wrapZ(track, dist) % SEG_LEN) / SEG_LEN);
  const sx = lerp(seg.p1.screen.x, seg.p2.screen.x, pct);
  const sy = lerp(seg.p1.screen.y, seg.p2.screen.y, pct);
  const sw = lerp(seg.p1.screen.w, seg.p2.screen.w, pct);
  const scale = lerp(seg.p1.screen.scale, seg.p2.screen.scale, pct);
  return { x: sx + sw * x, y: sy, scale, unit: (scale * VIEW.w) / 2, clip: seg.clip ?? VIEW.h, seg };
}

export function renderWorld(ctx, state, dt) {
  const track = state.track, p = state.player;
  const position = wrapZ(track, p.dist);
  const baseSeg = findSegment(track, position);
  const basePct = (position % SEG_LEN) / SEG_LEN;
  const playerSeg = findSegment(track, wrapZ(track, p.dist + PLAYER_Z));
  const playerPct = (wrapZ(track, p.dist + PLAYER_Z) % SEG_LEN) / SEG_LEN;
  const playerY = lerp(playerSeg.p1.world.y, playerSeg.p2.world.y, playerPct);

  drawSky(ctx, dt, baseSeg.curve, p.speed / 9200, state.time);

  let maxY = VIEW.h, x = 0, dx = -(baseSeg.curve * basePct);
  const drawn = [];
  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = track.segments[(baseSeg.index + n) % track.segments.length];
    const looped = seg.index < baseSeg.index;
    const camZ = position - PLAYER_Z - (looped ? track.length : 0);
    seg.fog = Math.pow(n / DRAW_DIST, 2.1) * 0.92;
    seg.clip = maxY;
    project(seg.p1, p.x * ROAD_W - x, CAM_H + playerY, camZ);
    project(seg.p2, p.x * ROAD_W - x - dx, CAM_H + playerY, camZ);
    x += dx; dx += seg.curve;
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    renderSegment(ctx, seg);
    drawn.push(seg);
    maxY = seg.p1.screen.y;
  }

  // Fill below the nearest segment so the road reaches the frame edge.
  if (drawn.length) {
    const near = drawn[0], ny = near.p1.screen.y;
    if (ny < VIEW.h) {
      ctx.fillStyle = near.color ? PALETTE.sand : PALETTE.sandDark;
      ctx.fillRect(0, ny, VIEW.w, VIEW.h - ny);
      const nx = near.p1.screen.x, nw = near.p1.screen.w;
      poly(ctx, nx - nw * 1.32, ny, nx + nw * 1.32, ny, nx + nw * 2.1, VIEW.h, nx - nw * 2.1, VIEW.h,
        near.color ? PALETTE.grass : PALETTE.grassDark);
      poly(ctx, nx - nw, ny, nx + nw, ny, nx + nw * 1.62, VIEW.h, nx - nw * 1.62, VIEW.h,
        near.color ? PALETTE.road : PALETTE.roadDark);
      if (near.shortcut) poly(ctx, nx + nw * 0.42, ny, nx + nw * 1.48, ny, nx + nw * 2.35, VIEW.h, nx + nw * 0.68, VIEW.h,
        near.color ? PALETTE.dirt : PALETTE.dirtDark);
    }
  }

  // Back-to-front: scenery, crates, hazards, seeds, rival karts, gantry.
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    const unit = (seg.p1.screen.scale * VIEW.w) / 2;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VIEW.w, seg.clip); ctx.clip();
    for (const spr of seg.sprites) {
      drawSprite(ctx, spr.kind, seg.p1.screen.x + spr.offset * seg.p1.screen.w,
        seg.p1.screen.y, unit * spr.size, state.time);
    }
    if (seg.index === 0) drawGantry(ctx, seg);
    for (const crate of seg.crates) {
      if (crate.taken > 0) continue;
      const cx = seg.p1.screen.x + crate.x * seg.p1.screen.w;
      const bob = Math.sin(state.time * 3.4 + crate.x * 5) * 130 * unit;
      drawCrate(ctx, cx, seg.p1.screen.y - 620 * unit + bob, 760 * unit, state.time);
    }
    ctx.restore();
  }
  // Things that move between segments.
  const things = [];
  for (const h of state.hazards) things.push({ kind: 'hazard', dist: h.dist, x: h.x });
  for (const s of state.seeds) things.push({ kind: 'seed', dist: s.dist, x: s.x });
  for (const r of state.rivals) things.push({ kind: 'rival', dist: r.dist, x: r.x, r });
  things.sort((a, b) => b.dist - a.dist);
  for (const t of things) {
    const dz = t.dist - p.dist;
    if (dz < -700 || dz > DRAW_DIST * SEG_LEN) continue;
    const pos = screenPosFor(state, t.dist, t.x);
    if (pos.y > VIEW.h + 80) continue;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VIEW.w, Math.max(pos.clip, pos.y)); ctx.clip();
    if (t.kind === 'rival') {
      const w = clamp(980 * pos.unit, 4, 460);
      drawKart(ctx, pos.x, pos.y, w, RACERS[t.r.i], {
        number: t.r.i + 1, steer: clamp((t.r.lane - t.r.x) * 2, -1, 1),
        spinAngle: t.r.spin > 0 ? (1.25 - t.r.spin) * Math.PI * 2 : 0,
      });
      if (w > 46) text(ctx, RACERS[t.r.i].name, pos.x, pos.y - w * 0.98, clamp(w * 0.17, 11, 24), '#fff8ec');
    } else if (t.kind === 'hazard') {
      const w = clamp(620 * pos.unit, 3, 240);
      ctx.fillStyle = '#6e4525';
      ctx.beginPath(); ctx.ellipse(pos.x, pos.y, w / 2, w * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9c6a39';
      ctx.beginPath(); ctx.ellipse(pos.x, pos.y - w * 0.05, w * 0.32, w * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      const w = clamp(430 * pos.unit, 4, 150);
      drawItemIcon(ctx, 'seed', pos.x, pos.y - w * 0.75 - Math.sin(state.time * 10) * w * 0.08, w);
    }
    ctx.restore();
  }

  // The player's own kart, big at the bottom of the frame.
  const shake = p.offroad && p.speed > 1200 ? (Math.random() - 0.5) * 7 : 0;
  const bounce = Math.sin(state.time * 22) * (p.speed / 9200) * 2.4;
  drawKart(ctx, VIEW.w / 2 + p.steerVis * 26, VIEW.h - 56 + bounce + shake, 308, RACERS[0], {
    number: 1, steer: p.steerVis, boost: p.boost > 0, shield: p.shield > 0,
    spinAngle: p.spin > 0 ? (1.25 - p.spin) * Math.PI * 2 : 0,
  });
  // Speed lines while boosting.
  if (p.boost > 0) {
    ctx.strokeStyle = 'rgba(255,248,236,0.32)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + state.time * 2;
      const r0 = 330 + (i % 3) * 60, r1 = r0 + 90;
      ctx.beginPath();
      ctx.moveTo(VIEW.w / 2 + Math.cos(a) * r0, VIEW.h / 2 + Math.sin(a) * r0 * 0.62);
      ctx.lineTo(VIEW.w / 2 + Math.cos(a) * r1, VIEW.h / 2 + Math.sin(a) * r1 * 0.62);
      ctx.stroke();
    }
  }
  for (const f of state.fx) {
    ctx.globalAlpha = clamp(f.life * 1.8, 0, 1);
    ctx.fillStyle = f.color;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCrate(ctx, cx, cy, size, time) {
  if (size < 5) return;
  ctx.save(); ctx.translate(cx, cy);
  ctx.rotate(Math.sin(time * 2.2 + cx) * 0.14);
  const g = ctx.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
  g.addColorStop(0, '#ffe66d'); g.addColorStop(0.55, '#ffb703'); g.addColorStop(1, '#fb8500');
  ctx.fillStyle = g; roundRect(ctx, -size / 2, -size / 2, size, size, size * 0.16); ctx.fill();
  ctx.strokeStyle = '#fff8ec'; ctx.lineWidth = Math.max(2, size * 0.07); ctx.stroke();
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  const s = size * 0.3;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? s * 0.45 : s;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawGantry(ctx, seg) {
  const { p1 } = seg, w = p1.screen.w;
  if (w < 26) return;
  const topY = p1.screen.y - w * 1.05, postW = Math.max(4, w * 0.09);
  ctx.fillStyle = '#23233a';
  ctx.fillRect(p1.screen.x - w * 1.18 - postW / 2, topY, postW, p1.screen.y - topY);
  ctx.fillRect(p1.screen.x + w * 1.18 - postW / 2, topY, postW, p1.screen.y - topY);
  ctx.fillStyle = '#2a1a5e';
  roundRect(ctx, p1.screen.x - w * 1.24, topY - w * 0.3, w * 2.48, w * 0.34, w * 0.05); ctx.fill();
  ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = Math.max(2, w * 0.03); ctx.stroke();
  if (w > 60) text(ctx, 'CORAL COAST GP', p1.screen.x, topY - w * 0.13, w * 0.21, '#ffd93d');
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? '#f8f4ec' : '#191922';
    ctx.fillRect(p1.screen.x - w * 1.24 + (i * w * 2.48) / 12, topY + w * 0.04, (w * 2.48) / 12, w * 0.09);
  }
}

// ---------- HUD ----------
function panel(ctx, x, y, w, h, alpha = 0.55) {
  ctx.fillStyle = `rgba(27,16,53,${alpha})`;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,248,236,0.35)'; ctx.lineWidth = 2; ctx.stroke();
}

export function renderHUD(ctx, state) {
  const p = state.player;
  // Lap + times, top left
  panel(ctx, 24, 20, 252, 104);
  text(ctx, `LAP ${Math.min(p.lap, TOTAL_LAPS)} / ${TOTAL_LAPS}`, 48, 52, 40, '#ffd93d', 'left');
  text(ctx, `TIME ${formatTime(state.time)}`, 48, 90, 24, '#fff8ec', 'left', 700);
  if (p.bestLap) text(ctx, `BEST ${formatTime(p.bestLap)}`, 48, 114, 20, '#8be9d8', 'left', 700);
  // Position, top right — the number that matters
  panel(ctx, VIEW.w - 216, 20, 192, 104);
  const suffix = ['st', 'nd', 'rd'][state.position - 1] || 'th';
  text(ctx, `${state.position}${suffix}`, VIEW.w - 120, 62, 62, state.position === 1 ? '#ffd93d' : '#fff8ec');
  text(ctx, 'OF 8 RACERS', VIEW.w - 120, 106, 19, '#ffb3c6', 'center', 700);
  drawMinimap(ctx, state);
  // Item slot, bottom left (also a click/tap target)
  const b = BUTTONS.item;
  panel(ctx, b.x, b.y, b.w, b.h, 0.62);
  if (p.roulette > 0) {
    const cycle = ['chili', 'bubble', 'seed', 'mud'][Math.floor(state.time * 12) % 4];
    drawItemIcon(ctx, cycle, b.x + b.w / 2, b.y + 52, 76);
    text(ctx, '...', b.x + b.w / 2, b.y + 98, 22, '#ffd93d');
  } else if (p.item) {
    drawItemIcon(ctx, p.item, b.x + b.w / 2, b.y + 50, 80);
    text(ctx, ITEMS[p.item].label, b.x + b.w / 2, b.y + 98, 17, ITEMS[p.item].color === '#9c6a39' ? '#e8b06a' : ITEMS[p.item].color);
  } else {
    text(ctx, 'ITEM', b.x + b.w / 2, b.y + 44, 24, 'rgba(255,248,236,0.45)');
    text(ctx, 'grab a crate!', b.x + b.w / 2, b.y + 76, 18, 'rgba(255,248,236,0.6)', 'center', 700);
  }
  text(ctx, 'SPACE', b.x + b.w / 2, b.y + b.h + 16, 16, 'rgba(255,248,236,0.75)', 'center', 700);
  // Speed + drift meter, bottom right
  const kmh = Math.round((p.speed / 9200) * 148);
  text(ctx, `${kmh}`, VIEW.w - 150, VIEW.h - 74, 74, p.boost > 0 ? '#ffd93d' : '#fff8ec', 'right');
  text(ctx, 'km/h', VIEW.w - 44, VIEW.h - 52, 24, '#ffb3c6', 'right', 700);
  if (p.drifting || p.driftCharge > 0) {
    const frac = clamp(p.driftCharge / 1.5, 0, 1);
    panel(ctx, VIEW.w - 316, VIEW.h - 138, 272, 30, 0.6);
    ctx.fillStyle = frac >= 1 ? '#ff5d8f' : frac > 0.37 ? '#4cc9f0' : '#8be9d8';
    roundRect(ctx, VIEW.w - 308, VIEW.h - 131, 256 * frac, 16, 8); ctx.fill();
    text(ctx, 'DRIFT', VIEW.w - 180, VIEW.h - 158, 19, '#fff8ec', 'center', 800);
  }
  if (p.boost > 0) text(ctx, 'BOOST!', VIEW.w - 180, VIEW.h - 176, 30, '#ffd93d');
  if (p.shield > 0) text(ctx, 'SHIELD UP', 95, 152, 22, '#4cc9f0');
  if (p.inShortcut) text(ctx, 'SHORTCUT!', VIEW.w / 2, 172, 32, '#80b918');
  if (state.messageT > 0 && state.message) {
    const scale = 1 + Math.max(0, state.messageT - 1.9) * 0.9;
    text(ctx, state.message, VIEW.w / 2, 224, Math.round(56 * scale), '#ffd93d');
  }
}

function drawMinimap(ctx, state) {
  const x = VIEW.w / 2 - 105, y = 16, w = 210, h = 128;
  panel(ctx, x, y, w, h, 0.5);
  const pts = state.track.mapPoints;
  const px = (pt) => x + 18 + pt.x * (w - 36), py = (pt) => y + 14 + pt.y * (h - 28);
  ctx.strokeStyle = 'rgba(255,248,236,0.85)'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((pt, i) => (i === 0 ? ctx.moveTo(px(pt), py(pt)) : ctx.lineTo(px(pt), py(pt))));
  ctx.closePath(); ctx.stroke();
  const dot = (dist, color, r) => {
    const idx = Math.floor((wrapZ(state.track, dist) / state.track.length) * pts.length) % pts.length;
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(px(pts[idx]), py(pts[idx]), r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1b1035'; ctx.lineWidth = 1.6; ctx.stroke();
  };
  for (const r of state.rivals) dot(r.dist, RACERS[r.i].body, 5);
  dot(state.player.dist, '#ffd93d', 7.5);
}

// ---------- screens ----------
function drawButton(ctx, b, hover) {
  ctx.fillStyle = hover ? '#ffb703' : '#e63946';
  roundRect(ctx, b.x, b.y, b.w, b.h, 18); ctx.fill();
  ctx.strokeStyle = '#fff8ec'; ctx.lineWidth = 3.5; ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 2, 30, '#fff8ec');
}

export function renderTitle(ctx, state, pointer) {
  // Logo over the live coast scene.
  text(ctx, 'TURBO', VIEW.w / 2, 108, 104, '#ffd93d');
  text(ctx, 'TUMBLE', VIEW.w / 2, 206, 104, '#ff5d8f');
  text(ctx, 'CORAL COAST KART GRAND PRIX', VIEW.w / 2, 272, 34, '#fff8ec');
  text(ctx, '3 laps · 8 racers · items, drifts and one sneaky shortcut', VIEW.w / 2, 312, 25, '#8be9d8', 'center', 700);
  // Racer lineup cards
  RACERS.forEach((r, i) => {
    const cx = 238 + i * 115, cy = 408;
    panel(ctx, cx - 52, cy - 58, 104, 116, 0.5);
    drawKart(ctx, cx, cy + 34, 88, r, { number: i + 1 });
    text(ctx, r.name, cx, cy + 48, 19, i === 0 ? '#ffd93d' : '#fff8ec');
  });
  const b = BUTTONS.start;
  drawButton(ctx, b, pointer.x >= b.x && pointer.x <= b.x + b.w && pointer.y >= b.y && pointer.y <= b.y + b.h);
  text(ctx, 'or press ENTER', VIEW.w / 2, b.y + b.h + 26, 20, 'rgba(255,248,236,0.85)', 'center', 700);
  // Controls strip
  panel(ctx, 190, 612, 900, 84, 0.55);
  CONTROLS.slice(0, 5).forEach(([k, v], i) => {
    const cx = 292 + i * 178;
    text(ctx, k, cx, 640, 22, '#ffd93d');
    text(ctx, v.split(',')[0], cx, 670, 17, '#fff8ec', 'center', 700);
  });
}

export function renderCountdown(ctx, n) {
  const label = n > 0 ? String(Math.ceil(n)) : 'GO!';
  ctx.fillStyle = 'rgba(27,16,53,0.16)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, label, VIEW.w / 2, 272, n > 0 ? 140 : 150, n > 0 ? '#fff8ec' : '#80b918');
  text(ctx, n > 0 ? 'hold W to rev… release on GO for a rocket start' : '', VIEW.w / 2, 428, 26, '#ffd93d', 'center', 700);
}

export function renderResults(ctx, state, pointer) {
  const order = standings(state);
  const myPlace = order.findIndex((s) => s.i === 0) + 1;
  ctx.fillStyle = 'rgba(27,16,53,0.45)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 340, 52, 600, 524, 0.82);
  text(ctx, myPlace === 1 ? '🏆 YOU WIN!' : 'FINISH!', VIEW.w / 2, 104, 58, '#ffd93d');
  text(ctx, myPlace === 1 ? 'Coral Coast champion — what a race!' : `You crossed the line ${myPlace}${['st', 'nd', 'rd'][myPlace - 1] || 'th'} of 8`, VIEW.w / 2, 150, 25, '#fff8ec', 'center', 700);
  order.forEach((s, idx) => {
    const y = 202 + idx * 44, r = RACERS[s.i];
    if (s.i === 0) { ctx.fillStyle = 'rgba(255,201,60,0.22)'; roundRect(ctx, 376, y - 20, 528, 40, 10); ctx.fill(); }
    text(ctx, `${idx + 1}.`, 420, y, 27, idx === 0 ? '#ffd93d' : '#fff8ec', 'right');
    ctx.fillStyle = r.body; ctx.beginPath(); ctx.arc(452, y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff8ec'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, r.name, 480, y, 27, s.i === 0 ? '#ffd93d' : '#fff8ec', 'left');
    const timeStr = s.finished ? formatTime(s.finishTime)
      : `+${Math.max(0, (TOTAL_LAPS * state.track.length - s.dist) / 7600).toFixed(1)}s`;
    text(ctx, timeStr, 876, y, 25, '#8be9d8', 'right', 700);
  });
  if (state.player.bestLap) text(ctx, `Your best lap ${formatTime(state.player.bestLap)}`, VIEW.w / 2, 562, 23, '#ffb3c6', 'center', 700);
  for (const key of ['again', 'title']) {
    const b = BUTTONS[key];
    drawButton(ctx, b, pointer.x >= b.x && pointer.x <= b.x + b.w && pointer.y >= b.y && pointer.y <= b.y + b.h);
  }
}

export function renderPause(ctx) {
  ctx.fillStyle = 'rgba(27,16,53,0.55)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, 'PAUSED', VIEW.w / 2, 300, 76, '#ffd93d');
  text(ctx, 'P to resume · R to restart · M for sound', VIEW.w / 2, 368, 26, '#fff8ec', 'center', 700);
}
