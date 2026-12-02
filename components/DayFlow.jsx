'use client';
import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MoodGlyph, MOODS, Seal, Star, Arch } from './Ornaments';
import { Slider, Pick, ThisThat, Words } from './inputs/Choice';
import DoodlePad from './inputs/DoodlePad';
import { PhotoPick, VoiceRec, Taped, AudioDot } from './inputs/Media';
import { PLAYERS, partnerOf } from '@/content/config';
import { isMake } from '@/lib/score';
import { api, upload, loadDraft, saveDraft, clearDraft, buzz } from '@/lib/client';
import { sfx } from '@/lib/sound';
import Song from './Song';

const PANEL = { slider: 'p-blush', pick: 'p-sage', thisthat: 'p-paper', open: 'p-paper', free: 'p-paper', doodle: 'p-paper', photo: 'p-blush', voice: 'p-sage' };

const slide = {
  initial: (dir) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
  animate: { x: 0, opacity: 1, transition: { type: 'spring', stiffness: 380, damping: 34 } },
  exit: (dir) => ({ x: dir > 0 ? -60 : 60, opacity: 0, transition: { duration: 0.16 } }),
};

export function Answer({ prompt, value, onChange, me, day, onMade }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function made(blob) {
    setBusy(true); setErr('');
    try {
      const { ref, type } = await upload(me, day, prompt.id, blob);
      onMade({ ref, type });
    } catch { setErr('didn’t save — try again?'); }
    finally { setBusy(false); }
  }
  const t = prompt.type;
  return (
    <>
      {t === 'slider' && <Slider value={value} onChange={onChange} lo={prompt.lo} hi={prompt.hi} />}
      {t === 'pick' && <Pick options={prompt.options} value={value} onChange={onChange} />}
      {t === 'thisthat' && <ThisThat options={prompt.options} value={value} onChange={onChange} />}
      {(t === 'open' || t === 'free') && <Words value={value} onChange={onChange} />}
      {t === 'doodle' && <DoodlePad timer={prompt.timer} onDone={made} busy={busy} />}
      {t === 'photo' && <PhotoPick onDone={made} busy={busy} />}
      {t === 'voice' && <VoiceRec onDone={made} busy={busy} />}
      {err && <p className="hand" style={{ color: 'var(--red)', fontSize: 18 }}>{err}</p>}
    </>
  );
}

function PromptStep({ prompt, me, day, ans, setAns, onNext }) {
  const partner = PLAYERS[partnerOf(me.player)].name;
  const make = isMake(prompt);
  const [phase, setPhase] = useState(ans?.self != null && !make ? 'guess' : 'self');
  const a = ans || {};
  const value = phase === 'self' ? a.self : a.guess;
  const by = prompt.by ? PLAYERS[prompt.by]?.name : null;

  const set = (v) => setAns({ ...a, [phase]: v });

  return (
    <div style={{ perspective: 1400 }}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={phase + (make && a.self ? '-made' : '')}
          initial={{ rotateY: phase === 'guess' ? -90 : 0, opacity: phase === 'guess' ? 0.6 : 0 }}
          animate={{ rotateY: 0, opacity: 1, transition: { type: 'spring', stiffness: 260, damping: 26 } }}
          exit={{ rotateY: 90, opacity: 0.6, transition: { duration: 0.2, ease: 'easeIn' } }}
          style={{ transformOrigin: 'center', display: 'flex', flexDirection: 'column', gap: 18 }}
        >
          <div className="hand" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 17 }}>
            <span style={{ color: phase === 'guess' ? 'var(--red)' : 'var(--ink)' }}>
              {make ? 'you both make one' : phase === 'self' ? 'about you' : `now guess for ${partner}`}
            </span>
            {by && <span style={{ color: 'var(--ink-soft)' }}>written by {by === PLAYERS[me.player].name ? 'you' : by}</span>}
          </div>

          <h2 style={{ margin: 0, fontSize: 31, lineHeight: 1.12, fontWeight: 430, fontVariationSettings: "'SOFT' 100, 'WONK' 1, 'opsz' 72", letterSpacing: '-0.01em' }}>
            {phase === 'guess' && <span className="hand" style={{ fontSize: 19, display: 'block', color: 'var(--ink-soft)', marginBottom: 6 }}>{partner} answers:</span>}
            {prompt.text}
          </h2>

          {make && a.self ? (
            <Made value={a.self} me={me} onRedo={() => setAns({})} />
          ) : (
            <Answer prompt={prompt} value={value} onChange={set} me={me} day={day} onMade={(v) => { setAns({ self: v }); buzz(15); sfx.made(); }} />
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12, minHeight: 56 }}>
            {phase === 'guess' && <button className="btn ghost" onClick={() => setPhase('self')}>back</button>}
            {!make && phase === 'self' && (
              <button className="btn" disabled={value == null} onClick={() => { setPhase('guess'); buzz(10); sfx.flip(); }}>now guess →</button>
            )}
            {!make && phase === 'guess' && <button className="btn" disabled={value == null} onClick={onNext}>next</button>}
            {make && a.self && <button className="btn" onClick={onNext}>next</button>}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Made({ value, me, onRedo }) {
  const local = value.ref ? `/api/media?ref=${encodeURIComponent(value.ref)}&p=${me.player}&k=${encodeURIComponent(me.key || '')}` : null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {value.type?.startsWith('audio') ? <AudioDot fetchSrc={local} big /> : <Taped src={local} tilt={1.2} />}
      <button className="hand" style={{ fontSize: 17, alignSelf: 'flex-start' }} onClick={onRedo}>redo it</button>
    </div>
  );
}

