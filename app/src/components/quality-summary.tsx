import { Badge } from '@repo/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';

import { comparatorLabels } from '@/lib/quality-standards';
import type { SummaryMetric } from '@/lib/quality-summary';

const format = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 });
const operationLabels = { average: '평균', count: '개수', sum: '합계' };

export function QualitySummary({ metrics, issues }: { metrics: SummaryMetric[]; issues: string[] }) {
  return (
    <section aria-labelledby="summary-title" className="space-y-4">
      <div>
        <h2 id="summary-title" className="text-xl font-semibold">품질 현황</h2>
        <p className="mt-1 text-sm text-muted-foreground">전체 배치 기준 · 시연용 품질 기준 적용</p>
      </div>
      {issues.map((issue) => (
        <Card key={issue} className="border-destructive">
          <CardContent className="p-4 text-sm text-destructive" role="alert">{issue}</CardContent>
        </Card>
      ))}
      {!!metrics.length && (
        <div className="grid gap-4 sm:grid-cols-3">
          {metrics.map((metric) => (
            <Card key={metric.id}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
                <CardTitle className="text-base">{metric.name}</CardTitle>
                <Badge variant={metric.warningActive ? 'destructive' : 'secondary'}>
                  {metric.value === null ? '데이터 없음' : metric.warningActive ? '경고' : '정상'}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="flex flex-wrap items-baseline gap-2">
                  <strong className="text-3xl tabular-nums">{metric.value === null ? '—' : format.format(Number(metric.value))}</strong>
                  <span className="text-sm text-muted-foreground">{metric.unit}</span>
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {operationLabels[metric.operation]} · 경고 기준 {format.format(metric.warning.threshold)} {metric.unit} {comparatorLabels[metric.warning.comparator]}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
