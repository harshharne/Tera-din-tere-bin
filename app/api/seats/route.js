import { seats } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const device = new URL(req.url).searchParams.get('d');
  const s = await seats();
  const out = {};
  for (const [id, holder] of Object.entries(s)) out[id] = !holder ? 'free' : holder === device ? 'mine' : 'taken';
  return Response.json(out);
}
