'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MoodGlyph, MOODS, Stamp, Star } from './Ornaments';
import { Taped, AudioDot } from './inputs/Media';
import { PLAYERS, partnerOf } from '@/content/config';
import { isMake, verdict, similarity, forP, labelOf } from '@/lib/score';
import { api, mediaUrl, buzz } from '@/lib/client';
import { sfx } from '@/lib/sound';

const flippedKey = (day, p) => `13din:flipped:${day}:${p}`;
const COVERS = ['p-sage', 'p-blush', 'p-grid', 'p-mustard', 'p-sage'];

function Val({ prompt, v, big }) {
  if (v == null || v === '') return <span className="hand" style={{ color: 'var(--ink-soft)' }}>—</span>;
  if (prompt.type === 'slider') return <span style={{ fontSize: big ? 44 : 34, lineHeight: 1, fontVariationSettings: "'WONK' 1, 'opsz' 144" }}>{v}</span>;
  if (prompt.type === 'open' || prompt.type === 'free') return <span className="hand" style={{ fontSize: big ? 23 : 20, lineHeight: 1.2 }}>{v}</span>;
  return <span style={{ fontSize: big ? 21 : 18, lineHeight: 1.2, fontStyle: 'italic' }}>{v}</span>;
}

function Row({ prompt, whoSaid, said, whoGuessed, guessed, guessed2, v, judgeSlot, override, delay = 0.35 }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderTop: '1.2px solid rgba(43,35,31,.3)' }}>
      <div style={{ padding: '12px 10px 12px 0', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span className="hand" style={{ fontSize: 14, color: 'var(--ink-soft)' }}>{whoSaid} said</span>
        <Val prompt={prompt} v={said} big />
      </div>
      <div style={{ padding: '12px 0 12px 12px', borderLeft: '1.2px dashed rgba(43,35,31,.3)', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span className="hand" style={{ fontSize: 14, color: 'var(--ink-soft)' }}>{whoGuessed} guessed</span>
        <Val prompt={prompt} v={guessed} />
        {guessed2 != null && guessed2 !== '' && (
          <span style={{ display: 'flex', gap: 6, alignItems: 'baseline', opacity: 0.75 }}>
            <span className="hand" style={{ fontSize: 13, color: 'var(--ink-soft)' }}>2nd:</span><Val prompt={prompt} v={guessed2} />
          </span>
        )}
        <div style={{ minHeight: 26 }}>{v && v !== 'pending' ? <Stamp v={v} delay={delay} /> : judgeSlot}</div>
        {prompt.type === 'free' && said != null && guessed != null && (
          <span className="hand" style={{ fontSize: 13, color: 'var(--ink-soft)' }}>
            {Math.round(Math.max(similarity(said, guessed), guessed2 ? similarity(said, guessed2) : 0) * 100)}% the same words
          </span>
        )}
        {override}
      </div>
    </div>
  );
}

function MediaOf({ me, a, name, tilt }) {
  if (!a?.ref) return <span className="hand" style={{ color: 'var(--ink-soft)' }}>{name} skipped it</span>;
  const src = mediaUrl(me, a.ref);
  if (a.type?.startsWith('audio')) return <AudioDot fetchSrc={src} label={name} />;
  return (
    <div>
      <span className="hand" style={{ fontSize: 14, color: 'var(--ink-soft)' }}>{name}</span>
      <Taped src={src} tilt={tilt} />
    </div>
  );
}

function Card({ i, prompt: raw, d, me, judges, onJudge, open, onFlip }) {
  const meName = 'you';
  const pid = partnerOf(me.player);
  const pName = PLAYERS[pid].name;
  const prompt = raw;
  const theirP = forP(raw, pid); // the version they answered
  const myP = forP(raw, me.player); // the version you answered
  const mine = d.mine?.answers?.[prompt.id] || {};
  const theirs = d.partner?.answers?.[prompt.id] || {};
  const make = isMake(prompt);
  const vAboutThem = verdict(prompt, theirs.self, mine.guess, judges.partner[prompt.id], mine.guess2);
  const vAboutMe = verdict(prompt, mine.self, theirs.guess, judges.mine[prompt.id], theirs.guess2);
  const by = prompt.by ? PLAYERS[prompt.by]?.name : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.08, type: 'spring', stiffness: 260, damping: 26 }}
      style={{ border: '1.3px solid var(--line)', background: '#f8f0de', position: 'relative' }}
    >
      <div style={{ padding: '14px 14px 10px' }}>
        <div className="hand" style={{ fontSize: 14, color: 'var(--ink-soft)', display: 'flex', justifyContent: 'space-between' }}>
          <span>{String(i + 1).padStart(2, '0')}</span>{by && <span>asked by {by === PLAYERS[me.player].name ? 'you' : by}</span>}
        </div>
        <h3 style={{ margin: '4px 0 0', fontSize: 22, lineHeight: 1.15, fontWeight: 450, fontVariationSettings: "'SOFT' 100, 'WONK' 1" }}>{labelOf(raw, me.player)}</h3>
      </div>

      <div style={{ position: 'relative', perspective: 1200, minHeight: 120 }}>
        <div style={{ padding: '0 14px 12px', visibility: open ? 'visible' : 'hidden' }}>
          {make ? (
            <div style={{ display: 'grid', gridTemplateColumns: prompt.type === 'voice' ? '1fr' : '1fr 1fr', gap: prompt.type === 'voice' ? 26 : 14, paddingTop: 18 }}>
              <MediaOf me={me} a={mine.self} name="you" tilt={-1.5} />
              <MediaOf me={me} a={theirs.self} name={pName} tilt={1.8} />
            </div>
          ) : (
            <>
              <Row prompt={theirP} whoSaid={pName} said={theirs.self} whoGuessed={meName} guessed={mine.guess} guessed2={mine.guess2} v={vAboutThem}
                judgeSlot={vAboutThem === 'pending' && <span className="hand" style={{ fontSize: 14, color: 'var(--ink-soft)' }}>{pName} is judging…</span>} />
              <Row delay={0.75} prompt={myP} whoSaid={meName} said={mine.self} whoGuessed={pName} guessed={theirs.guess} guessed2={theirs.guess2} v={vAboutMe}
                override={prompt.type === 'free' && vAboutMe !== 'sync' && vAboutMe !== 'second' && (
                  <motion.button whileTap={{ scale: 0.92 }} onClick={() => onJudge(prompt.id, 'spot')} className="hand"
                    style={{ fontSize: 14, alignSelf: 'flex-start', textDecoration: 'underline', textUnderlineOffset: 3, color: 'var(--red)' }}>
                    same thing, really ✓
                  </motion.button>
                )}
                judgeSlot={vAboutMe === 'pending' && (
                  <div className="hand" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {[['nope', 'nope'], ['close', 'close'], ['spot', 'spot on']].map(([k, l]) => (
                      <motion.button key={k} whileTap={{ scale: 0.9 }} onClick={() => onJudge(prompt.id, k)} className="chip" style={{ fontSize: 15, padding: '3px 10px' }}>{l}</motion.button>
                    ))}
                  </div>
                )} />
            </>
          )}
        </div>

        <AnimatePresence>
          {!open && (
            <motion.button
              key="cover"
              onClick={() => { onFlip(prompt.id); buzz(12); sfx.flip(); }}
              exit={{ rotateX: -100, opacity: 0, transition: { duration: 0.45, ease: [0.5, 0, 0.75, 0] } }}
              className={COVERS[i % COVERS.length]}
              style={{
                position: 'absolute', inset: 0, transformOrigin: 'top center',
                borderTop: '1.3px solid var(--line)', display: 'grid', placeItems: 'center',
              }}
            >
              <span className="hand" style={{ fontSize: 20, background: 'var(--paper)', padding: '4px 14px', borderRadius: 99, border: '1.2px solid var(--line)', display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                <Star size={12} /> tap to open
              </span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

export default function Reveal({ me, d, onClose, onChanged }) {
  const pName = PLAYERS[partnerOf(me.player)].name;
  const [flipped, setFlipped] = useState(() => {
    try { return JSON.parse(localStorage.getItem(flippedKey(d.day, me.player))) || {}; } catch { return {}; }
  });
  const [judges, setJudges] = useState(d.judges || { mine: {}, partner: {} });

  const flip = (id) => {
    const f = { ...flipped, [id]: true };
    setFlipped(f);
    try { localStorage.setItem(flippedKey(d.day, me.player), JSON.stringify(f)); } catch {}
  };

  async function judge(pid, v) {
    setJudges((j) => ({ ...j, mine: { ...j.mine, [pid]: v } }));
    buzz(v === 'spot' ? [15, 30, 15] : 10);
    try { await api(me, 'judge', { day: d.day, promptId: pid, verdict: v }); onChanged?.(); } catch {}
  }

  const moodOf = (k) => MOODS.find((m) => m.kind === k);
  const all = d.prompts.every((p) => flipped[p.id]);

  return (
    <motion.div
      initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 34 }}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'var(--paper)', overflowY: 'auto', overscrollBehavior: 'contain' }}
    >
      <div className="app" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button onClick={onClose} aria-label="close" style={{ width: 40, height: 40, fontSize: 26 }}>×</button>
          <span className="hand" style={{ fontSize: 16 }}>day {d.day} · opened</span>
          <span style={{ width: 40 }} />
        </div>

        <h1 style={{ margin: 0, fontSize: 40, lineHeight: 1, fontWeight: 400, fontStyle: 'italic', textAlign: 'center', fontVariationSettings: "'SOFT' 100, 'WONK' 1, 'opsz' 144" }}>{d.title}</h1>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', border: '1.3px solid var(--line)' }}>
          {[['you', d.mine?.mood], [pName, d.partner?.mood]].map(([n, k], i) => (
            <div key={n} className={i ? 'p-sage-solid' : 'p-blush'} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderLeft: i ? '1.3px solid var(--line)' : 0 }}>
              {k ? <MoodGlyph kind={k} size={40} /> : null}
              <span className="hand" style={{ fontSize: 16, lineHeight: 1.15 }}>{n}<br /><b style={{ color: 'var(--red)' }}>{moodOf(k)?.label || '—'}</b></span>
            </div>
          ))}
        </div>

        {d.prompts.map((p, i) => (
          <Card key={p.id} i={i} prompt={p} d={d} me={me} judges={judges} onJudge={judge} open={!!flipped[p.id]} onFlip={flip} />
        ))}

        <AnimatePresence>
          {all && (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hand" style={{ textAlign: 'center', fontSize: 19, margin: '6px 0 0' }}>
              that’s day {d.day}. {d.day < 13 ? 'see you tomorrow ✳' : 'tere bin, but never really.'}
            </motion.p>
          )}
        </AnimatePresence>
        <button className="btn quiet" onClick={onClose} style={{ alignSelf: 'center' }}>back to the grid</button>
      </div>
    </motion.div>
  );
}
