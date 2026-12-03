import { whoIs, refuse } from '@/lib/auth';
import { keys, get, set } from '@/lib/store';
import { currentDay } from '@/lib/days';
import { partnerOf, TOTAL_DAYS } from '@/content/config';
import { youtubeId } from '@/lib/youtube';

export const dynamic = 'force-dynamic';

const PROMPT_TYPES = ['open', 'free', 'slider', 'thisthat', 'doodle', 'photo', 'voice'];

export async function POST(req) {
  const me = await whoIs(req);
  if (typeof me !== 'string') return refuse(me);
  const { day, mood, answers, nextPrompt, nextSong } = await req.json();

  if (!Number.isInteger(day) || day < 1 || day > TOTAL_DAYS || day > currentDay()) {
    return Response.json({ error: 'that day isn’t open yet' }, { status: 400 });
  }
  if (await get(keys.seal(day, me))) {
    return Response.json({ error: 'already sealed' }, { status: 409 });
  }

  await set(keys.seal(day, me), { mood: mood ?? null, answers: answers || {}, at: Date.now() });

  // A prompt for tomorrow lands on the next day neither of you has sealed yet.
  let placedOn = null;
  if (nextPrompt?.text?.trim() && PROMPT_TYPES.includes(nextPrompt.type)) {
    for (let d = day + 1; d <= TOTAL_DAYS; d++) {
      const [a, b] = await Promise.all([get(keys.seal(d, me)), get(keys.seal(d, partnerOf(me)))]);
      if (a || b) continue;
      const custom = (await get(keys.custom(d))) || [];
      if (custom.some((c) => c.by === me)) continue; // one each per day
      const p = {
        id: `c${d}-${me}-${Date.now().toString(36)}`,
        by: me,
        type: nextPrompt.type,
        text: nextPrompt.text.trim().slice(0, 160),
      };
      if (p.type === 'slider') { p.lo = '0'; p.hi = '10'; }
      if (p.type === 'thisthat') {
        p.options = (nextPrompt.options || []).map((o) => String(o).trim().slice(0, 40)).filter(Boolean).slice(0, 2);
        if (p.options.length < 2) break;
      }
      await set(keys.custom(d), [...custom, p]);
      placedOn = d;
      break;
    }
  }

  // a song for tomorrow: one each, played after the day's own song
  let songOn = null;
  const vid = youtubeId(nextSong);
  if (vid && day < TOTAL_DAYS) {
    const d = day + 1;
    const list = ((await get(keys.songs(d))) || []).filter((x) => x.by !== me);
    await set(keys.songs(d), [...list, { id: vid, by: me }]);
    songOn = d;
  }

  return Response.json({ ok: true, placedOn, songOn });
}
