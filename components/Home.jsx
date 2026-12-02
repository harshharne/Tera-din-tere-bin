'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Logo from './Logo';
import { Arch, Star, Seal } from './Ornaments';
import { PLAYERS, partnerOf } from '@/content/config';
import { fmtDate, mediaUrl, buzz } from '@/lib/client';
import { syncCount } from '@/lib/score';
import { sfx, isMuted, setMuted } from '@/lib/sound';

const FILLS = ['p-blush', 'p-sage', 'p-mustard', 'p-sage', 'p-blush', 'p-blush', 'p-grid', 'p-blush', 'p-sage', 'p-blush', 'p-mustard', 'p-sage'];

function status(d) {
  if (!d.unlocked) return 'locked';
  if (d.revealed) return 'revealed';
  if (d.mine) return 'waiting';
  if (d.partnerSealed) return 'their-turn';
  return 'open';
}

function thumbOf(d) {
  if (!d.revealed) return null;
  for (const pr of d.prompts) {
    if (pr.type !== 'doodle' && pr.type !== 'photo') continue;
    const a = d.mine?.answers?.[pr.id]?.self || d.partner?.answers?.[pr.id]?.self;
    if (a?.ref) return { ref: a.ref, kind: pr.type };
  }
  return null;
}

function Tile({ d, me, today, onOpen, wide }) {
  const st = status(d);
  const thumb = thumbOf(d);
  const isToday = d.day === today;
  const framed = isToday && (status(d) === 'open' || status(d) === 'their-turn');
  const partner = PLAYERS[partnerOf(me.player)].name;
  const fill = wide ? 'p-mustard' : FILLS[d.day - 1];
  const [nudge, setNudge] = useState(0);

  const label = {
    locked: fmtDate(d.date),
    open: isToday ? 'today' : 'still open',
    'their-turn': `${partner} sealed it`,
    waiting: `waiting for ${partner}`,
    revealed: (d.title || '').toLowerCase(),
  }[st];

  return (
    <motion.button
      onClick={() => { if (st === 'locked') { setNudge((n) => n + 1); buzz(8); sfx.locked(); } else { sfx.tap(); onOpen(d); } }}
      whileTap={{ scale: st === 'locked' ? 1 : 0.96 }}
      animate={nudge ? { rotate: [0, -2.5, 2.5, -1.5, 0] } : {}}
      transition={{ duration: 0.35 }}
      key={nudge}
      className={fill}
      style={{
        position: 'relative', overflow: 'hidden', textAlign: 'left',
        gridColumn: wide ? '1 / -1' : undefined,
        aspectRatio: wide ? '3 / 1.05' : '1 / 1.18',
        borderRight: wide ? 0 : '1.3px solid var(--line)', borderBottom: '1.3px solid var(--line)',
        padding: '10px 12px',
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      }}
    >
      {st === 'locked' && <span style={{ position: 'absolute', inset: 0, background: 'rgba(244,234,212,.55)' }} />}

      {thumb && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={mediaUrl(me, thumb.ref)} alt="" style={{
          position: 'absolute', inset: thumb.kind === 'doodle' ? '6%' : 0, width: thumb.kind === 'doodle' ? '88%' : '100%', height: thumb.kind === 'doodle' ? '88%' : '100%',
          objectFit: thumb.kind === 'doodle' ? 'contain' : 'cover', mixBlendMode: 'multiply',
          filter: thumb.kind === 'photo' ? 'sepia(.35) saturate(.8) contrast(.95)' : 'none', opacity: thumb.kind === 'photo' ? 0.9 : 1,
        }} />
      )}

      {framed && (
        <div style={{ position: 'absolute', inset: wide ? '10px 30%' : '12px 14px 8px' }}><Arch animate style={{ width: '100%', height: '100%' }} /></div>
      )}

      <span style={{
        position: 'relative', fontSize: wide ? 46 : 42, lineHeight: 1,
        fontVariationSettings: "'SOFT' 100, 'WONK' 1, 'opsz' 144", fontWeight: 420,
        color: st === 'locked' ? 'var(--ink-soft)' : 'var(--ink)',
        alignSelf: framed && !wide ? 'center' : 'flex-start',
        marginTop: framed && !wide ? '34%' : 0,
      }}>
        {d.day}{wide && d.title ? <span style={{ fontStyle: 'italic', fontSize: 28 }}> · {d.title}</span> : null}
      </span>

      <span className="hand" style={{
        position: 'relative', fontSize: 14.5, lineHeight: 1.15,
        color: st === 'locked' ? 'var(--ink-soft)' : 'var(--ink)',
        alignSelf: framed && !wide ? 'center' : 'flex-start', textAlign: 'center',
        background: thumb ? 'rgba(244,234,212,.8)' : 'none', padding: thumb ? '0 4px' : 0, borderRadius: 3,
      }}>
        {isToday && (st === 'open' || st === 'their-turn') ? (
          <>
            <motion.span animate={{ y: [0, -2, 0] }} transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }} style={{ display: 'inline-block', color: 'var(--red)', fontWeight: 700 }}>today</motion.span>
            {st === 'their-turn' && <span style={{ display: 'block', textAlign: 'center' }}>{partner} sealed ✳</span>}
          </>
        ) : label}
      </span>

      {(st === 'waiting') && <span style={{ position: 'absolute', top: 6, right: 6 }}><Seal size={30} label="" /></span>}
      {st === 'their-turn' && !framed && <motion.span animate={{ scale: [1, 1.25, 1] }} transition={{ repeat: Infinity, duration: 1.6 }} style={{ position: 'absolute', top: 10, right: 10 }}><Star size={14} /></motion.span>}
    </motion.button>
  );
}

