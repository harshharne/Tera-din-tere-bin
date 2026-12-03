'use client';
import { useState } from 'react';
import { motion } from 'motion/react';
import { Arch, Star } from './Ornaments';
import { Taped, AudioDot } from './inputs/Media';
import { PLAYERS, partnerOf } from '@/content/config';
import { isMake, verdict, labelOf } from '@/lib/score';
import { mediaUrl } from '@/lib/client';

// Every miss becomes something learned. The book is what you keep.
export default function Book({ me, state, onClose }) {
  const pId = partnerOf(me.player);
  const pName = PLAYERS[pId].name;
  const [tab, setTab] = useState('them');

  const learned = [];
  const scraps = [];
  for (const d of state.days) {
    if (!d.revealed) continue;
    for (const pr of d.prompts) {
      const mine = d.mine?.answers?.[pr.id] || {};
      const theirs = d.partner?.answers?.[pr.id] || {};
      if (isMake(pr)) {
        if (theirs.self?.ref) scraps.push({ d: d.day, who: pName, a: theirs.self, pr });
        if (mine.self?.ref) scraps.push({ d: d.day, who: 'you', a: mine.self, pr });
        continue;
      }
      const vThem = verdict(pr, theirs.self, mine.guess, d.judges?.partner?.[pr.id], mine.guess2);
      const vMe = verdict(pr, mine.self, theirs.guess, d.judges?.mine?.[pr.id], theirs.guess2);
      if (vThem === 'miss' || vThem === 'close') learned.push({ about: 'them', d: d.day, pr, a: theirs.self });
      if (vMe === 'miss' || vMe === 'close') learned.push({ about: 'me', d: d.day, pr, a: mine.self });
    }
  }
  const list = learned.filter((l) => l.about === tab);

  return (
    <motion.div
      initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 34 }}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'var(--paper)', overflowY: 'auto', overscrollBehavior: 'contain' }}
    >
      <div className="app" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button onClick={onClose} aria-label="close" style={{ width: 40, height: 40, fontSize: 26 }}>×</button>
          <span className="hand" style={{ fontSize: 16 }}>the book</span>
          <span style={{ width: 40 }} />
        </div>

        <div style={{ position: 'relative', height: 190, display: 'grid', placeItems: 'center' }}>
          <Arch style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', width: 170, height: 190 }} />
          <h1 style={{ margin: '40px 0 0', fontSize: 30, lineHeight: 1.05, fontWeight: 400, textAlign: 'center', fontStyle: 'italic', fontVariationSettings: "'SOFT' 100, 'WONK' 1", maxWidth: 150 }}>
            Things I learned
          </h1>
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          <button className={`chip ${tab === 'them' ? 'on' : ''}`} onClick={() => setTab('them')}>about {pName}</button>
          <button className={`chip ${tab === 'me' ? 'on' : ''}`} onClick={() => setTab('me')}>what {pName} learned</button>
        </div>

        <div className="p-ruled" style={{ border: '1.3px solid var(--line)', padding: '8px 16px 14px', minHeight: 160 }}>
          {list.length === 0 && (
            <p className="hand" style={{ fontSize: 19, color: 'var(--ink-soft)', lineHeight: '34px', margin: 0 }}>
              nothing yet. every wrong guess ends up here — so a miss is never a loss.
            </p>
          )}
          {list.map((l, i) => (
            <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
              style={{ padding: '10px 0', borderBottom: i < list.length - 1 ? '1.2px dashed rgba(43,35,31,.25)' : 0 }}>
              <div className="hand" style={{ fontSize: 14, color: 'var(--ink-soft)' }}>day {l.d}</div>
              <div style={{ fontSize: 17, lineHeight: 1.25, fontStyle: 'italic' }}>{labelOf(l.pr, l.about === 'them' ? pId : me.player)}</div>
              <div className="hand" style={{ fontSize: 22, color: 'var(--red)', lineHeight: 1.25 }}>→ {String(l.a ?? '—')}</div>
            </motion.div>
          ))}
        </div>

        {scraps.length > 0 && (
          <>
            <div className="hand" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 19, marginTop: 10 }}><Star size={13} /> scrapbook</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
              {scraps.map((s, i) => (
                <div key={i} style={{ gridColumn: s.a.type?.startsWith('audio') ? '1 / -1' : undefined }}>
                  <div className="hand" style={{ fontSize: 13, color: 'var(--ink-soft)', marginBottom: 6 }}>day {s.d} · {s.who}</div>
                  {s.a.type?.startsWith('audio')
                    ? <AudioDot fetchSrc={mediaUrl(me, s.a.ref)} />
                    : <Taped src={mediaUrl(me, s.a.ref)} tilt={i % 2 ? 1.5 : -1.5} />}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
}
