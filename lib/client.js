'use client';

const ID_KEY = '13din:me';
const DEV_KEY = '13din:device';

// a random id for this phone/laptop, so each person's seat stays theirs
export function deviceId() {
  try {
    let d = localStorage.getItem(DEV_KEY);
    if (!d) { d = (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)); localStorage.setItem(DEV_KEY, d); }
    return d;
  } catch { return 'nodevice'; }
}

export function loadMe() {
  try { return JSON.parse(localStorage.getItem(ID_KEY)) || null; } catch { return null; }
}
export function saveMe(me) {
  try { localStorage.setItem(ID_KEY, JSON.stringify(me)); } catch {}
}
export function forgetMe() {
  try { localStorage.removeItem(ID_KEY); } catch {}
}

function headers(me) {
  return { 'x-player': me.player, 'x-key': me.key || '', 'x-device': deviceId() };
}

export async function api(me, path, body) {
  const res = await fetch(`/api/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { ...headers(me), ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
    cache: 'no-store',
  });
  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await res.json().catch(() => ({})) : {};
  // a non-JSON 401/403 is Vercel's login wall, not our secret word
  if (!res.ok && !isJson) throw Object.assign(new Error('blocked by Vercel login'), { status: 'vercel' });
  if (!res.ok) throw Object.assign(new Error(data.error || 'something broke'), { status: res.status });
  return data;
}

export async function upload(me, day, pid, blob) {
  const fd = new FormData();
  const ext = (blob.type.split('/')[1] || 'bin').split(';')[0];
  fd.append('file', blob, `${pid}.${ext}`);
  fd.append('day', String(day));
  fd.append('pid', pid);
  return api(me, 'upload', fd);
}

export const mediaUrl = (me, ref) =>
  `/api/media?ref=${encodeURIComponent(ref)}&p=${me.player}&k=${encodeURIComponent(me.key || '')}&d=${encodeURIComponent(deviceId())}`;

// in-progress answers survive a refresh
export const draftKey = (day, p) => `13din:draft:${day}:${p}`;
export function loadDraft(day, p) {
  try { return JSON.parse(localStorage.getItem(draftKey(day, p))) || null; } catch { return null; }
}
export function saveDraft(day, p, d) {
  try { localStorage.setItem(draftKey(day, p), JSON.stringify(d)); } catch {}
}
export function clearDraft(day, p) {
  try { localStorage.removeItem(draftKey(day, p)); } catch {}
}

export const buzz = (ms = 12) => { try { navigator.vibrate?.(ms); } catch {} };

export function fmtDate(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }).toLowerCase();
}
