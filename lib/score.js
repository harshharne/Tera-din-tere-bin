// Shared by server + client. A "make" prompt is a doodle / photo / voice —
// both of you just make something, nobody guesses.
export const MAKE_TYPES = ['doodle', 'photo', 'voice'];
export const isMake = (p) => MAKE_TYPES.includes(p.type);

// ── word similarity for free-text answers ───────────────────────────────────
// Compares the words, not the meaning: shared words (with simple stemming) and
// shared letter-chunks (so "dogs"/"doggo", typos and Hinglish spellings still count).
const STOP = new Set(('a an the of to for in on at my i me is was be it its and or with by over some that this so very just like about from as are am im '
  + 'pe par ka ki ke hai hain se mein me aur ko na to bhi toh ek wala wali').split(' '));
const stem = (w) => w.length > 4 ? w.replace(/(ing|ed|es|s|ly)$/, '') : w;
function words(s) {
  return String(s ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)).map(stem);
}
function grams(s) {
  const t = ` ${s} `; const g = new Map();
  for (let i = 0; i < t.length - 2; i++) { const k = t.slice(i, i + 3); g.set(k, (g.get(k) || 0) + 1); }
  return g;
}
export function similarity(a, b) {
  const A = words(a), B = words(b);
  if (!A.length || !B.length) return 0;
  const sa = new Set(A), sb = new Set(B);
  const inter = [...sa].filter((w) => sb.has(w)).length;
  const jac = inter / Math.min(sa.size, sb.size);
  const ga = grams(A.join(' ')), gb = grams(B.join(' '));
  let common = 0, na = 0, nb = 0;
  for (const [k, v] of ga) { na += v; common += Math.min(v, gb.get(k) || 0); }
  for (const v of gb.values()) nb += v;
  const dice = (2 * common) / (na + nb);
  return Math.max(jac, dice);
}

// Some prompts say different things to each of you (e.g. your own horoscope).
// Any of text / options / lo / hi can be { h: …, u: … }; this picks one side.
const side = (v, pid) => (v && typeof v === 'object' && !Array.isArray(v) && ('h' in v || 'u' in v) ? v[pid] : v);
export function forP(prompt, pid) {
  return { ...prompt, text: side(prompt.text, pid), options: side(prompt.options, pid), lo: side(prompt.lo, pid), hi: side(prompt.hi, pid) };
}
export const labelOf = (prompt, pid) => prompt.label || forP(prompt, pid).text;

// You can make a 1st and an optional 2nd guess (not for this-or-that).
export const allowsSecond = (p) => !isMake(p) && p.type !== 'thisthat';

function one(prompt, self, guess) {
  if (prompt.type === 'slider') {
    const d = Math.abs(Number(self) - Number(guess));
    return d === 0 ? 'sync' : d <= 1 ? 'close' : 'miss';
  }
  return self === guess ? 'sync' : 'miss';
}

// How well did the guesses read `self`?
// → 'sync' (1st guess right) | 'second' (2nd guess right) | 'close' | 'miss' | 'pending' | null
export function verdict(prompt, self, guess, judged, guess2) {
  if (isMake(prompt)) return null;
  if (self == null || guess == null) return null;
  const g2 = guess2 != null && guess2 !== '' ? guess2 : null;
  if (prompt.type === 'slider' || prompt.type === 'pick' || prompt.type === 'thisthat') {
    const v1 = one(prompt, self, guess);
    if (v1 === 'sync') return 'sync';
    const v2 = g2 != null ? one(prompt, self, g2) : null;
    if (v2 === 'sync') return 'second';
    return v1 === 'close' || v2 === 'close' ? 'close' : 'miss';
  }
  // free answers: scored by word similarity, but the person it's about can overrule
  if (prompt.type === 'free') {
    if (judged === 'spot') return 'sync';
    const s1 = similarity(self, guess);
    const s2 = g2 != null ? similarity(self, g2) : 0;
    if (s1 >= 0.6) return 'sync';
    if (s2 >= 0.6) return 'second';
    return Math.max(s1, s2) >= 0.3 ? 'close' : 'miss';
  }
  // open answers: the person it's about decides
  if (judged === 'spot') return 'sync';
  if (judged === 'close') return 'close';
  if (judged === 'nope') return 'miss';
  return 'pending';
}

export const scores = (v) => v === 'sync' || v === 'second';

// Matches across every revealed day, both directions (a right 2nd guess counts).
export function syncCount(days) {
  let n = 0;
  for (const d of days) {
    if (!d.revealed) continue;
    for (const pr of d.prompts) {
      const mine = d.mine?.answers?.[pr.id];
      const theirs = d.partner?.answers?.[pr.id];
      if (scores(verdict(pr, mine?.self, theirs?.guess, d.judges?.mine?.[pr.id], theirs?.guess2))) n++;
      if (scores(verdict(pr, theirs?.self, mine?.guess, d.judges?.partner?.[pr.id], mine?.guess2))) n++;
    }
  }
  return n;
}
