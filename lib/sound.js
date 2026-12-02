'use client';
// Sound for the game, built with Tone.js. Everything is tuned to raag Bhupali
// (Sa Re Ga Pa Dha — D E F# A B), so whatever you tap, it never sounds wrong.
// The instruments are a soft kalimba/santoor-ish pluck, a paper rustle and a low thud.

let T = null;
let kit = null;
let loading = null;
let muted = false;

const SCALE = ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6'];

try { muted = localStorage.getItem('13din:sound') === 'off'; } catch {}

export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem('13din:sound', m ? 'off' : 'on'); } catch {}
  if (!m) sfx.tap();
}

function build() {
  const out = new T.Volume(-8).toDestination();
  const verb = new T.Reverb({ decay: 2.6, wet: 0.28 }).connect(out);

  const pluck = new T.PolySynth(T.FMSynth, {
    harmonicity: 3.01,
    modulationIndex: 9,
    oscillator: { type: 'sine' },
    envelope: { attack: 0.002, decay: 0.5, sustain: 0, release: 0.35 },
    modulation: { type: 'sine' },
    modulationEnvelope: { attack: 0.001, decay: 0.18, sustain: 0, release: 0.2 },
  }).connect(verb);
  pluck.maxPolyphony = 24;
  pluck.volume.value = -10;

  const thud = new T.MembraneSynth({
    pitchDecay: 0.04, octaves: 5,
    envelope: { attack: 0.001, decay: 0.45, sustain: 0, release: 0.3 },
  }).connect(verb);
  thud.volume.value = -6;

  const bp = new T.Filter({ type: 'bandpass', frequency: 2400, Q: 0.8 }).connect(verb);
  const paper = new T.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.004, decay: 0.14, sustain: 0, release: 0.05 } }).connect(bp);
  paper.volume.value = -18;

  return { pluck, thud, paper, bp };
}

// Load Tone early, but only start audio on the first real tap (browser rule).
export function primeSound() {
  if (typeof window === 'undefined' || loading) return;
  loading = import('tone').then((mod) => { T = mod; });
  const unlock = () => {
    if (!T) return;
    T.start().then(() => { if (!kit) kit = build(); }).catch(() => {});
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

function play(fn) {
  if (muted || !T || !kit || T.getContext().state !== 'running') return;
  try { fn(kit, T.now()); } catch {}
}

const note = (k, n, t, v = 0.5, d = '16n') => k.pluck.triggerAttackRelease(n, d, t, v);
const run = (k, t, notes, gap = 0.06, v = 0.45) => notes.forEach((n, i) => note(k, n, t + i * gap, v));

export const sfx = {
  tap: () => play((k, t) => note(k, 'A5', t, 0.22, '32n')),
  next: () => play((k, t) => run(k, t, ['F#5', 'A5'], 0.05, 0.25)),
  pick: (i = 0) => play((k, t) => note(k, SCALE[5 + (i % 5)], t, 0.45)),
  tick: (v = 5) => play((k, t) => note(k, SCALE[Math.max(0, Math.min(10, v))], t, 0.35, '32n')),
  flip: () => play((k, t) => { k.bp.frequency.setValueAtTime(1800, t); k.bp.frequency.linearRampToValueAtTime(3600, t + 0.12); k.paper.triggerAttackRelease(0.14, t); }),
  page: () => play((k, t) => { k.paper.triggerAttackRelease(0.1, t); k.paper.triggerAttackRelease(0.12, t + 0.09); }),
  locked: () => play((k, t) => k.thud.triggerAttackRelease('A1', '16n', t, 0.35)),
  mood: (kind) => play((k, t) => {
    if (kind === 'sun') run(k, t, ['D5', 'F#5', 'A5', 'B5'], 0.07, 0.45);
    else if (kind === 'cloudy') run(k, t, ['D4', 'A4', 'E5'], 0.11, 0.4);
    else if (kind === 'rain') run(k, t, ['B5', 'A5', 'F#5', 'E5', 'D5'], 0.13, 0.32);
    else { k.thud.triggerAttackRelease('D2', '8n', t, 0.6); run(k, t + 0.12, ['E4', 'B3'], 0.16, 0.35); }
  }),
  made: () => play((k, t) => run(k, t, ['D5', 'A5'], 0.08, 0.45)),
  count: () => play((k, t) => note(k, 'B5', t, 0.3, '32n')),
  timeUp: () => play((k, t) => { note(k, 'D6', t, 0.5, '8n'); note(k, 'A5', t, 0.4, '8n'); }),
  recStart: () => play((k, t) => run(k, t, ['A4', 'D5'], 0.07, 0.45)),
  recStop: () => play((k, t) => run(k, t, ['D5', 'A4'], 0.07, 0.4)),
  seal: () => play((k, t) => {
    k.thud.triggerAttackRelease('D2', '8n', t, 0.9);
    k.pluck.triggerAttackRelease(['D4', 'A4', 'D5'], '4n', t + 0.08, 0.35);
  }),
  sync: () => play((k, t) => run(k, t, ['D5', 'F#5', 'A5', 'D6'], 0.055, 0.5)),
  close: () => play((k, t) => run(k, t, ['A4', 'B4'], 0.09, 0.4)),
  miss: () => play((k, t) => run(k, t, ['E4', 'D4'], 0.14, 0.3)),
  welcome: () => play((k, t) => run(k, t, ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5'], 0.075, 0.38)),
};
