'use client';
import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MoodGlyph, MOODS, Seal, Star, Arch } from './Ornaments';
import { Slider, Pick, ThisThat, Words } from './inputs/Choice';
import DoodlePad from './inputs/DoodlePad';
import { PhotoPick, VoiceRec, Taped, AudioDot } from './inputs/Media';
import { PLAYERS, partnerOf } from '@/content/config';
import { isMake, forP, allowsSecond } from '@/lib/score';
import { api, upload, loadDraft, saveDraft, clearDraft, buzz, mediaUrl } from '@/lib/client';
import { sfx } from '@/lib/sound';
import Song from './Song';
import { youtubeId } from '@/lib/youtube';

const PANEL = { slider: 'p-blush', pick: 'p-sage', thisthat: 'p-paper', open: 'p-paper', free: 'p-paper', doodle: 'p-paper', photo: 'p-blush', voice: 'p-sage' };

const slide = {
  initial: (dir) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
  animate: { x: 0, opacity: 1, transition: { type: 'spring', stiffness: 380, damping: 34 } },
  exit: (dir) => ({ x: dir > 0 ? -60 : 60, opacity: 0, transition: { duration: 0.16 } }),
};

export function Answer({ prompt, value, onChange, me, day, onMade, alt }) {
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
      {t === 'slider' && <Slider value={value} onChange={onChange} lo={prompt.lo} hi={prompt.hi} alt={alt} />}
      {t === 'pick' && <Pick options={prompt.options} value={value} onChange={onChange} alt={alt} />}
      {t === 'thisthat' && <ThisThat options={prompt.options} value={value} onChange={onChange} />}
      {(t === 'open' || t === 'free') && <Words value={value} onChange={onChange} />}
      {t === 'doodle' && <DoodlePad timer={prompt.timer} onDone={made} busy={busy} />}
      {t === 'photo' && <PhotoPick onDone={made} busy={busy} />}
      {t === 'voice' && <VoiceRec onDone={made} busy={busy} />}
      {err && <p className="hand" style={{ color: 'var(--red)', fontSize: 18 }}>{err}</p>}
    </>
  );
}

function PromptStep({ prompt: raw, me, day, ans, setAns, onNext }) {
  const pid = partnerOf(me.player);
  const partner = PLAYERS[pid].name;
  const make = isMake(raw);
  const [phase, setPhase] = useState(ans?.self != null && !make ? 'guess' : 'self');
  const [slot, setSlot] = useState('guess'); // which guess you're editing: 'guess' | 'guess2'
  const a = ans || {};
  // your own version of the prompt when answering, theirs when guessing
  const prompt = forP(raw, phase === 'guess' ? pid : me.player);
  const second = phase === 'guess' && allowsSecond(raw);
  const key = phase === 'self' ? 'self' : slot;
  const value = a[key];
  const alt = phase === 'guess' ? (slot === 'guess' ? a.guess2 : a.guess) : undefined;
  const by = raw.by ? PLAYERS[raw.by]?.name : null;

  const set = (v) => setAns({ ...a, [key]: v });
  const short = (v) => (v == null || v === '' ? '—' : String(v).length > 7 ? String(v).slice(0, 6) + '…' : String(v));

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

          {second && (
            <div style={{ display: 'flex', gap: 8, marginTop: -4 }}>
              {[['guess', '1st guess'], ['guess2', '2nd guess']].map(([k, l]) => (
                <button key={k} className={`chip ${slot === k ? 'on' : ''}`} onClick={() => { setSlot(k); sfx.tap(); }}
                  style={{ display: 'inline-flex', gap: 6, alignItems: 'baseline', whiteSpace: 'nowrap', maxWidth: '50%', overflow: 'hidden' }}>
                  {l}
                  <span style={{ fontSize: 13, opacity: 0.75 }}>{k === 'guess2' && a.guess2 == null ? 'optional' : short(a[k])}</span>
                </button>
              ))}
            </div>
          )}

          {make && a.self ? (
            <Made value={a.self} me={me} onRedo={() => setAns({})} />
          ) : (
            <Answer key={key} prompt={prompt} value={value} alt={alt} onChange={set} me={me} day={day} onMade={(v) => { setAns({ self: v }); buzz(15); sfx.made(); }} />
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12, minHeight: 56 }}>
            {phase === 'guess' && <button className="btn ghost" onClick={() => { setPhase('self'); setSlot('guess'); }}>back</button>}
            {!make && phase === 'self' && (
              <button className="btn" disabled={value == null} onClick={() => { setPhase('guess'); setSlot('guess'); buzz(10); sfx.flip(); }}>now guess →</button>
            )}
            {!make && phase === 'guess' && <button className="btn" disabled={a.guess == null} onClick={onNext}>next</button>}
            {make && a.self && <button className="btn" onClick={onNext}>next</button>}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function Made({ value, me, onRedo }) {
  const local = value.ref ? mediaUrl(me, value.ref) : null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {value.type?.startsWith('audio') ? <AudioDot fetchSrc={local} big /> : <Taped src={local} tilt={1.2} />}
      <button className="hand" style={{ fontSize: 17, alignSelf: 'flex-start' }} onClick={onRedo}>redo it</button>
    </div>
  );
}

