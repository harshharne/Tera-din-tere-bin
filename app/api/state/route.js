import { whoIs, refuse } from '@/lib/auth';
import { keys, mget } from '@/lib/store';
import { currentDay, dateOfDay } from '@/lib/days';
import { DAYS } from '@/content/days';
import { partnerOf, TOTAL_DAYS } from '@/content/config';

export const dynamic = 'force-dynamic';

// One call feeds the whole app. Partner's answers are only ever sent
// once BOTH of you have sealed that day — no peeking in devtools.
export async function GET(req) {
  const me = await whoIs(req);
  if (typeof me !== 'string') return refuse(me);
  const them = partnerOf(me);
  const today = currentDay();

  const list = [];
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    list.push(keys.seal(d, me), keys.seal(d, them), keys.judge(d, me), keys.judge(d, them), keys.custom(d), keys.songs(d));
  }
  const vals = await mget(list);

  const days = DAYS.map((c, i) => {
    const [mySeal, theirSeal, myJudge, theirJudge, custom, added] = vals.slice(i * 6, i * 6 + 6);
    const unlocked = c.day <= today;
    const revealed = !!(mySeal && theirSeal);
    const base = { day: c.day, date: dateOfDay(c.day), unlocked };
    if (!unlocked) return base;
    return {
      ...base,
      title: c.title,
      songs: [...(c.song ? [c.song] : []), ...(added || [])],
      prompts: [...c.prompts, ...(custom || [])],
      mine: mySeal || null,
      partnerSealed: !!theirSeal,
      revealed,
      partner: revealed ? theirSeal : null,
      judges: revealed ? { mine: myJudge || {}, partner: theirJudge || {} } : null,
    };
  });

  return Response.json({ me, today, days });
}
