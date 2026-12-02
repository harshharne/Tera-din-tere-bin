import { whoIs, refuse } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const me = await whoIs(req);
  return typeof me === 'string' ? Response.json({ ok: true }) : refuse(me);
}
