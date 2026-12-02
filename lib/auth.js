import { PLAYERS } from '@/content/config';

// Tiny shared-secret auth: both phones know GAME_KEY, each says who they are.
export function whoIs(req) {
  const u = new URL(req.url);
  const player = req.headers.get('x-player') || u.searchParams.get('p');
  const key = req.headers.get('x-key') || u.searchParams.get('k');
  const expected = process.env.GAME_KEY;
  if (!player || !PLAYERS[player]) return null;
  if (expected && key !== expected) return null;
  return player;
}

export const unauthorized = () =>
  Response.json({ error: 'wrong secret word' }, { status: 401 });
