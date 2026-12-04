'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { buzz } from '@/lib/client';
import { sfx, duckAmbient } from '@/lib/sound';

// Phones take huge photos; shrink to ~1600px JPEG before upload.
async function shrink(file) {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const max = 1600;
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob((b) => r(b || file), 'image/jpeg', 0.84));
}

export function Taped({ src, tilt = -1.5, children }) {
  return (
    <div style={{ position: 'relative', padding: 10, background: '#fbf4e6', border: '1.2px solid rgba(43,35,31,.4)', transform: `rotate(${tilt}deg)`, boxShadow: '0 6px 18px -10px rgba(43,35,31,.45)' }}>
      <span style={{ position: 'absolute', top: -10, left: '50%', width: 74, height: 22, transform: 'translateX(-50%) rotate(-3deg)', background: 'rgba(221,179,65,.55)', mixBlendMode: 'multiply' }} />
      {src ? <img src={src} alt="" style={{ display: 'block', width: '100%', maxHeight: 420, objectFit: 'cover' }} /> : children}
    </div>
  );
}

export function PhotoPick({ onDone, busy }) {
  const inp = useRef(null);
  const [blob, setBlob] = useState(null);
  const [url, setUrl] = useState(null);

  async function pick(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    const b = await shrink(f);
    setBlob(b); setUrl(URL.createObjectURL(b)); buzz(10); sfx.flip();
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <input ref={inp} type="file" accept="image/*" onChange={pick} hidden />
      {url ? (
        <motion.div initial={{ rotate: -8, scale: 0.9, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
          <Taped src={url} />
        </motion.div>
      ) : (
        <motion.button whileTap={{ scale: 0.97 }} onClick={() => inp.current.click()} className="p-blush"
          style={{ aspectRatio: '4 / 3', border: '1.6px dashed var(--line)', display: 'grid', placeItems: 'center' }}>
          <span className="hand" style={{ fontSize: 24 }}>tap to pick a photo</span>
        </motion.button>
      )}
      {url && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button className="hand" style={{ fontSize: 18 }} onClick={() => inp.current.click()}>another one</button>
          <button className="btn" disabled={busy} onClick={() => onDone(blob)}>{busy ? 'saving…' : 'use this'}</button>
        </div>
      )}
    </div>
  );
}

function pickMime() {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const m of ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg']) {
    if (MediaRecorder.isTypeSupported?.(m)) return m;
  }
  return '';
}

const MAX = 60;

export function VoiceRec({ onDone, busy }) {
  const [state, setState] = useState('idle'); // idle | rec | done | denied
  const [secs, setSecs] = useState(0);
  const [blob, setBlob] = useState(null);
  const [level, setLevel] = useState(0);
  const rec = useRef(null);
  const raf = useRef(0);
  const stream = useRef(null);

  useEffect(() => () => { cancelAnimationFrame(raf.current); stream.current?.getTracks().forEach((t) => t.stop()); duckAmbient(false); }, []);

  useEffect(() => {
    if (state !== 'rec') return;
    if (secs >= MAX) { stop(); return; }
    const t = setTimeout(() => setSecs((s) => s + 1), 1000);
    return () => clearTimeout(t);
  }, [state, secs]); // eslint-disable-line

  async function start() {
    duckAmbient(true);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      const mime = pickMime();
      const r = new MediaRecorder(s, mime ? { mimeType: mime } : undefined);
      const chunks = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = () => {
        const b = new Blob(chunks, { type: (r.mimeType || 'audio/webm').split(';')[0] });
        setBlob(b); setState('done');
        s.getTracks().forEach((t) => t.stop());
        cancelAnimationFrame(raf.current); setLevel(0);
        duckAmbient(false);
      };
      rec.current = r;
      r.start();
      setSecs(0); setState('rec'); buzz(20); sfx.recStart();

      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const an = ac.createAnalyser(); an.fftSize = 256;
      ac.createMediaStreamSource(s).connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      const tick = () => {
        an.getByteTimeDomainData(buf);
        let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128));
        setLevel(m / 128);
        raf.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      duckAmbient(false);
      setState('denied');
    }
  }
  function stop() { if (rec.current?.state === 'recording') { rec.current.stop(); sfx.recStop(); } buzz(12); }

  const url = blob ? URL.createObjectURL(blob) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, padding: '10px 0' }}>
      {state !== 'done' && (
        <>
          <div style={{ position: 'relative', width: 150, height: 150, display: 'grid', placeItems: 'center' }}>
            {state === 'rec' && (
              <motion.span animate={{ scale: 1 + level * 1.4 }} transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                style={{ position: 'absolute', inset: 18, borderRadius: 99, border: '1.6px solid var(--red)', opacity: 0.5, pointerEvents: 'none' }} />
            )}
            <motion.button whileTap={{ scale: 0.92 }} onClick={state === 'rec' ? stop : start}
              aria-label={state === 'rec' ? 'stop' : 'record'}
              style={{ width: 104, height: 104, borderRadius: 99, background: 'var(--red)', border: '1.6px solid var(--ink)', boxShadow: '0 4px 0 var(--ink)', display: 'grid', placeItems: 'center' }}>
              {state === 'rec'
                ? <span style={{ width: 30, height: 30, borderRadius: 5, background: '#fbeedd' }} />
                : <span style={{ width: 26, height: 26, borderRadius: 99, background: '#fbeedd' }} />}
            </motion.button>
          </div>
          <span className="hand" style={{ fontSize: 20 }}>
            {state === 'denied' ? 'mic’s blocked — allow it in your browser' : state === 'rec' ? `0:${String(secs).padStart(2, '0')} / 1:00 · tap to stop` : 'tap to record'}
          </span>
        </>
      )}
      {state === 'done' && url && (
        <>
          <AudioDot src={url} big />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <button className="hand" style={{ fontSize: 18 }} onClick={() => { setBlob(null); setState('idle'); }}>redo</button>
            <button className="btn" disabled={busy} onClick={() => onDone(blob)}>{busy ? 'saving…' : 'keep it'}</button>
          </div>
        </>
      )}
    </div>
  );
}

