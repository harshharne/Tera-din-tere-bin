'use client';
// Sound for the game, built with Tone.js. Taps are tuned to D major pentatonic
// (raag Bhupali: Sa Re Ga Pa Dha — D E F# A B), so whatever you tap, it never sounds wrong.
// Instruments: a kalimba for taps, a paper rustle and a low thud.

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
  if (m) stopAmbient();
  else { sfx.tap(); startAmbient(); }
}

// ── ambient: a small, bouncy tune, very quiet ───────────────────────────────
// Marimba plays an oom-pa-pa bass in a lilting 6/8 (like a dadra / folk swing),
// a kalimba plays little cheerful hooks on top (D major pentatonic, so it can't
// sound sad), and a music box sparkles now and then. Motifs and rests are picked
// at random so it doesn't loop like a ringtone. It fades out when the tab is
// hidden and dips whenever a voice note is recording or playing.
// Samples: FluidR3_GM soundfont (CC BY 3.0) via midi-js-soundfonts.
const AMB_DB = -5;
let amb = null;
let ambRunning = false;
let ducked = false;

const KALIMBA = { D4: 'kalimba-D4.mp3', A4: 'kalimba-A4.mp3', D5: 'kalimba-D5.mp3', A5: 'kalimba-A5.mp3' };
const MARIMBA = { G2: 'marimba-G2.mp3', A2: 'marimba-A2.mp3', D3: 'marimba-D3.mp3', A3: 'marimba-A3.mp3', D4: 'marimba-D4.mp3', A4: 'marimba-A4.mp3' };
const MUSICBOX = { A5: 'musicbox-A5.mp3', D6: 'musicbox-D6.mp3' };

// one bar = six eighth notes; each motif is two bars (12 steps), null = rest
const _ = null;
const MOTIFS = [
  ['D5', _, 'E5', 'F#5', _, 'A5', 'F#5', _, 'E5', 'D5', _, _],
  ['A4', _, 'B4', 'D5', _, 'E5', 'D5', _, 'B4', 'A4', _, _],
  ['F#5', 'A5', 'B5', 'A5', 'F#5', 'E5', 'D5', _, _, _, _, _],
  ['B4', _, 'A4', 'B4', 'D5', _, 'E5', _, 'D5', _, _, _],
  ['D5', 'D5', _, 'E5', 'E5', _, 'F#5', 'E5', 'D5', 'B4', _, _],
  ['A5', _, 'F#5', _, 'E5', 'D5', 'E5', _, _, 'D5', _, _],
];
// D D G A, twice. [root, fifth, the two notes of the little "pa"]
const BARS = [
  ['D3', 'A3', 'F#4', 'A4'], ['D3', 'A3', 'F#4', 'A4'], ['G2', 'D3', 'G4', 'B4'], ['A2', 'E3', 'A4', 'C#5'],
  ['D3', 'A3', 'F#4', 'A4'], ['D3', 'A3', 'F#4', 'A4'], ['G2', 'D3', 'G4', 'B4'], ['A2', 'E3', 'E4', 'A4'],
];
const rnd = (a, b) => a + Math.random() * (b - a);

export function makeAmbient(T, base = '/sounds/') {
  const master = new T.Volume(-80).toDestination();
  const verb = new T.Reverb({ decay: 2.8, wet: 0.3 }).connect(master);
  const soft = new T.Filter(5000, 'lowpass').connect(verb);

  const marimba = new T.Sampler({ urls: MARIMBA, baseUrl: base, release: 0.8 }).connect(soft);
  marimba.volume.value = 8;
  const kalimba = new T.Sampler({ urls: KALIMBA, baseUrl: base, release: 1.2 }).connect(soft);
  kalimba.volume.value = 7;
  const box = new T.Sampler({ urls: MUSICBOX, baseUrl: base, release: 1.5 }).connect(verb);
  box.volume.value = 3;

  let step = 0;
  let motif = null;
  const loop = new T.Loop((time) => {
    if (!marimba.loaded || !kalimba.loaded) return;
    const bar = Math.floor(step / 6) % BARS.length;
    const beat = step % 6;
    const [root, fifth, p1, p2] = BARS[bar];
    const t = time + rnd(0, 0.012);

    // oom (1) … pa-pa (3) … oom (4) … pa (6)
    if (beat === 0) marimba.triggerAttackRelease(root, '4n', t, rnd(0.5, 0.6));
    if (beat === 3) marimba.triggerAttackRelease(fifth, '4n', t, rnd(0.32, 0.4));
    if (beat === 2 || beat === 5) marimba.triggerAttackRelease([p1, p2], '8n', t, rnd(0.16, 0.22));

    // every two bars: maybe start a new little hook, maybe rest
    if (step % 12 === 0) motif = Math.random() < 0.7 ? MOTIFS[Math.floor(Math.random() * MOTIFS.length)] : null;
    const n = motif?.[step % 12];
    if (n) kalimba.triggerAttackRelease(n, '8n', t, rnd(0.38, 0.52));

    // a music-box twinkle at the end of the cycle, sometimes
    if (bar === 7 && beat === 0 && box.loaded && Math.random() < 0.45) {
      ['D6', 'A5', 'F#5'].forEach((m, k) => box.triggerAttackRelease(m, '8n', t + k * 0.11, 0.3));
    }
    step++;
  }, '8n');

  return {
    master,
    start(at = 0) {
      const tr = T.getTransport();
      tr.bpm.value = 92;
      tr.timeSignature = [6, 8];
      step = 0;
      loop.start(at);
    },
    stop() { loop.stop(); },
  };
}

