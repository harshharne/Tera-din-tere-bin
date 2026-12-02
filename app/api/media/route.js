import { get } from '@vercel/blob';
import { whoIs, refuse } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const blobOn = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.VERCEL);
const devMedia = globalThis.__din13media || (globalThis.__din13media = new Map());

export async function GET(req) {
  const me = await whoIs(req);
  if (typeof me !== 'string') return refuse(me);
  const ref = new URL(req.url).searchParams.get('ref');
  if (!ref || !ref.startsWith('13din/')) return new Response('no', { status: 400 });

  const headers = { 'Cache-Control': 'private, max-age=31536000, immutable' };

  if (blobOn) {
    const res = await get(ref, { access: 'private' });
    if (!res || res.statusCode !== 200) return new Response('not found', { status: 404 });
    return new Response(res.stream, {
      headers: { ...headers, 'Content-Type': res.blob.contentType },
    });
  }

  const item = devMedia.get(ref);
  if (!item) return new Response('not found', { status: 404 });
  return new Response(item.buf, { headers: { ...headers, 'Content-Type': item.type } });
}
