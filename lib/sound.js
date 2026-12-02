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
  if (m) stopAmbient();
  else { sfx.tap(); startAmbient(); }
}

// ── ambient: real sampled sitar + harmonium, very quiet ─────────────────────
// A sitar plays a tanpura-style Pa–Sa–Sa–Sa cycle. Under it a harmonium holds
// Sa and Pa like a shruti box, and every so often the sitar plays a short,
// unhurried alaap phrase in Bhupali. It fades out when the tab is hidden and
// dips whenever a voice note is recording or playing.
// Samples: FluidR3_GM sitar (CC BY 3.0) and tonejs-instruments harmonium (CC BY 3.0).
const AMB_DB = -1;
let amb = null;
let ambRunning = false;
let ducked = false;

const SITAR = { D2: 'sitar-D2.mp3', A2: 'sitar-A2.mp3', D3: 'sitar-D3.mp3', A3: 'sitar-A3.mp3', D4: 'sitar-D4.mp3', A4: 'sitar-A4.mp3', D5: 'sitar-D5.mp3' };
const HARMONIUM = { A2: 'harmonium-A2.mp3', D3: 'harmonium-D3.mp3', A3: 'harmonium-A3.mp3' };
// Raag Yaman, the evening raag, with Sa = D: D E F# G# A B C#.
// (Bhupali, which the taps use, sits inside Yaman, so the two never clash.)
const PHRASES = [
  ['C#4', 'E4', 'F#4', 'E4', 'D4'],          // ni re ga re sa
  ['F#4', 'G#4', 'B4', 'C#5', 'D5'],         // ga ma dha ni sa
  ['A4', 'G#4', 'F#4', 'E4', 'D4'],          // pa ma ga re sa
  ['C#4', 'B3', 'A3', 'B3', 'C#4', 'D4'],    // ni dha pa dha ni sa
  ['B4', 'A4', 'G#4', 'F#4', 'E4', 'F#4'],   // dha pa ma ga re ga
  ['E4', 'F#4', 'G#4', 'F#4', 'E4', 'D4'],   // re ga ma ga re sa
];
const rnd = (a, b) => a + Math.random() * (b - a);

export function makeAmbient(T, base = '/sounds/') {
  const master = new T.Volume(-80).toDestination();
  const verb = new T.Reverb({ decay: 9, wet: 0.64 }).connect(master);
  const warm = new T.Filter(2200, 'lowpass').connect(verb);

  const tanpura = new T.Sampler({ urls: SITAR, baseUrl: base, attack: 0.03, release: 3 }).connect(warm);
  tanpura.volume.value = 6;
  const lead = new T.Sampler({ urls: SITAR, baseUrl: base, attack: 0.015, release: 2.5 }).connect(warm);
  lead.volume.value = 6;
  const shrutiTone = new T.Filter(1300, 'lowpass').connect(verb);
  const shruti = new T.Sampler({ urls: HARMONIUM, baseUrl: base, attack: 2.5, release: 4 }).connect(shrutiTone);
  shruti.volume.value = -21;

  const strings = ['A2', 'D3', 'D3', 'D2'];
  let i = 0;
  const cycle = new T.Loop((time) => {
    if (!tanpura.loaded) return;
    tanpura.triggerAttackRelease(strings[i % 4], 3.5, time + rnd(0, 0.05), rnd(0.24, 0.36));
    i++;
  }, 1.9);

  const breath = new T.Loop((time) => {
    if (shruti.loaded) shruti.triggerAttackRelease(['D3', 'A3'], 7, time, 0.5);
  }, 6);

  let wait = 3;
  const alaap = new T.Loop((time) => {
    if (--wait > 0 || !lead.loaded) return;
    const ph = PHRASES[Math.floor(Math.random() * PHRASES.length)];
    let t = time;
    ph.forEach((n, k) => {
      const last = k === ph.length - 1;
      lead.triggerAttackRelease(n, last ? 4 : 1.6, t, rnd(0.22, 0.34) * (last ? 0.8 : 1));
      t += rnd(0.7, 1.15) * (k === 0 ? 1.4 : 1) * (k === ph.length - 2 ? 1.5 : 1);
    });
    wait = Math.floor(rnd(3, 6)); // next phrase in ~12–24s
  }, 4);

  return {
    master,
    start(at = 0) { cycle.start(at); breath.start(at); alaap.start(at + 2); },
    stop() { cycle.stop(); breath.stop(); alaap.stop(); shruti.releaseAll(); },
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

  // the same sitar voices the taps once its samples arrive
  const sitar = new T.Sampler({ urls: { D4: 'sitar-D4.mp3', A4: 'sitar-A4.mp3', D5: 'sitar-D5.mp3', A3: 'sitar-A3.mp3' }, baseUrl: '/sounds/', release: 1.2 }).connect(verb);
  sitar.volume.value = 10;

  return { pluck, thud, paper, bp, sitar };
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
  k.sitar?.loaded ? k.sitar.triggerAttackRelease(n, '8n', t, Math.min(1, v * 1.3)) : k.pluck.triggerAttackRelease(n, d, t, v);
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
  miss: () => play((k, t) => run(k, t, ['E4', 'D4'], 0.14, 0.3)),
  welcome: () => play((k, t) => run(k, t, ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5'], 0.075, 0.38)),
};
