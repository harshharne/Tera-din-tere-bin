import { whoIs, refuse } from '@/lib/auth';
import { keys, get, set } from '@/lib/store';

export const dynamic = 'force-dynamic';

// You judge how close your partner's guess about YOU was (open answers only).
export async function POST(req) {
  const me = await whoIs(req);
  if (typeof me !== 'string') return refuse(me);
  const { day, promptId, verdict } = await req.json();
  if (!['spot', 'close', 'nope'].includes(verdict)) {
    return Response.json({ error: 'bad verdict' }, { status: 400 });
  }
  const k = keys.judge(day, me);
  const cur = (await get(k)) || {};
  cur[promptId] = verdict;
  await set(k, cur);
  return Response.json({ ok: true });
}
