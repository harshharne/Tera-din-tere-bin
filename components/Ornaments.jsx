'use client';
import { useEffect } from 'react';
import { motion } from 'motion/react';
import { sfx } from '@/lib/sound';

const draw = (delay = 0, duration = 0.7) => ({
  initial: { pathLength: 0, opacity: 0 },
  animate: { pathLength: 1, opacity: 1 },
  transition: { pathLength: { delay, duration, ease: [0.22, 1, 0.36, 1] }, opacity: { delay, duration: 0.01 } },
});

// cusped arch (mihrab) — the frame motif from the folk line-art reference
export function Arch({ color = 'var(--red)', animate = false, style }) {
  const P = animate ? motion.path : 'path';
  const props = animate ? draw(0.1, 1.1) : {};
  return (
    <svg viewBox="0 0 100 150" preserveAspectRatio="none" style={{ overflow: 'visible', ...style }} aria-hidden>
      <P
        d="M10 150 L10 66 C10 40 30 34 41 22 C47 15 50 9 50 3 C50 9 53 15 59 22 C70 34 90 40 90 66 L90 150"
        fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinecap="round" {...props}
      />
    </svg>
  );
}

export function Star({ size = 14, color = 'var(--red)', style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" style={style} aria-hidden>
      <g stroke={color} strokeWidth="1.8" strokeLinecap="round">
        <path d="M10 1.5v17M1.5 10h17M4 4l12 12M16 4L4 16" />
      </g>
    </svg>
  );
}

// four kinds of weather-inside-you, drawn as red line art
export function MoodGlyph({ kind, size = 64, animate = false }) {
  const P = animate ? motion.path : 'path';
  const C = animate ? motion.circle : 'circle';
  const d = (i) => (animate ? draw(i * 0.08, 0.55) : {});
  const s = { fill: 'none', stroke: 'var(--red)', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const sun = (cx, cy, r, rays = true, face = true) => (
    <g>
      <C cx={cx} cy={cy} r={r} {...s} {...d(0)} />
      {rays && Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <P key={i} d={`M${cx + Math.cos(a) * (r + 4)} ${cy + Math.sin(a) * (r + 4)} L${cx + Math.cos(a) * (r + 10)} ${cy + Math.sin(a) * (r + 10)}`} {...s} strokeWidth={1.6} {...d(1 + i * 0.1)} />;
      })}
      {face && (
        <>
          <C cx={cx - r * 0.35} cy={cy - r * 0.1} r={1.6} fill="var(--red)" stroke="none" />
          <C cx={cx + r * 0.35} cy={cy - r * 0.1} r={1.6} fill="var(--red)" stroke="none" />
          <P d={`M${cx - r * 0.3} ${cy + r * 0.3} Q${cx} ${cy + r * 0.55} ${cx + r * 0.3} ${cy + r * 0.3}`} {...s} strokeWidth={1.6} {...d(2)} />
        </>
      )}
    </g>
  );
  const cloud = (x, y, w = 1) => (
    <P d={`M${x} ${y} c-9 0 -12 -11 -3 -14 c0 -10 14 -13 18 -5 c4 -8 18 -6 18 4 c9 0 10 15 0 15 z`} transform={`scale(${w})`} {...s} style={{ transformOrigin: `${x}px ${y}px` }} {...d(1)} />
  );
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden style={{ overflow: 'visible' }}>
      {kind === 'sun' && sun(32, 32, 13)}
      {kind === 'cloudy' && (<>{sun(24, 24, 10, true, false)}<path d="M22 50 c-9 0 -12 -11 -3 -14 c0 -10 14 -13 18 -5 c4 -8 18 -6 18 4 c9 0 10 15 0 15 z" {...s} fill="var(--paper)" /></>)}
      {kind === 'rain' && (<>{cloud(16, 34)}{[18, 28, 38, 48].map((x, i) => <P key={x} d={`M${x} ${42} l-3 8`} {...s} {...d(2 + i * 0.1)} />)}</>)}
      {kind === 'storm' && (<>{cloud(16, 30)}<P d="M33 36 l-6 10 h7 l-5 11" {...s} {...d(2)} />{[16, 46].map((x, i) => <P key={x} d={`M${x} ${40} l-3 8`} {...s} {...d(2.4 + i * 0.1)} />)}</>)}
    </svg>
  );
}

export const MOODS = [
  { kind: 'sun', label: 'dhoop' },
  { kind: 'cloudy', label: 'thoda badal' },
  { kind: 'rain', label: 'baarish' },
  { kind: 'storm', label: 'toofan' },
];

// hand-drawn loop around a chosen thing
export function Scribble({ color = 'var(--red)', dashed = false }) {
  return (
    <svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden
      style={{ position: 'absolute', inset: '-8px -10px', width: 'calc(100% + 20px)', height: 'calc(100% + 16px)', overflow: 'visible', pointerEvents: 'none' }}>
      <motion.path
        d="M30 8 C90 -2 190 4 194 28 C198 52 110 60 50 55 C8 52 2 34 10 22 C18 10 60 4 120 6"
        fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" vectorEffect="non-scaling-stroke"
        strokeDasharray={dashed ? '6 6' : undefined}
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

// wax seal with a wobbly edge
export function Seal({ size = 120, label = '13' }) {
  const pts = Array.from({ length: 28 }).map((_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const r = 46 + (i % 2 ? 3.5 : -1) + Math.sin(i * 1.7) * 1.5;
    return `${50 + Math.cos(a) * r},${50 + Math.sin(a) * r}`;
  });
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <polygon points={pts.join(' ')} fill="var(--red)" stroke="var(--red-deep)" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="50" cy="50" r="33" fill="none" stroke="#f3cdb9" strokeOpacity=".55" strokeWidth="1.4" strokeDasharray="2 3" />
      <text x="50" y="61" textAnchor="middle" fontFamily="Yatra One, serif" fontSize="30" fill="#f6dcc8" opacity=".9">{label}</text>
    </svg>
  );
}

// rubber stamp for reveal verdicts
const STAMP = {
  sync: { text: 'in sync', color: 'var(--red)' },
  second: { text: '2nd guess!', color: 'var(--red-deep)' },
  close: { text: 'so close', color: 'var(--mustard-deep)' },
  miss: { text: 'noted ✎', color: 'var(--ink-soft)' },
};
export function Stamp({ v, delay = 0.2 }) {
  const s = STAMP[v];
  // each stamp lands with its own little sound
  useEffect(() => {
    if (!s) return;
    const id = setTimeout(() => sfx[v]?.(), delay * 1000);
    return () => clearTimeout(id);
  }, [v]); // eslint-disable-line
  if (!s) return null;
  return (
    <motion.span
      initial={{ scale: 2.2, opacity: 0, rotate: -18 }}
      animate={{ scale: 1, opacity: 1, rotate: -7 }}
      transition={{ delay, type: 'spring', stiffness: 520, damping: 18 }}
      style={{
        display: 'inline-block', fontFamily: 'var(--hand)', fontWeight: 700, fontSize: 15,
        textTransform: 'uppercase', letterSpacing: '0.08em', color: s.color,
        border: `2px solid ${s.color}`, borderRadius: 6, padding: '1px 8px 0', lineHeight: 1.5,
        mixBlendMode: 'multiply', whiteSpace: 'nowrap',
      }}
    >
      {s.text}
    </motion.span>
  );
}
