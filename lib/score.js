// Shared by server + client. A "make" prompt is a doodle / photo / voice —
// both of you just make something, nobody guesses.
export const MAKE_TYPES = ['doodle', 'photo', 'voice'];
export const isMake = (p) => MAKE_TYPES.includes(p.type);

// ── word similarity for free-text answers ───────────────────────────────────
// Compares the words, not the meaning: shared words (with simple stemming) and
// shared letter-chunks (so "dogs"/"doggo", typos and Hinglish spellings still count).
const STOP = new Set('a an the of to for in on at my i me is was be it its and or with by over some that this so very just like about from as are am im'.split(' '));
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

// How well did `guess` read `self`? → 'sync' | 'close' | 'miss' | 'pending' | null
export function verdict(prompt, self, guess, judged) {
  if (isMake(prompt)) return null;
  if (self == null || guess == null) return null;
  if (prompt.type === 'slider') {
    const d = Math.abs(Number(self) - Number(guess));
    return d === 0 ? 'sync' : d <= 1 ? 'close' : 'miss';
  }
  if (prompt.type === 'pick' || prompt.type === 'thisthat') {
    return self === guess ? 'sync' : 'miss';
  }
  // free answers: scored by word similarity, but the person it's about can overrule
  if (prompt.type === 'free') {
    if (judged === 'spot') return 'sync';
    const sim = similarity(self, guess);
    return sim >= 0.6 ? 'sync' : sim >= 0.3 ? 'close' : 'miss';
  }
  // open answers: the person it's about decides
  if (judged === 'spot') return 'sync';
  if (judged === 'close') return 'close';
  if (judged === 'nope') return 'miss';
  return 'pending';
}

// Matches across every revealed day, both directions.
export function syncCount(days) {
  let n = 0;
  for (const d of days) {
    if (!d.revealed) continue;
    for (const pr of d.prompts) {
      const mine = d.mine?.answers?.[pr.id];
      const theirs = d.partner?.answers?.[pr.id];
      if (verdict(pr, mine?.self, theirs?.guess, d.judges?.mine?.[pr.id]) === 'sync') n++;
      if (verdict(pr, theirs?.self, mine?.guess, d.judges?.partner?.[pr.id]) === 'sync') n++;
    }
  }
  return n;
}
