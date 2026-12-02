import { TOTAL_DAYS } from '@/content/config';

// Everything runs on India time: a new card unlocks at 00:00 IST.
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function startDate() {
  return process.env.START_DATE || '2026-12-02';
}

// 1-based day number for "now". 0 = not started yet, >13 = finished.
export function currentDay(now = Date.now()) {
  const start = Date.parse(`${startDate()}T00:00:00Z`);
  const istNow = now + IST_OFFSET_MS;
  return Math.floor((istNow - start) / DAY_MS) + 1;
}

// ISO date (YYYY-MM-DD) a given day unlocks on.
export function dateOfDay(day) {
  const start = Date.parse(`${startDate()}T00:00:00Z`);
  return new Date(start + (day - 1) * DAY_MS).toISOString().slice(0, 10);
}

export const clampDay = (d) => Math.max(0, Math.min(TOTAL_DAYS, d));
