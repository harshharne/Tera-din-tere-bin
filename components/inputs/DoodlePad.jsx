'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { buzz } from '@/lib/client';
import { sfx } from '@/lib/sound';

const INKS = ['#2b231f', '#c5341f', '#51b3a2', '#ddb341', '#9a6a55'];
const SIZES = [3, 7, 16];

// A little paper square to draw on. Exports a transparent PNG, so the
// drawing can sit on any panel like the illustrations in the reference.
export default function DoodlePad({ timer, onDone, busy }) {
  const wrap = useRef(null);
  const cv = useRef(null);
  const strokes = useRef([]);
  const cur = useRef(null);
  const [ink, setInk] = useState(INKS[0]);
  const [size, setSize] = useState(SIZES[1]);
  const [count, setCount] = useState(0);
  const [left, setLeft] = useState(timer || null);
  const [started, setStarted] = useState(!timer);
  const locked = timer ? left === 0 : false;

  useEffect(() => {
    const c = cv.current, w = wrap.current;
    const fit = () => {
      const r = w.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      c.width = r.width * dpr; c.height = r.width * dpr;
      c.style.width = `${r.width}px`; c.style.height = `${r.width}px`;
      redraw();
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  useEffect(() => {
    if (!timer || !started || left === 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    if (left <= 3) { buzz(10); sfx.count(); }
    return () => clearTimeout(t);
  }, [timer, started, left]);

  function redraw() {
    const c = cv.current; if (!c) return;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    for (const s of strokes.current) paint(ctx, s, c.width);
  }

  function paint(ctx, s, W) {
    const pts = s.pts;
    ctx.strokeStyle = s.ink; ctx.fillStyle = s.ink;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = s.size * (W / 340);
    if (pts.length === 1) {
      ctx.beginPath(); ctx.arc(pts[0][0] * W, pts[0][1] * W, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill(); return;
    }
    ctx.beginPath();
    ctx.moveTo(pts[0][0] * W, pts[0][1] * W);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0] * W, pts[i][1] * W, mx * W, my * W);
    }
    const l = pts[pts.length - 1];
    ctx.lineTo(l[0] * W, l[1] * W);
    ctx.stroke();
  }

  const pos = (e) => {
    const r = cv.current.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };

  function down(e) {
    if (locked || !started) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    cur.current = { ink, size, pts: [pos(e)] };
    strokes.current.push(cur.current);
    redraw();
  }
  function move(e) {
    if (!cur.current) return;
    const events = e.nativeEvent.getCoalescedEvents?.() || [e];
    for (const ev of events) cur.current.pts.push(pos(ev));
    redraw();
  }
  function up() {
    if (!cur.current) return;
    cur.current = null;
    setCount(strokes.current.length);
  }

  function undo() { strokes.current.pop(); setCount(strokes.current.length); redraw(); buzz(6); }
  function clear() { strokes.current = []; setCount(0); redraw(); buzz(12); }

  function done() {
    const src = cv.current;
    const out = document.createElement('canvas');
    out.width = 900; out.height = 900;
    out.getContext('2d').drawImage(src, 0, 0, 900, 900);
    out.toBlob((b) => b && onDone(b), 'image/png');
  }

  // when the timer hits zero, hand it in automatically
  useEffect(() => { if (!locked) return; sfx.timeUp(); if (count > 0) done(); }, [locked]); // eslint-disable-line

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div ref={wrap} className="p-paper" style={{ position: 'relative', border: '1.3px solid var(--line)', aspectRatio: '1 / 1', touchAction: 'none', background: '#f8f0de' }}>
        <canvas
          ref={cv}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          style={{ display: 'block', touchAction: 'none', cursor: 'crosshair' }}
        />
        <AnimatePresence>
          {!started && (
            <motion.button
              key="start" exit={{ opacity: 0, scale: 1.1 }}
              onClick={() => { setStarted(true); buzz(15); sfx.tap(); }}
              style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'rgba(244,234,212,.75)' }}
            >
              <span className="hand" style={{ fontSize: 24, textAlign: 'center', lineHeight: 1.2 }}>
                <span style={{ fontSize: 64, display: 'block', fontFamily: 'var(--display)', color: 'var(--red)' }}>{timer}s</span>
                tap to start the clock
              </span>
            </motion.button>
          )}
        </AnimatePresence>
        {timer && started && (
          <motion.span
            key={left}
            initial={{ scale: 1.4, opacity: 0.5 }} animate={{ scale: 1, opacity: 1 }}
            style={{ position: 'absolute', top: 8, right: 12, fontSize: 30, color: left <= 5 ? 'var(--red)' : 'var(--ink)', fontVariationSettings: "'WONK' 1" }}
          >
            {left === 0 ? 'time!' : left}
          </motion.span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          {INKS.map((c) => (
            <button key={c} onClick={() => setInk(c)} aria-label="ink"
              style={{ width: 28, height: 28, borderRadius: 99, background: c, border: '1.3px solid var(--ink)', transform: ink === c ? 'scale(1.18)' : 'scale(1)', boxShadow: ink === c ? '0 0 0 3px var(--paper), 0 0 0 4.3px var(--ink)' : 'none', transition: 'transform .2s' }} />
          ))}
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {SIZES.map((s) => (
            <button key={s} onClick={() => setSize(s)} aria-label="brush size"
              style={{ width: 30, height: 30, display: 'grid', placeItems: 'center', borderRadius: 99, background: size === s ? 'var(--blush)' : 'transparent' }}>
              <span style={{ width: Math.max(4, s * 0.9), height: Math.max(4, s * 0.9), borderRadius: 99, background: 'var(--ink)' }} />
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="hand" style={{ display: 'flex', gap: 16, fontSize: 18 }}>
          <button onClick={undo} disabled={!count || locked} style={{ opacity: count && !locked ? 1 : 0.35 }}>undo</button>
          <button onClick={clear} disabled={!count || locked} style={{ opacity: count && !locked ? 1 : 0.35 }}>clear</button>
        </div>
        <button className="btn" onClick={done} disabled={(!count && !locked) || busy}>{busy ? 'saving…' : 'done'}</button>
      </div>
    </div>
  );
}