const NEXT_TYPES = [
  ['open', 'words'], ['slider', '0–10'], ['thisthat', 'this or that'], ['doodle', 'doodle'], ['photo', 'photo'], ['voice', 'voice'],
];

function Tomorrow({ next, setNext, onNext, partner }) {
  const n = next || { type: 'open', text: '', options: ['', ''] };
  const ok = n.text.trim() && (n.type !== 'thisthat' || (n.options[0].trim() && n.options[1].trim()));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <span className="hand" style={{ fontSize: 17 }}>your turn to ask</span>
      <h2 style={{ margin: 0, fontSize: 31, lineHeight: 1.12, fontWeight: 430, fontVariationSettings: "'SOFT' 100, 'WONK' 1" }}>
        Leave one question for tomorrow.
      </h2>
      <p className="hand" style={{ margin: '-8px 0 0', fontSize: 17, color: 'var(--ink-soft)' }}>
        you’ll both answer it, and guess each other. inside jokes encouraged.
      </p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {NEXT_TYPES.map(([t, l]) => (
          <button key={t} className={`chip ${n.type === t ? 'on' : ''}`} onClick={() => setNext({ ...n, type: t })}>{l}</button>
        ))}
      </div>
      <Words value={n.text} onChange={(v) => setNext({ ...n, text: v || '' })} placeholder={n.type === 'doodle' ? 'draw your…' : n.type === 'photo' ? 'send a photo of…' : n.type === 'voice' ? 'record yourself…' : 'what would I…'} />
      {n.type === 'thisthat' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {[0, 1].map((i) => (
            <input key={i} value={n.options[i]} placeholder={i ? 'that' : 'this'} className="hand"
              onChange={(e) => { const o = [...n.options]; o[i] = e.target.value.slice(0, 40); setNext({ ...n, options: o }); }}
              style={{ fontSize: 20, padding: '10px 12px', border: '1.3px solid var(--line)', background: i ? 'var(--sage)' : 'var(--blush)', outline: 'none', width: '100%', minWidth: 0 }} />
          ))}
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button className="btn ghost" onClick={() => { setNext(null); onNext(); }}>skip</button>
        <button className="btn" disabled={!ok} onClick={onNext}>add it</button>
      </div>
    </div>
  );
}

