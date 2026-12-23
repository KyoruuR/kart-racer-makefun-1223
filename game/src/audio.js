// All sound is synthesized with WebAudio — no audio files, created lazily
// on the first input so browsers never block it.
let ctx = null, master = null, engineOsc = null, engineGain = null, muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 60;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 700;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(master);
    engineOsc.start();
  } catch { ctx = null; }
}

export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; }
export function isMuted() { return muted; }

// Engine pitch follows speed; a little wobble sells the kart feel.
export function engineSound(speedRatio, drifting) {
  if (!ctx || !engineOsc) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(55 + speedRatio * 210 + (drifting ? 25 : 0), t, 0.06);
  engineGain.gain.setTargetAtTime(speedRatio > 0.02 ? 0.045 + speedRatio * 0.05 : 0, t, 0.09);
}

function tone(freq, dur, type = 'square', vol = 0.16, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g).connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
}

export const sfx = {
  countdown(final) { tone(final ? 880 : 440, final ? 0.5 : 0.18, 'square', 0.2); },
  pickup() { tone(660, 0.1, 'square', 0.14); tone(990, 0.16, 'square', 0.14, null, 0.08); },
  roulette() { tone(520 + Math.random() * 500, 0.05, 'square', 0.06); },
  boost() { tone(220, 0.55, 'sawtooth', 0.16, 880); },
  driftBoost(tier) { tone(330 + tier * 160, 0.4, 'sawtooth', 0.15, 990 + tier * 220); },
  shield() { tone(520, 0.3, 'sine', 0.18, 780); },
  launch() { tone(900, 0.35, 'square', 0.12, 300); },
  splat() { tone(180, 0.3, 'triangle', 0.22, 60); },
  spin() { tone(700, 0.7, 'square', 0.14, 140); },
  bump() { tone(120, 0.15, 'triangle', 0.2, 70); },
  lap() { tone(784, 0.14, 'square', 0.16); tone(1046, 0.22, 'square', 0.16, null, 0.13); },
  fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.28, 'square', 0.16, null, i * 0.16)); },
  click() { tone(700, 0.06, 'square', 0.1); },
};

// A breezy two-chord loop under the race, quiet enough to ignore.
let musicTimer = 0;
export function musicTick(dt, playing) {
  if (!ctx || !playing) return;
  musicTimer -= dt;
  if (musicTimer > 0) return;
  musicTimer = 0.42;
  const bar = Math.floor(ctx.currentTime / 0.42) % 16;
  const bass = [131, 131, 175, 196][Math.floor(bar / 4) % 4];
  if (bar % 2 === 0) tone(bass, 0.34, 'triangle', 0.07);
  const arp = [523, 659, 784, 659, 587, 740, 880, 740];
  tone(arp[bar % 8], 0.2, 'sine', 0.035);
}
