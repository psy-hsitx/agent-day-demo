import { getPool } from './db';
import { batchRisk, bind } from './quality-query';
import { comparators, type Kpi, type RiskRules } from './quality-standards';

export type SummaryMetric = Kpi & { value: string | null; warningActive: boolean };

export async function getQualitySummary(kpis: Kpi[], rules: RiskRules): Promise<SummaryMetric[]> {
  if (!kpis.length) return [];
  const values: number[] = [];
  const metrics = kpis.map((kpi, index) => {
    let expression: string;
    if (kpi.operation === 'count') {
      expression = kpi.target === 'all_batches'
        ? 'count(*)'
        : `count(*) FILTER (WHERE ${batchRisk(rules, values).condition})`;
    } else {
      expression = `${kpi.operation === 'average' ? 'avg' : 'sum'}(b.${kpi.target})`;
    }
    return `${expression} AS v${index}, (${expression} ${comparators[kpi.warning.comparator]} ${bind(values, kpi.warning.threshold)}::numeric) AS w${index}`;
  });
  const { rows: [row] } = await getPool().query<Record<string, string | boolean | null>>(
    `SELECT ${metrics.join(', ')} FROM production_batches b`, values,
  );
  return kpis.map((kpi, index) => {
    const value = row[`v${index}`];
    return { ...kpi, value: typeof value === 'string' ? value : null, warningActive: row[`w${index}`] === true };
  });
}
