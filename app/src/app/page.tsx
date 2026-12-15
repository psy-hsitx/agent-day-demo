import { Badge } from '@repo/ui/badge';

import { BatchList, batchesHref } from '@/components/batch-list';
import { CorrectiveActionForm } from '@/components/corrective-action-form';
import { QualitySummary } from '@/components/quality-summary';
import { batchId } from '@/lib/action-fields';
import { getAction } from '@/lib/corrective-actions';
import { getBatches } from '@/lib/production-batches';
import { getQualityStandards } from '@/lib/quality-standards';
import { getQualitySummary } from '@/lib/quality-summary';

export default async function HomePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const riskOnly = query.risk === '1';
  const page = batchId.safeParse(query.page).data ?? 1;
  const selected = batchId.safeParse(query.batch).data;
  const issues: string[] = [];
  const standards = await getQualityStandards().catch((error: unknown) => {
    console.error('Quality standards unavailable:', error instanceof Error ? error.message : error);
    issues.push('품질 기준을 가져오지 못했습니다. 요약과 위험 판정을 할 수 없습니다.');
    return null;
  });
  if (standards?.invalidKpis.length) {
    issues.push(`기준 오류로 계산하지 않은 지표: ${standards.invalidKpis.join(', ')}`);
  }
  const [summary, batches, action] = await Promise.allSettled([
    standards ? getQualitySummary(standards.kpis, standards.rules) : Promise.resolve([]),
    getBatches(riskOnly, page, standards?.rules),
    selected ? getAction(selected) : Promise.resolve(undefined),
  ]);
  for (const result of [summary, batches, action]) {
    if (result.status === 'rejected') console.error('Dashboard query failed:', result.reason);
  }
  if (summary.status === 'rejected') issues.push('저장된 배치의 품질 지표를 계산하지 못했습니다.');
  const list = batches.status === 'fulfilled' ? batches.value : null;
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pt-6 pb-24 sm:px-6 sm:pt-10">
      <header className="rounded-xl border bg-card p-5 text-card-foreground sm:p-8">
        <Badge variant="outline">생산 관리 · 시제품</Badge>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">생산 품질 대시보드</h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">품질 지표부터 위험 배치 확인과 시정조치까지 한곳에서 관리하세요.</p>
      </header>
      <QualitySummary metrics={summary.status === 'fulfilled' ? summary.value : []} issues={issues} />
      {selected && <CorrectiveActionForm key={selected} id={selected}
        record={action.status === 'fulfilled' ? action.value : undefined}
        closeHref={batchesHref(riskOnly, list?.page ?? page)}
        error={action.status === 'rejected' ? '시정조치를 불러오지 못했습니다.' : '해당 배치가 존재하지 않습니다.'}
      />}
      <BatchList riskOnly={riskOnly} data={list} error={
        batches.status === 'rejected' ? '생산 배치 목록을 불러오지 못했습니다.' :
          list === null ? '품질 기준을 확인할 수 없어 위험 배치만 표시할 수 없습니다.' : undefined
      } />
    </main>
  );
}
