// The Gloaming Catch — all sound is synthesised with WebAudio: no audio files, nothing to
// load. A soft plucked-string loop for the day, water lapping underneath, and short cues for
// the cast, the nibble, the strike, the reel and the catch. Everything is created lazily on
// the first user gesture, as browsers require, and M mutes the whole bank.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = 0;
let nextNoteAt = 0;
let chordStep = 0;

// A slow pentatonic drift in D: dawn chords that never quite resolve, like waiting.
const CHORDS = [
  [146.83, 220.0, 293.66, 369.99],
  [130.81, 196.0, 261.63, 329.63],
  [110.0, 164.81, 220.0, 277.18],
  [98.0, 146.83, 220.0, 293.66],
];

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startWater();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, gain, slideTo, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain, filterFreq, delay = 0, sweepTo = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  filter.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// Filtered noise on a slow swell: the lake lapping the dock piles.
function startWater() {
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) {
    last = last * 0.96 + (Math.random() * 2 - 1) * 0.04;
    data[i] = last * 3;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
}

// Called once a frame from the main loop; schedules the next plucked note when due.
export function tickMusic(dt, playing) {
  if (!ctx || muted || !playing) return;
  musicTimer -= dt;
  if (musicTimer > 0) return;
  musicTimer = 1.6 + Math.random() * 1.4;
  const chord = CHORDS[chordStep % CHORDS.length];
  chordStep += 1;
  // Two soft plucks per chord, a beat apart, triangle wave with a long tail.
  tone(chord[0], 2.6, 'sine', 0.10);
  const pick = chord[1 + Math.floor(Math.random() * (chord.length - 1))];
  tone(pick, 2.2, 'triangle', 0.07, 0, 0.28);
  if (Math.random() < 0.45) tone(pick * 2, 1.4, 'sine', 0.025, 0, 0.85);
}

export const sfx = {
  castCharge() { tone(180, 0.18, 'sine', 0.05, 320); },
  castRelease() { noiseBurst(0.45, 0.20, 900, 0, 2600); },
  plop(big = false) {
    tone(big ? 210 : 320, 0.22, 'sine', 0.16, 70);
    noiseBurst(0.25, big ? 0.22 : 0.12, 700, 0, 300);
  },
  nibble() { tone(660, 0.07, 'sine', 0.05, 520); },
  bite() {
    tone(880, 0.12, 'triangle', 0.14, 1180);
    tone(1320, 0.16, 'triangle', 0.10, 1560, 0.07);
  },
  hook() { noiseBurst(0.18, 0.24, 1800, 0, 700); tone(240, 0.2, 'triangle', 0.12, 420); },
  perfect() {
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.35, 'triangle', 0.09, 0, i * 0.07));
  },
  reelTick() { tone(1500 + Math.random() * 500, 0.03, 'square', 0.015); },
  strain() { tone(120, 0.16, 'sawtooth', 0.05, 90); },
  splash() { noiseBurst(0.35, 0.20, 1000, 0, 420); },
  snap() {
    noiseBurst(0.12, 0.30, 3000, 0, 900);
    tone(520, 0.35, 'triangle', 0.10, 130, 0.03);
  },
  escape() { tone(420, 0.5, 'sine', 0.10, 160); noiseBurst(0.4, 0.14, 800, 0, 350); },
  catchJingle(rarity = 0) {
    const base = [523, 587, 659, 784, 880, 1047];
    const n = 3 + Math.min(3, rarity);
    for (let i = 0; i < n; i += 1) tone(base[i], 0.45, 'triangle', 0.10, 0, i * 0.11);
    tone(base[n - 1] * 2, 0.7, 'sine', 0.05, 0, n * 0.11);
  },
  coin() { tone(1568, 0.12, 'square', 0.045); tone(2093, 0.28, 'square', 0.04, 0, 0.08); },
  buy() { sfx.coin(); tone(784, 0.3, 'triangle', 0.08, 0, 0.05); },
  denied() { tone(196, 0.22, 'triangle', 0.09, 147); },
  page() { noiseBurst(0.12, 0.08, 2400, 0, 1200); },
  dayEnd() {
    [392, 494, 587, 784].forEach((f, i) => tone(f, 1.1, 'triangle', 0.08, 0, i * 0.22));
  },
  bird() {
    const f = 2200 + Math.random() * 900;
    tone(f, 0.09, 'sine', 0.03, f * 1.25);
    tone(f * 1.1, 0.11, 'sine', 0.025, f * 0.9, 0.13);
  },
};
