import { Pool } from 'pg';

import { getEnv } from '@/config/env';

const globalForDb: typeof globalThis & { qualityPool?: Pool } = globalThis;

export function getPool() {
  return globalForDb.qualityPool ??= new Pool({ connectionString: getEnv().DATABASE_URL });
}