function startAmbient() {
  if (muted || !T || !kit || ambRunning || T.getContext().state !== 'running') return;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
  if (!amb) amb = makeAmbient(T);
  amb.start(0);
  T.getTransport().start();
  amb.master.volume.rampTo(ducked ? -70 : AMB_DB, 3);
  ambRunning = true;
}

function stopAmbient() {
  if (!amb || !ambRunning) return;
  ambRunning = false;
  amb.master.volume.rampTo(-80, 1.5);
  setTimeout(() => { if (!ambRunning) { amb.stop(); T.getTransport().pause(); } }, 1700);
}

// dip the drone while a voice note records or plays
export function duckAmbient(on) {
  ducked = on;
  if (amb && ambRunning) amb.master.volume.rampTo(on ? -70 : AMB_DB, on ? 0.4 : 2);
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

  // the kalimba voices the taps once its samples arrive
  const tine = new T.Sampler({ urls: { D4: 'kalimba-D4.mp3', A4: 'kalimba-A4.mp3', D5: 'kalimba-D5.mp3', A5: 'kalimba-A5.mp3' }, baseUrl: '/sounds/', release: 0.9 }).connect(verb);
  tine.volume.value = 9;

  return { pluck, thud, paper, bp, tine };
}

// Load Tone early, but only start audio on the first real tap (browser rule).
export function primeSound() {
  if (typeof window === 'undefined' || loading) return;
  loading = import('tone').then((mod) => { T = mod; });
  // Browsers only allow sound after a real tap/click/key. Safari is picky about
  // which events count, so listen to several and keep trying until it's running.
  const EVENTS = ['pointerdown', 'pointerup', 'mousedown', 'touchend', 'click', 'keydown'];
  const unlock = () => {
    if (!T) return;
    // lets iPhones play even with the silent switch on (Safari 16.4+)
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    T.start().then(() => {
      if (T.getContext().state !== 'running') return;
      if (!kit) kit = build();
      startAmbient();
      EVENTS.forEach((e) => window.removeEventListener(e, unlock, true));
    }).catch(() => {});
  };
  EVENTS.forEach((e) => window.addEventListener(e, unlock, true));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') stopAmbient(); else startAmbient();
  });
}

function play(fn) {
  if (muted || !T || !kit || T.getContext().state !== 'running') return;
  try { fn(kit, T.now()); } catch {}
}

const note = (k, n, t, v = 0.5, d = '16n') =>
  k.tine?.loaded ? k.tine.triggerAttackRelease(n, '8n', t, Math.min(1, v * 1.3)) : k.pluck.triggerAttackRelease(n, d, t, v);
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
    ['D4', 'A4', 'D5'].forEach((n, i) => note(k, n, t + 0.08 + i * 0.03, 0.4));
  }),
  sync: () => play((k, t) => run(k, t, ['D5', 'F#5', 'A5', 'D6'], 0.055, 0.5)),
  close: () => play((k, t) => run(k, t, ['A4', 'B4'], 0.09, 0.4)),
  second: () => play((k, t) => run(k, t, ['D5', 'F#5', 'A5'], 0.08, 0.45)),
  miss: () => play((k, t) => run(k, t, ['E4', 'D4'], 0.14, 0.3)),
  welcome: () => play((k, t) => run(k, t, ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5'], 0.075, 0.38)),
};
