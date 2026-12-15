import { z } from 'zod';

import { getEnv } from '@/config/env';

export const metricField = z.enum(['defect_rate', 'quality_score', 'production_volume']);
const comparator = z.enum(['gte', 'lt']);
const threshold = z.object({ comparator, threshold: z.number() });
const kpiSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  unit: z.string().min(1),
  warning: threshold,
}).and(z.discriminatedUnion('operation', [
  z.object({ operation: z.literal('average'), target: metricField }),
  z.object({ operation: z.literal('sum'), target: metricField }),
  z.object({ operation: z.literal('count'), target: z.enum(['all_batches', 'risky_batches']) }),
]));
const riskRule = threshold.extend({
  field: z.enum(['defect_rate', 'quality_score']),
  reason: z.string().min(1),
});
const standardsSchema = z.object({
  kpis: z.array(z.unknown()).nonempty(),
  batchRiskRules: z.array(riskRule).nonempty(),
});

export type Kpi = z.infer<typeof kpiSchema>;
export type RiskRules = z.infer<typeof standardsSchema>['batchRiskRules'];
export const comparators = { gte: '>=', lt: '<' } as const;
export const comparatorLabels = { gte: '이상', lt: '미만' } as const;

export async function getQualityStandards() {
  const response = await fetch(new URL('/quality-standards', getEnv().API_BASE_URL), {
    cache: 'no-store',
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`Quality standards HTTP ${response.status}`);
  const standards = standardsSchema.parse(await response.json());
  const kpis: Kpi[] = [];
  const invalidKpis: string[] = [];
  const ids = new Set<string>();

  for (const [index, raw] of standards.kpis.entries()) {
    const result = kpiSchema.safeParse(raw);
    if (result.success && !ids.has(result.data.id)) {
      kpis.push(result.data);
      ids.add(result.data.id);
    } else {
      const { data: name } = z.object({ name: z.string().min(1) }).safeParse(raw);
      invalidKpis.push(name?.name ?? `지표 ${index + 1}`);
    }
  }
  return { kpis, invalidKpis, rules: standards.batchRiskRules };
}
