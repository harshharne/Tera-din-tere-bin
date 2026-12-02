import { whoIs, unauthorized } from '@/lib/auth';
import { keys, get, set, del } from '@/lib/store';
import { partnerOf, TOTAL_DAYS } from '@/content/config';

export const dynamic = 'force-dynamic';

// Take back your sealed day so you can play it again — only while the other
// person hasn't sealed theirs (once a day is opened, it stays opened).
export async function POST(req) {
  const me = whoIs(req);
  if (!me) return unauthorized();
  const { day } = await req.json();
  if (!Number.isInteger(day) || day < 1 || day > TOTAL_DAYS) return Response.json({ error: 'bad day' }, { status: 400 });
  if (await get(keys.seal(day, partnerOf(me)))) {
    return Response.json({ error: 'they’ve sealed theirs too — this day is open now' }, { status: 409 });
  }
  await Promise.all([del(keys.seal(day, me)), del(keys.judge(day, me))]);

  // also take back the question you left for the next day, if nobody has played it yet
  const next = day + 1;
  if (next <= TOTAL_DAYS) {
    const [a, b] = await Promise.all([get(keys.seal(next, me)), get(keys.seal(next, partnerOf(me)))]);
    if (!a && !b) {
      const custom = (await get(keys.custom(next))) || [];
      const left = custom.filter((c) => c.by !== me);
      if (left.length !== custom.length) await set(keys.custom(next), left);
    }
  }
  return Response.json({ ok: true });
}
