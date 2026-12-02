// Shared by server + client. A "make" prompt is a doodle / photo / voice —
// both of you just make something, nobody guesses.
export const MAKE_TYPES = ['doodle', 'photo', 'voice'];
export const isMake = (p) => MAKE_TYPES.includes(p.type);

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
