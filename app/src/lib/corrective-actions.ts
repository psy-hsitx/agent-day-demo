import { z } from 'zod';

import { actionStatus, batchId, type ActionStatus } from './action-fields';
import { getPool } from './db';

type Action = { problem_text: string | null; action_text: string | null; status: ActionStatus | null };

export async function getAction(id: number) {
  const { rows } = await getPool().query<Action>(
    `SELECT a.problem_text, a.action_text, a.status
     FROM production_batches b LEFT JOIN corrective_actions a USING (batch_id) WHERE b.batch_id = $1`,
    [id],
  );
  return rows[0];
}

const actionInput = z.object({
  id: batchId,
  problem: z.string().trim().min(1).max(4000),
  action: z.string().trim().min(1).max(4000),
  status: actionStatus,
});

export async function saveAction(id: number, form: FormData) {
  const input = actionInput.safeParse({ id, problem: form.get('problem'), action: form.get('action'), status: form.get('status') });
  if (!input.success) return '문제와 조치 내용을 각각 1~4,000자로 입력하고 상태를 선택해 주세요.';
  const { problem, action, status } = input.data;
  const result = await getPool().query(
    `INSERT INTO corrective_actions (batch_id, problem_text, action_text, status)
     SELECT batch_id, $2, $3, $4 FROM production_batches WHERE batch_id = $1
     ON CONFLICT (batch_id) DO UPDATE SET
       problem_text = EXCLUDED.problem_text, action_text = EXCLUDED.action_text, status = EXCLUDED.status`,
    [id, problem, action, status],
  );
  return result.rowCount === 1 ? null : '해당 배치가 존재하지 않습니다.';
}
