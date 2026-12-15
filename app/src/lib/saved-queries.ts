import { createHash } from 'node:crypto';

import type { ReadQuery } from './readonly-db';

const globalForQueries: typeof globalThis & {
  qualityQueries?: Map<string, { query: ReadQuery; expires: number }>;
} = globalThis;
const queries = globalForQueries.qualityQueries ??= new Map();
const ttl = 30 * 60 * 1000;

export function saveQuery(query: ReadQuery) {
  const id = createHash('sha256').update(JSON.stringify(query)).digest('hex').slice(0, 24);
  const now = Date.now();
  for (const [key, { expires }] of queries) if (expires <= now) queries.delete(key);
  queries.delete(id);
  if (queries.size >= 256) {
    const oldest = queries.keys().next().value;
    if (oldest) queries.delete(oldest);
  }
  queries.set(id, { query, expires: now + ttl });
  return id;
}

export function getQuery(id: string) {
  const entry = queries.get(id);
  if (!entry || entry.expires <= Date.now()) {
    queries.delete(id);
    return undefined;
  }
  return entry.query;
}
