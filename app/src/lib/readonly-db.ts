import { Pool, type PoolClient } from 'pg';
import { z } from 'zod';

import { getReadOnlyUrl } from '@/config/env';

import { actionStatus } from './action-fields';
import { batchRisk, bind, pageSize } from './quality-query';
import { metricField, type RiskRules } from './quality-standards';

const globalForDb: typeof globalThis & { qualityReadOnlyPool?: Pool } = globalThis;
const filters = z.object({
  riskOnly: z.boolean().optional(),
  actionStatus: z.union([actionStatus, z.enum(['any_record', 'no_record', 'not_completed'])]).optional(),
  batchId: z.number().int().min(1).max(2147483647).optional(),
});

export const chatQuery = z.object({
  filters,
  operation: z.enum(['list', 'count', 'average', 'sum']),
  field: metricField.optional(),
}).refine((value) => (value.operation === 'average' || value.operation === 'sum') === Boolean(value.field), {
  message: 'A field is required only for average and sum.',
});

const fieldLabels = {
  defect_rate: { label: '불량률', unit: '개/1,000개' },
  quality_score: { label: '품질 점수', unit: '점' },
  production_volume: { label: '생산량', unit: '개' },
};

export type ReadQuery = { text: string; values: (number | string)[] };

export function buildReadQuery({ filters, operation, field }: z.infer<typeof chatQuery>, rules: RiskRules) {
  const values: (number | string)[] = [];
  const risk = operation === 'list' || filters.riskOnly ? batchRisk(rules, values) : undefined;
  const conditions = [
    filters.riskOnly && risk?.condition,
    filters.batchId && `b.batch_id = ${bind(values, filters.batchId)}`,
  ];
  switch (filters.actionStatus) {
    case undefined: break;
    case 'any_record': conditions.push('a.status IS NOT NULL'); break;
    case 'no_record': conditions.push('a.status IS NULL'); break;
    case 'not_completed': conditions.push("a.status IS DISTINCT FROM 'completed'"); break;
    default: conditions.push(`a.status = ${bind(values, filters.actionStatus)}`);
  }
  const source = `FROM production_batches b LEFT JOIN corrective_actions a USING (batch_id)
    WHERE ${conditions.filter(Boolean).join(' AND ') || 'TRUE'}`;
  const scope = filters.batchId ? `배치 #${filters.batchId} ` : filters.riskOnly ? '위험 배치 ' : '';
  if (operation === 'list' && risk) {
    const text = `SELECT b.batch_id AS "배치 번호", round(b.defect_rate, 2) AS "불량률 (개/1,000개)",
      round(b.quality_score, 2) AS "품질 점수 (점)", b.production_volume AS "생산량 (개)",
      coalesce(nullif(array_to_string(${risk.reasons()}, ', '), ''), '일반') AS "위험 이유",
      CASE a.status WHEN 'registered' THEN '등록' WHEN 'in_progress' THEN '진행 중'
        WHEN 'completed' THEN '완료' ELSE '미등록' END AS "조치 상태"
      ${source} ORDER BY b.batch_id`;
    return { kind: 'table' as const, query: { text, values }, label: `${scope}조회 결과` };
  }
  const status = filters.actionStatus;
  const statusLabel = status === 'completed' ? '완료 조치' : status === 'in_progress' ? '진행 중인 조치'
    : status === 'registered' ? '등록 상태 조치' : status === 'any_record' ? '시정조치'
      : status === 'no_record' ? '조치 미등록 배치' : status === 'not_completed' ? '조치 미완료 배치' : '배치';
  const expression = field ? `round(${operation === 'average' ? 'avg' : 'sum'}(b.${field}), 2)` : 'count(*)';
  return {
    kind: 'metric' as const,
    query: { text: `SELECT ${expression}::text AS value ${source}`, values },
    label: field ? `${scope}${fieldLabels[field].label} ${operation === 'average' ? '평균' : '합계'}` : `${scope}${statusLabel === '배치' && scope ? '' : `${statusLabel} `}수`,
    unit: field ? fieldLabels[field].unit : '건',
  };
}

async function readOnly<T>(query: ReadQuery, run: (client: PoolClient) => Promise<T>) {
  if (!/^\s*(SELECT|WITH)\b/i.test(query.text)) throw new Error('읽기 쿼리만 실행할 수 있습니다.');
  const pool = globalForDb.qualityReadOnlyPool ??= new Pool({ connectionString: getReadOnlyUrl(), max: 4 });
  const client = await pool.connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    return await run(client);
  } finally {
    try {
      await client.query('ROLLBACK');
      client.release();
    } catch (error) {
      client.release(true);
      throw error;
    }
  }
}

export async function readSchema() {
  const query = {
    text: `SELECT table_name, column_name, data_type FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name IN ('production_batches', 'corrective_actions')
      ORDER BY table_name, ordinal_position`,
    values: [],
  };
  return readOnly(query, async (client) => {
    const { rows } = await client.query<{ table_name: string; column_name: string; data_type: string }>(query.text);
    return rows.map(({ table_name, column_name, data_type }) => `${table_name}.${column_name} (${data_type})`).join('\n');
  });
}

export async function readMetric(query: ReadQuery) {
  return readOnly(query, async (client) => {
    const { rows: [row] } = await client.query<{ value: string | null }>(query.text, query.values);
    return row.value;
  });
}

export async function readPage(query: ReadQuery, requestedPage: number) {
  return readOnly(query, async (client) => {
    const { rows: [{ total }] } = await client.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM (${query.text}) AS q`, query.values,
    );
    const page = Math.min(requestedPage, Math.max(1, Math.ceil(total / pageSize)));
    const { rows, fields } = await client.query<Record<string, string | number>>(
      `${query.text} LIMIT ${pageSize} OFFSET $${query.values.length + 1}`,
      [...query.values, (page - 1) * pageSize],
    );
    return { columns: fields.map(({ name }) => name), rows, total, page, pageSize };
  });
}