const NEXT_TYPES = [
  ['free', 'words'], ['slider', '0–10'], ['thisthat', 'this or that'], ['doodle', 'doodle'], ['photo', 'photo'], ['voice', 'voice'],
];

// Cue cards for writing a question: sentence starters, and topics that drop in a ready question.
const STARTERS = [
  { l: 'Would I rather…', text: 'Would I rather ', type: 'thisthat' },
  { l: 'Rate me 0–10', text: 'How ____ am I, honestly?', type: 'slider' },
  { l: 'What would I do if…', text: 'What would I do if ', type: 'free' },
  { l: 'My secret…', text: 'My secret ', type: 'free' },
  { l: 'The worst ___ I’ve ever…', text: 'The worst ____ I’ve ever ____', type: 'free' },
  { l: 'If I were a…', text: 'If I were a ____, I’d be…', type: 'free' },
  { l: 'Draw…', text: 'Draw ', type: 'doodle' },
  { l: 'Photo of…', text: 'Send a photo of ', type: 'photo' },
  { l: 'Voice note…', text: 'Voice note: ', type: 'voice' },
];
const TOPICS = [
  { l: 'food', text: 'The dish I’d fight someone for', type: 'free' },
  { l: 'childhood', text: 'My most embarrassing school moment, in 5 words', type: 'free' },
  { l: 'travel', text: 'Where I’d teleport to right now', type: 'free' },
  { l: 'fears', text: 'The silliest thing I’m scared of', type: 'free' },
  { l: 'music', text: 'The song I scream in the shower', type: 'free' },
  { l: 'money', text: 'The first stupid thing I’d buy with ₹1 crore', type: 'free' },
  { l: 'habits', text: 'My weirdest daily habit', type: 'free' },
  { l: 'movies', text: 'A film I’ve watched way too many times', type: 'free' },
  { l: 'superpowers', text: 'The superpower I’d misuse on day one', type: 'free' },
  { l: 'family', text: 'Who in my family am I most like?', type: 'free' },
  { l: 'us', text: 'The first thing I noticed about you', type: 'free' },
  { l: 'mornings', text: 'How bad am I at waking up?', type: 'slider' },
  { l: 'texting', text: 'Pick one forever', type: 'thisthat', options: ['Call', 'Text'] },
  { l: 'dreams', text: 'A job I’d do if money didn’t matter', type: 'free' },
  { l: 'chaos', text: 'Draw me in my most chaotic moment', type: 'doodle' },
  { l: 'right now', text: 'What’s in your hand right now?', type: 'photo' },
];
const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

