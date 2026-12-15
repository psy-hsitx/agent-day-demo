import { z } from 'zod';

export const statusLabels = {
  registered: '등록',
  in_progress: '진행 중',
  completed: '완료',
} as const;

export const actionStatus = z.enum(['registered', 'in_progress', 'completed']);
export type ActionStatus = z.infer<typeof actionStatus>;
export const batchId = z.coerce.number().int().min(1).max(2147483647);
