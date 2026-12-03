'use client';
import { motion } from 'motion/react';
import { Scribble } from '../Ornaments';
import { buzz } from '@/lib/client';
import { sfx } from '@/lib/sound';

export function Slider({ value, onChange, lo = '0', hi = '10', alt }) {
  const set = value != null;
  return (
    <div className="p-blush" style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '18px 18px 14px', border: '1.3px solid var(--line)' }}>
      <motion.div
        key={value ?? 'x'}
        initial={{ scale: 0.85, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 600, damping: 22 }}
        style={{
          textAlign: 'center', fontSize: 104, lineHeight: 1, height: 108,
          fontVariationSettings: "'SOFT' 100, 'WONK' 1, 'opsz' 144", fontWeight: 380,
          color: set ? 'var(--red)' : 'var(--ink-soft)',
        }}
      >
        {set ? value : '?'}
      </motion.div>
      {alt != null && <div className="hand" style={{ textAlign: 'center', fontSize: 15, color: 'var(--ink-soft)', marginTop: -8 }}>your other guess: {alt}</div>}
      <input
        type="range" min="0" max="10" step="1" className="range"
        value={value ?? 5}
        onChange={(e) => { const v = Number(e.target.value); onChange(v); buzz(6); sfx.tick(v); }}
        onPointerDown={() => value == null && onChange(5)}
        aria-label="0 to 10"
      />
      <div className="hand" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 17 }}>
        <span>0 · {lo}</span><span>{hi} · 10</span>
      </div>
    </div>
  );
}

export function Pick({ options, value, onChange, alt }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {options.map((o, i) => {
        const on = value === o;
        return (
          <motion.button
            key={o}
            whileTap={{ scale: 0.98 }}
            onClick={() => { onChange(o); buzz(8); sfx.pick(i); }}
            style={{
              textAlign: 'left', padding: '15px 6px', fontSize: 20, lineHeight: 1.25,
              borderTop: i ? '1.2px solid rgba(43,35,31,.35)' : 0,
              color: on ? 'var(--red)' : 'var(--ink)',
              display: 'flex', gap: 12, alignItems: 'baseline',
            }}
          >
            <span className="hand" style={{ fontSize: 15, color: 'var(--ink-soft)', width: 14 }}>{'abcd'[i]}</span>
            <span style={{ position: 'relative' }}>
              {o}
              {on && <Scribble />}
              {!on && alt === o && <Scribble dashed color="var(--mustard-deep)" />}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

export function ThisThat({ options, value, onChange }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', border: '1.3px solid var(--line)', position: 'relative' }}>
      {options.slice(0, 2).map((o, i) => {
        const on = value === o;
        return (
          <motion.button
            key={o}
            whileTap={{ scale: 0.97 }}
            onClick={() => { onChange(o); buzz(8); sfx.pick(i * 2); }}
            className={i ? 'p-sage' : 'p-blush'}
            style={{
              aspectRatio: '1 / 1.1', display: 'grid', placeItems: 'center', padding: 12,
              borderLeft: i ? '1.3px solid var(--line)' : 0,
              fontSize: 24, fontStyle: 'italic', fontVariationSettings: "'SOFT' 100, 'WONK' 1",
              color: on ? 'var(--red)' : 'var(--ink)',
            }}
          >
            <span style={{ position: 'relative' }}>{o}{on && <Scribble />}</span>
          </motion.button>
        );
      })}
      <span className="hand" style={{
        position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)',
        width: 38, height: 38, borderRadius: 99, background: 'var(--paper)', border: '1.3px solid var(--line)',
        display: 'grid', placeItems: 'center', fontSize: 16, pointerEvents: 'none',
      }}>or</span>
    </div>
  );
}

export function Words({ value, onChange, placeholder = 'write it like you’d say it…' }) {
  return (
    <textarea
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value.slice(0, 220) || null)}
      placeholder={placeholder}
      rows={4}
      className="hand p-ruled"
      style={{
        width: '100%', resize: 'none', border: '1.3px solid var(--line)', outline: 'none',
        fontSize: 23, lineHeight: '34px', padding: '4px 14px 0', minHeight: 34 * 4 + 12,
        backgroundAttachment: 'local',
      }}
    />
  );
}
