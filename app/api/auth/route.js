import { whoIs, unauthorized } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  return whoIs(req) ? Response.json({ ok: true }) : unauthorized();
}
