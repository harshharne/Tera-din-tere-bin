import { put } from '@vercel/blob';
import { whoIs, refuse } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const blobOn = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.VERCEL);
const devMedia = globalThis.__din13media || (globalThis.__din13media = new Map());

// Doodles, photos and voice notes go into a PRIVATE Vercel Blob store.
// They're only readable back through /api/media with your secret word.
export async function POST(req) {
  const me = await whoIs(req);
  if (typeof me !== 'string') return refuse(me);
  const form = await req.formData();
  const file = form.get('file');
  const day = Number(form.get('day'));
  const pid = String(form.get('pid') || 'x').replace(/[^a-z0-9-]/gi, '');
  if (!file || typeof file === 'string') return Response.json({ error: 'no file' }, { status: 400 });
  if (file.size > 4_400_000) return Response.json({ error: 'too big' }, { status: 413 });

  const ext = (file.type.split('/')[1] || 'bin').split(';')[0];
  const path = `13din/day${day}/${me}-${pid}.${ext}`;

  if (blobOn) {
    const blob = await put(path, file, {
      access: 'private',
      addRandomSuffix: true,
      contentType: file.type,
    });
    return Response.json({ ref: blob.pathname, type: file.type });
  }

  const ref = `${path}-${Date.now()}`;
  devMedia.set(ref, { type: file.type, buf: Buffer.from(await file.arrayBuffer()) });
  return Response.json({ ref, type: file.type });
}
