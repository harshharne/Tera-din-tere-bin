import { PLAYERS } from '@/content/config';
import { keys, get, set } from '@/lib/store';

const norm = (v) => String(v ?? '').normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();

// Shared secret word + one seat per person. The first phone/laptop to come in
// as someone claims that seat; any other device asking for it is turned away.
// Returns the player id, or { error, status } when refused.
export async function whoIs(req) {
  const u = new URL(req.url);
  const player = req.headers.get('x-player') || u.searchParams.get('p');
  const key = req.headers.get('x-key') || u.searchParams.get('k');
  const device = req.headers.get('x-device') || u.searchParams.get('d');
  const expected = process.env.GAME_KEY;
  if (!player || !PLAYERS[player]) return { error: 'who are you?', status: 401 };
  if (norm(expected) && norm(key) !== norm(expected)) return { error: 'wrong secret word', status: 401 };
  if (!device) return { error: 'no device id', status: 401 };

  const claimed = await get(keys.claim(player));
  if (!claimed) await set(keys.claim(player), device);
  else if (claimed !== device) return { error: `${PLAYERS[player].name} is already playing on another device`, status: 403 };
  return player;
}

export const refuse = (r) => Response.json({ error: r.error }, { status: r.status });

export async function seats() {
  const out = {};
  for (const id of Object.keys(PLAYERS)) out[id] = await get(keys.claim(id));
  return out;
}