function Tomorrow({ next, setNext, onNext, song, setSong }) {
  const n = next || { type: 'free', text: '', options: ['', ''] };
  const ok = n.text.trim() && (n.type !== 'thisthat' || (n.options?.[0]?.trim() && n.options?.[1]?.trim()));
  const [deal, setDeal] = useState(() => ({ s: shuffle(STARTERS).slice(0, 3), t: shuffle(TOPICS).slice(0, 5) }));
  const use = (c) => { setNext({ ...n, type: c.type, text: c.text, options: c.options || n.options || ['', ''] }); sfx.pick(2); };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <span className="hand" style={{ fontSize: 17 }}>your turn to ask</span>
      <h2 style={{ margin: 0, fontSize: 31, lineHeight: 1.12, fontWeight: 430, fontVariationSettings: "'SOFT' 100, 'WONK' 1" }}>
        Leave one question for tomorrow.
      </h2>
      <p className="hand" style={{ margin: '-8px 0 0', fontSize: 17, color: 'var(--ink-soft)' }}>
        you’ll both answer it, and guess each other. inside jokes encouraged.
      </p>

      <div className="p-blush" style={{ border: '1.3px solid var(--line)', padding: '12px 12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="hand" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: 16 }}>
          <span>stuck? steal a cue</span>
          <button onClick={() => { setDeal({ s: shuffle(STARTERS).slice(0, 3), t: shuffle(TOPICS).slice(0, 5) }); sfx.flip(); }} style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>shuffle ↻</button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {deal.s.map((c) => <button key={c.l} className="chip" onClick={() => use(c)} style={{ background: 'var(--paper)', fontSize: 15 }}>{c.l}</button>)}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <span className="hand" style={{ fontSize: 14, color: 'var(--ink-soft)' }}>about:</span>
          {deal.t.map((c) => <button key={c.l} className="chip" onClick={() => use(c)} style={{ fontSize: 15, padding: '4px 11px' }}>#{c.l}</button>)}
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {NEXT_TYPES.map(([t, l]) => (
          <button key={t} className={`chip ${n.type === t ? 'on' : ''}`} onClick={() => setNext({ ...n, type: t })}>{l}</button>
        ))}
      </div>
      <Words value={n.text} onChange={(v) => setNext({ ...n, text: v || '' })} placeholder={n.type === 'doodle' ? 'draw your…' : n.type === 'photo' ? 'send a photo of…' : n.type === 'voice' ? 'record yourself…' : 'what would I…'} />
      {n.type === 'thisthat' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {[0, 1].map((i) => (
            <input key={i} value={n.options?.[i] || ''} placeholder={i ? 'that' : 'this'} className="hand"
              onChange={(e) => { const o = [...(n.options || ['', ''])]; o[i] = e.target.value.slice(0, 40); setNext({ ...n, options: o }); }}
              style={{ fontSize: 20, padding: '10px 12px', border: '1.3px solid var(--line)', background: i ? 'var(--sage)' : 'var(--blush)', outline: 'none', width: '100%', minWidth: 0 }} />
          ))}
        </div>
      )}
      <div className="p-sage-solid" style={{ border: '1.3px solid var(--line)', padding: '12px 12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span className="hand" style={{ fontSize: 16 }}>♪ and tomorrow’s song? <span style={{ color: 'var(--ink-soft)' }}>(optional)</span></span>
        <input
          value={song || ''} onChange={(e) => setSong(e.target.value.slice(0, 300) || null)}
          placeholder="paste a YouTube or YouTube Music link"
          inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false}
          className="hand"
          style={{ fontSize: 17, padding: '9px 12px', border: '1.3px solid var(--line)', background: 'var(--paper)', outline: 'none', width: '100%', minWidth: 0 }}
        />
        {song && (
          <span className="hand" style={{ fontSize: 15, color: youtubeId(song) ? 'var(--ink)' : 'var(--red)' }}>
            {youtubeId(song) ? '✓ got it — it plays when tomorrow opens' : 'hmm, that doesn’t look like a YouTube link'}
          </span>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button className="btn ghost" onClick={() => { setNext(null); onNext(); }}>{song && youtubeId(song) ? 'just the song' : 'skip'}</button>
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
  const [nextSong, setNextSong] = useState(init.nextSong || null);
  const [sealing, setSealing] = useState(false);
  const [err, setErr] = useState('');
  const [sure, setSure] = useState(false);
  const [round, setRound] = useState(0);
  const partner = PLAYERS[partnerOf(me.player)].name;
  const started = step > 0 || mood || Object.keys(answers).length > 0;

  function startOver() {
    if (!sure) { setSure(true); setTimeout(() => setSure(false), 3000); return; }
    clearDraft(d.day, me.player);
    setMood(null); setAnswers({}); setNext(null); setNextSong(null); setDir(-1); setStep(0); setSure(false); setRound((r) => r + 1);
    sfx.page();
  }

  useEffect(() => { saveDraft(d.day, me.player, { step, mood, answers, next, nextSong }); }, [step, mood, answers, next, nextSong, d.day, me.player]);

  const go = (to) => { setDir(to > step ? 1 : -1); setStep(to); };
  const cur = steps[step];
  const prompt = prompts.find((p) => p.id === cur);

  async function seal() {
    setSealing(true); setErr(''); buzz([20, 40, 30]); sfx.seal();
    try {
      const nextPrompt = next?.text?.trim() ? next : null;
      await api(me, 'seal', { day: d.day, mood, answers, nextPrompt, nextSong: youtubeId(nextSong) ? nextSong : null });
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

            {cur === 'tomorrow' && <Tomorrow next={next} setNext={setNext} song={nextSong} setSong={setNextSong} onNext={() => { go(step + 1); sfx.next(); }} />}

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

        {d.songs?.length > 0 && <Song songs={d.songs} />}
      </div>
    </motion.div>
  );
}
