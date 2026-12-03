import { Redis } from '@upstash/redis';

// Upstash Redis when deployed (Vercel's Storage tab adds these env vars),
// an in-memory map when running locally without them.
const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

const mem = globalThis.__din13mem || (globalThis.__din13mem = new Map());
const clone = (v) => (v == null ? null : JSON.parse(JSON.stringify(v)));

const P = '13din:';

export const keys = {
  seal: (day, p) => `${P}seal:${day}:${p}`,
  judge: (day, p) => `${P}judge:${day}:${p}`,
  custom: (day) => `${P}custom:${day}`,
  claim: (p) => `${P}claim:${p}`,
  songs: (day) => `${P}songs:${day}`,
};

export async function get(key) {
  if (redis) return redis.get(key);
  return clone(mem.get(key));
}

export async function set(key, value) {
  if (redis) return redis.set(key, value);
  mem.set(key, clone(value));
}

export async function mget(list) {
  if (!list.length) return [];
  if (redis) return redis.mget(...list);
  return list.map((k) => clone(mem.get(k)));
}

export async function del(key) {
  if (redis) return redis.del(key);
  mem.delete(key);
}

export const usingRedis = !!redis;