export default function DayFlow({ me, d, onClose, onSealed }) {
  const prompts = d.prompts;
  const steps = useMemo(() => ['mood', ...prompts.map((p) => p.id), ...(d.day < 13 ? ['tomorrow'] : []), 'seal'], [prompts, d.day]);
  const init = loadDraft(d.day, me.player) || {};
  const [step, setStep] = useState(Math.min(init.step || 0, steps.length - 1));
  const [dir, setDir] = useState(1);
  const [mood, setMood] = useState(init.mood ?? null);
  const [answers, setAnswers] = useState(init.answers || {});
  const [next, setNext] = useState(init.next || null);
  const [sealing, setSealing] = useState(false);
  const [err, setErr] = useState('');
  const [sure, setSure] = useState(false);
  const [round, setRound] = useState(0);
  const partner = PLAYERS[partnerOf(me.player)].name;
  const started = step > 0 || mood || Object.keys(answers).length > 0;

  function startOver() {
    if (!sure) { setSure(true); setTimeout(() => setSure(false), 3000); return; }
    clearDraft(d.day, me.player);
    setMood(null); setAnswers({}); setNext(null); setDir(-1); setStep(0); setSure(false); setRound((r) => r + 1);
    sfx.page();
  }

  useEffect(() => { saveDraft(d.day, me.player, { step, mood, answers, next }); }, [step, mood, answers, next, d.day, me.player]);

  const go = (to) => { setDir(to > step ? 1 : -1); setStep(to); };
  const cur = steps[step];
  const prompt = prompts.find((p) => p.id === cur);

  async function seal() {
    setSealing(true); setErr(''); buzz([20, 40, 30]); sfx.seal();
    try {
      const nextPrompt = next?.text?.trim() ? next : null;
      await api(me, 'seal', { day: d.day, mood, answers, nextPrompt });
      clearDraft(d.day, me.player);
      setTimeout(() => onSealed(d.day), 900);
    } catch (e) {
      setErr(e.message); setSealing(false);
    }
  }

  return (
    <motion.div
      initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 34 }}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'var(--paper)', overflowY: 'auto', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}
    >
      <div className="app" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <button onClick={onClose} aria-label="close" style={{ width: 40, height: 40, fontSize: 26, lineHeight: 1 }}>×</button>
          <div style={{ display: 'flex', gap: 6, flex: 1, justifyContent: 'center' }}>
            {steps.map((s, i) => (
              <motion.span key={s} animate={{ width: i === step ? 22 : 8, background: i <= step ? 'var(--red)' : 'rgba(43,35,31,.25)' }}
                style={{ height: 8, borderRadius: 99, display: 'block' }} />
            ))}
          </div>
          {started && !sealing ? (
            <button className="hand" onClick={startOver} style={{ fontSize: 15, minWidth: 40, textAlign: 'right', color: sure ? 'var(--red)' : 'var(--ink-soft)' }}>
              {sure ? 'tap again' : 'start over'}
            </button>
          ) : (
            <span className="hand" style={{ fontSize: 16, width: 40, textAlign: 'right' }}>{d.day}/13</span>
          )}
        </div>

        <div style={{ fontStyle: 'italic', fontSize: 18, color: 'var(--ink-soft)', marginTop: -6, textAlign: 'center' }}>{d.title}</div>

        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div key={cur + round} custom={dir} variants={slide} initial="initial" animate="animate" exit="exit">
            {cur === 'mood' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <span className="hand" style={{ fontSize: 17 }}>before we start</span>
                <h2 style={{ margin: 0, fontSize: 31, lineHeight: 1.12, fontWeight: 430, fontVariationSettings: "'SOFT' 100, 'WONK' 1" }}>What’s the weather inside you today?</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', border: '1.3px solid var(--line)' }}>
                  {MOODS.map((m, i) => (
                    <motion.button key={m.kind} whileTap={{ scale: 0.95 }}
                      onClick={() => { setMood(m.kind); buzz(10); sfx.mood(m.kind); setTimeout(() => go(1), 520); }}
                      className={['p-blush', 'p-sage', 'p-sage', 'p-blush'][i]}
                      style={{
                        aspectRatio: '1 / 0.92', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8,
                        borderLeft: i % 2 ? '1.3px solid var(--line)' : 0, borderTop: i > 1 ? '1.3px solid var(--line)' : 0,
                        position: 'relative',
                      }}>
                      <MoodGlyph kind={m.kind} size={62} animate={mood === m.kind} />
                      <span className="hand" style={{ fontSize: 18, color: mood === m.kind ? 'var(--red)' : 'var(--ink)' }}>{m.label}</span>
                      {mood === m.kind && <Star size={14} style={{ position: 'absolute', top: 10, right: 10 }} />}
                    </motion.button>
                  ))}
                </div>
                <p className="hand" style={{ margin: 0, fontSize: 16, color: 'var(--ink-soft)', textAlign: 'center' }}>{partner} will see this when you both open the day.</p>
              </div>
            )}

            {prompt && (
              <PromptStep prompt={prompt} me={me} day={d.day} ans={answers[prompt.id]}
                setAns={(v) => setAnswers((A) => ({ ...A, [prompt.id]: v }))}
                onNext={() => { go(step + 1); buzz(8); sfx.next(); }} />
            )}

            {cur === 'tomorrow' && <Tomorrow next={next} setNext={setNext} onNext={() => { go(step + 1); sfx.next(); }} partner={partner} />}

            {cur === 'seal' && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, paddingTop: 30, textAlign: 'center' }}>
                <div style={{ position: 'relative', width: 230, height: 300, display: 'grid', placeItems: 'center' }}>
                  <Arch animate style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
                  <motion.button
                    onClick={seal} disabled={sealing}
                    whileTap={{ scale: 0.9 }}
                    animate={sealing ? { scale: [1.6, 0.92, 1], rotate: [-25, 4, -6] } : { scale: [1, 1.04, 1] }}
                    transition={sealing ? { duration: 0.5, times: [0, 0.6, 1] } : { repeat: Infinity, duration: 2.4 }}
                    style={{ marginTop: 50 }}
                  >
                    <Seal size={132} label={String(d.day)} />
                  </motion.button>
                </div>
                <h2 style={{ margin: 0, fontSize: 28, fontWeight: 430, fontVariationSettings: "'SOFT' 100, 'WONK' 1" }}>
                  {sealing ? 'Sealed.' : 'Tap the seal.'}
                </h2>
                <p className="hand" style={{ margin: 0, fontSize: 18, color: 'var(--ink-soft)', maxWidth: 280 }}>
                  {sealing ? `it opens the moment ${partner} seals theirs.` : 'no changes after this. it opens when you’ve both sealed.'}
                </p>
                {err && <p className="hand" style={{ color: 'var(--red)', fontSize: 18 }}>{err}</p>}
                {!sealing && step > 0 && <button className="btn ghost" onClick={() => go(step - 1)}>go back</button>}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {d.song && <Song song={d.song} />}
      </div>
    </motion.div>
  );
}
