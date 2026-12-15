import { getPool } from './db';
import { batchRisk, bind, pageSize } from './quality-query';
import type { RiskRules } from './quality-standards';
import type { ActionStatus } from './action-fields';

export type Batch = {
  batch_id: number;
  defect_rate: string;
  quality_score: string;
  risk_reasons: string[] | null;
  status: ActionStatus | null;
};

export async function getBatches(riskOnly: boolean, requestedPage: number, rules: RiskRules | undefined) {
  if (riskOnly && !rules) return null;
  const values: (string | number)[] = [];
  const risk = rules && batchRisk(rules, values);
  const where = riskOnly && risk ? `WHERE ${risk.condition}` : '';
  const { rows: [count] } = await getPool().query<{ total: number }>(
    `SELECT count(*)::int AS total FROM production_batches b ${where}`, riskOnly ? values : [],
  );
  const pages = Math.max(1, Math.ceil(count.total / pageSize));
  const page = Math.min(requestedPage, pages);
  const reasons = risk ? risk.reasons() : 'NULL::text[]';
  const { rows } = await getPool().query<Batch>(
    `SELECT b.batch_id, b.defect_rate, b.quality_score, ${reasons} AS risk_reasons, a.status
     FROM production_batches b LEFT JOIN corrective_actions a USING (batch_id)
     ${where} ORDER BY b.batch_id LIMIT ${pageSize} OFFSET ${bind(values, (page - 1) * pageSize)}`, values,
  );
  return { rows, total: count.total, page, pages };
}
