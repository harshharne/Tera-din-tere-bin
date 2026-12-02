'use client';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Logo from './Logo';
import { PLAYERS } from '@/content/config';
import { api, saveMe, deviceId } from '@/lib/client';
import { Star } from './Ornaments';
import { sfx } from '@/lib/sound';

export default function Gate({ onIn }) {
  const [player, setPlayer] = useState(null);
  const [key, setKey] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [seats, setSeats] = useState({});
  useEffect(() => {
    fetch(`/api/seats?d=${encodeURIComponent(deviceId())}`, { cache: 'no-store' }).then((r) => r.json()).then(setSeats).catch(() => {});
  }, []);

  async function go(e) {
    e?.preventDefault();
    if (!player) return;
    setBusy(true); setErr('');
    try {
      const me = { player, key: key.trim() };
      await api(me, 'auth', {});
      saveMe(me);
      sfx.welcome();
      onIn(me);
    } catch (e) {
      setErr(e.status === 403 ? e.message : e.status === 401 ? 'nope, that’s not our word' : e.status === 'vercel' ? 'Vercel is asking for a login — turn off Deployment Protection' : 'couldn’t reach the server');
    } finally { setBusy(false); }
  }

  return (
    <div className="app" style={{ display: 'flex', flexDirection: 'column', gap: 26, paddingTop: 48 }}>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
        <Logo earned={13} />
      </motion.div>

      <p className="hand" style={{ fontSize: 22, margin: '4px 0 -8px', textAlign: 'center' }}>
        who’s holding the phone?
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', border: '1.4px solid var(--line)' }}>
        {Object.values(PLAYERS).map((p, i) => (
          <motion.button
            key={p.id}
            whileTap={{ scale: 0.97 }}
            disabled={seats[p.id] === 'taken'}
            onClick={() => { setPlayer(p.id); sfx.pick(i * 2); }}
            className={p.tone === 'blush' ? 'p-blush' : 'p-sage-solid'}
            style={{
              aspectRatio: '3 / 4', position: 'relative', display: 'grid', placeItems: 'center',
              borderLeft: i ? '1.4px solid var(--line)' : 0,
              opacity: seats[p.id] === 'taken' ? 0.45 : 1,
            }}
          >
            {seats[p.id] === 'taken' && (
              <span className="hand" style={{ position: 'absolute', bottom: 14, left: 0, right: 0, textAlign: 'center', fontSize: 15 }}>already playing</span>
            )}
            <span className="deva" style={{ fontSize: 32, color: 'var(--ink)', position: 'relative', padding: '0 10px' }}>
              {p.name}
              {player === p.id && (
                <svg viewBox="0 0 200 80" preserveAspectRatio="none" style={{ position: 'absolute', inset: '-16px -14px', width: 'calc(100% + 28px)', height: 'calc(100% + 32px)', overflow: 'visible' }}>
                  <motion.path d="M40 10 C110 -4 196 8 194 40 C192 72 100 80 46 72 C6 66 0 40 14 24 C26 10 70 4 130 8" fill="none" stroke="var(--red)" strokeWidth="2.6" strokeLinecap="round" vectorEffect="non-scaling-stroke"
                    initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5 }} />
                </svg>
              )}
            </span>
            {player === p.id && <Star size={16} style={{ position: 'absolute', top: 14, right: 14 }} />}
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {player && (
          <motion.form
            onSubmit={go}
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            style={{ display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center' }}
          >
            <motion.input
              autoFocus
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="our secret word"
              autoCapitalize="none" autoCorrect="off" spellCheck={false}
              animate={err ? { x: [0, -8, 8, -5, 5, 0] } : {}}
              transition={{ duration: 0.4 }}
              className="hand"
              style={{
                width: '100%', fontSize: 26, textAlign: 'center', background: 'transparent',
                border: 0, borderBottom: '1.6px solid var(--ink)', padding: '6px 0', outline: 'none',
              }}
            />
            {err && <p className="hand" style={{ color: 'var(--red)', margin: -6, fontSize: 18 }}>{err}</p>}
            <button className="btn" disabled={busy}>{busy ? 'opening…' : 'come in'}</button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
