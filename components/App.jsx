'use client';
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Gate from './Gate';
import Home from './Home';
import DayFlow from './DayFlow';
import Reveal from './Reveal';
import Book from './Book';
import { Seal } from './Ornaments';
import { PLAYERS, partnerOf } from '@/content/config';
import { api, loadMe, forgetMe } from '@/lib/client';
import { primeSound, sfx } from '@/lib/sound';

function Waiting({ me, d, onClose, onRedo }) {
  const pName = PLAYERS[partnerOf(me.player)].name;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(43,35,31,.28)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <motion.div initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="p-blush"
        style={{ width: '100%', maxWidth: 460, borderTop: '1.4px solid var(--line)', padding: '28px 24px max(30px, env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center' }}>
        <motion.div animate={{ rotate: [-4, 4, -4] }} transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}><Seal size={84} label={String(d.day)} /></motion.div>
        <h2 style={{ margin: 0, fontWeight: 430, fontSize: 26, fontVariationSettings: "'SOFT' 100, 'WONK' 1" }}>Yours is sealed.</h2>
        <p className="hand" style={{ margin: 0, fontSize: 19 }}>day {d.day} opens the moment {pName} seals theirs. maybe nudge them?</p>
        <button className="btn quiet" onClick={onClose} style={{ marginTop: 6 }}>okay</button>
        <button className="hand" disabled={busy} style={{ fontSize: 16, color: 'var(--ink-soft)', textDecoration: 'underline', textUnderlineOffset: 3 }}
          onClick={async () => {
            setBusy(true); setErr('');
            try { await api(me, 'unseal', { day: d.day }); onRedo(d.day); }
            catch (e) { setErr(e.message); setBusy(false); }
          }}>
          {busy ? 'unsealing…' : 'unseal & play it again'}
        </button>
        {err && <p className="hand" style={{ margin: 0, color: 'var(--red)', fontSize: 16 }}>{err}</p>}
      </motion.div>
    </motion.div>
  );
}

export default function App() {
  const [me, setMe] = useState(undefined);
  const [state, setState] = useState(null);
  const [view, setView] = useState(null); // {kind, day}
  const [err, setErr] = useState('');

  useEffect(() => { setMe(loadMe()); primeSound(); }, []);

  const refresh = useCallback(async () => {
    if (!me) return;
    try { setState(await api(me, 'state')); setErr(''); }
    catch (e) {
      if (e.status === 401) { forgetMe(); setMe(null); }
      else setErr('can’t reach the server right now');
    }
  }, [me]);

  useEffect(() => { refresh(); }, [refresh]);

  // gentle polling while someone is waiting on the other
  useEffect(() => {
    if (!me) return;
    const t = setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 8000);
    const v = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', v);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); };
  }, [me, refresh]);

  // if you're staring at "waiting" and they seal, flip straight into the reveal
  useEffect(() => {
    if (view?.kind !== 'waiting' || !state) return;
    if (state.days.find((x) => x.day === view.day)?.revealed) setView({ kind: 'reveal', day: view.day });
  }, [state, view]);

  if (me === undefined) return null;
  if (!me) return <Gate onIn={setMe} />;
  if (!state) {
    return (
      <div className="app" style={{ display: 'grid', placeItems: 'center' }}>
        <motion.div animate={{ rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}><Seal size={70} /></motion.div>
        {err && <p className="hand" style={{ color: 'var(--red)' }}>{err}</p>}
      </div>
    );
  }

  const dayOf = (n) => state.days.find((x) => x.day === n);
  const open = (d) => {
    if (d.revealed) setView({ kind: 'reveal', day: d.day });
    else if (d.mine) setView({ kind: 'waiting', day: d.day });
    else setView({ kind: 'play', day: d.day });
  };
  const close = () => { setView(null); refresh(); };
  const vd = view?.day ? dayOf(view.day) : null;

  return (
    <>
      <Home me={me} state={state} onOpen={open} onBook={() => { sfx.page(); setView({ kind: 'book' }); }}
        onSwitch={() => { forgetMe(); setMe(null); setState(null); }} />
      <AnimatePresence>
        {view?.kind === 'play' && vd && (
          <DayFlow key="play" me={me} d={vd} onClose={close}
            onSealed={async (n) => {
              const s = await api(me, 'state'); setState(s);
              const nd = s.days.find((x) => x.day === n);
              setView(nd?.revealed ? { kind: 'reveal', day: n } : { kind: 'waiting', day: n });
            }} />
        )}
        {view?.kind === 'reveal' && vd && <Reveal key="reveal" me={me} d={vd} onClose={close} onChanged={refresh} />}
        {view?.kind === 'waiting' && vd && (
          <Waiting key="wait" me={me} d={vd} onClose={close}
            onRedo={async (n) => {
              try { localStorage.removeItem(`13din:draft:${n}:${me.player}`); } catch {}
              const s = await api(me, 'state'); setState(s);
              setView({ kind: 'play', day: n });
            }} />
        )}
        {view?.kind === 'book' && <Book key="book" me={me} state={state} onClose={close} />}
      </AnimatePresence>
    </>
  );
}