// play button with a hand-drawn progress line
export function AudioDot({ src, fetchSrc, big = false, label }) {
  const a = useRef(null);
  const [on, setOn] = useState(false);
  const [p, setP] = useState(0);
  const [url, setUrl] = useState(src || null);

  async function toggle() {
    let u = url;
    if (!u && fetchSrc) {
      // fetch as a blob so iPhones can play it without range requests
      const r = await fetch(fetchSrc); u = URL.createObjectURL(await r.blob()); setUrl(u);
      await new Promise((res) => setTimeout(res, 30));
    }
    const el = a.current; if (!el) return;
    if (el.paused) { duckAmbient(true); await el.play().catch(() => {}); setOn(true); } else { el.pause(); setOn(false); duckAmbient(false); }
  }

  const s = big ? 84 : 52;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%' }}>
      <motion.button whileTap={{ scale: 0.92 }} onClick={toggle} aria-label="play"
        style={{ width: s, height: s, flex: 'none', borderRadius: 99, background: on ? 'var(--ink)' : 'var(--paper)', border: '1.6px solid var(--ink)', display: 'grid', placeItems: 'center' }}>
        {on
          ? <span style={{ display: 'flex', gap: s / 10 }}><i style={{ width: s / 10, height: s / 3, background: 'var(--paper)' }} /><i style={{ width: s / 10, height: s / 3, background: 'var(--paper)' }} /></span>
          : <span style={{ width: 0, height: 0, marginLeft: s / 14, borderLeft: `${s / 4}px solid var(--red)`, borderTop: `${s / 6.5}px solid transparent`, borderBottom: `${s / 6.5}px solid transparent` }} />}
      </motion.button>
      <div style={{ flex: 1, position: 'relative', height: 24 }}>
        {label && <span className="hand" style={{ position: 'absolute', top: -18, fontSize: 14, color: 'var(--ink-soft)' }}>{label}</span>}
        <svg viewBox="0 0 200 20" preserveAspectRatio="none" style={{ width: '100%', height: 24 }}>
          <path d="M2 10 q10 -8 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="rgba(43,35,31,.3)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <path d="M2 10 q10 -8 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="var(--red)" strokeWidth="2.4" vectorEffect="non-scaling-stroke" pathLength="1" strokeDasharray={`${p} 2`} opacity={p > 0 ? 1 : 0} />
        </svg>
      </div>
      {url && <audio ref={a} src={url} preload="auto" onTimeUpdate={(e) => setP(e.target.currentTime / (e.target.duration || 1))} onEnded={() => { setOn(false); setP(0); duckAmbient(false); }} />}
    </div>
  );
}
