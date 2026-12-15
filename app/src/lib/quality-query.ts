import { comparators, type RiskRules } from './quality-standards';

export const pageSize = 20;

export function bind(values: (number | string)[], value: number | string) {
  return `$${values.push(value)}`;
}

export function batchRisk(rules: RiskRules, values: (number | string)[]) {
  const conditions = rules.map(
    (rule) => `b.${rule.field} ${comparators[rule.comparator]} ${bind(values, rule.threshold)}`,
  );
  return {
    condition: `(${conditions.join(' OR ')})`,
    reasons: () => `array_remove(ARRAY[${rules.map((rule, index) =>
      `CASE WHEN ${conditions[index]} THEN ${bind(values, rule.reason)}::text END`,
    ).join(', ')}], NULL)`,
  };
}