export default function Home({ me, state, onOpen, onBook, onSwitch }) {
  const { today, days } = state;
  const revealed = days.filter((d) => d.revealed).length;
  const sync = syncCount(days);
  const [fresh, setFresh] = useState(-1);
  const [quiet, setQuiet] = useState(false);
  useEffect(() => { setQuiet(isMuted()); }, []);

  // animate the newest mark on the title once
  useEffect(() => {
    const seen = Number(localStorage.getItem('13din:marks') || 0);
    if (revealed > seen) { setFresh(revealed - 1); localStorage.setItem('13din:marks', String(revealed)); }
  }, [revealed]);

  const dayLine =
    today < 1 ? `starts ${fmtDate(days[0].date)}` :
    today > 13 ? 'all 13 done ✳' :
    `day ${today} of 13 · ${fmtDate(days[today - 1].date)}`;

  return (
    <div className="app">
      <motion.header initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} style={{ padding: '6px 8px 0' }}>
        <Logo earned={revealed} fresh={fresh} />
      </motion.header>

      <div className="hand" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: 18, margin: '14px 2px 12px' }}>
        <span>{dayLine}</span>
        <span style={{ color: 'var(--red)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Star size={13} /> {sync} in sync
        </span>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        style={{
          display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
          borderTop: '1.3px solid var(--line)', borderLeft: '1.3px solid var(--line)', outline: 'none',
          boxShadow: '0 0 0 10px var(--paper-deep), 0 0 0 11.3px rgba(43,35,31,.18)',
          margin: '10px 10px 0',
        }}
      >
        {days.map((d) => (
          <Tile key={d.day} d={d} me={me} today={today} onOpen={onOpen} wide={d.day === 13} />
        ))}
      </motion.div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 26, padding: '0 4px' }}>
        <button className="btn quiet" onClick={onBook} style={{ minHeight: 46, fontSize: 18 }}>the book</button>
        <div className="hand" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, fontSize: 15, color: 'var(--ink-soft)' }}>
          <button onClick={() => { const m = !quiet; setQuiet(m); setMuted(m); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <svg width="18" height="16" viewBox="0 0 18 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M2 6h3l4-3.5v11L5 10H2z" />
              {quiet ? <path d="M12 5.5l4 5M16 5.5l-4 5" /> : <><path d="M12 5.5c1.2 1.4 1.2 3.6 0 5" /><path d="M14.4 3.5c2.3 2.6 2.3 6.4 0 9" /></>}
            </svg>
            sound {quiet ? 'off' : 'on'}
          </button>
          <button onClick={onSwitch}>playing as {PLAYERS[me.player].name} · switch</button>
        </div>
      </div>
    </div>
  );
}
