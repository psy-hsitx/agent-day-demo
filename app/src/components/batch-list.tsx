import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader } from '@repo/ui/card';
import { Link } from '@repo/ui/link';
import { TableBody, TableCell, TableElement, TableHead, TableHeader, TableRow } from '@repo/ui/table';

import { statusLabels } from '@/lib/action-fields';
import type { Batch } from '@/lib/production-batches';

export function batchesHref(riskOnly: boolean, page = 1, batch?: number) {
  const query = new URLSearchParams();
  if (riskOnly) query.set('risk', '1');
  if (page > 1) query.set('page', String(page));
  if (batch) query.set('batch', String(batch));
  return `/${query.size ? `?${query}` : ''}${batch ? '#corrective-action' : '#batches'}`;
}

export function BatchList({ riskOnly, data, error }: {
  riskOnly: boolean;
  data: { rows: Batch[]; total: number; page: number; pages: number } | null;
  error?: string;
}) {
  return (
    <section id="batches" aria-labelledby="batch-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="batch-title" className="text-xl font-semibold">생산 배치</h2>
          <p className="mt-1 text-sm text-muted-foreground">위험 이유를 확인하고 배치별 시정조치를 남기세요.</p>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="배치 필터">
          <Button asChild size="sm" variant={!riskOnly ? 'default' : 'outline'}>
            <Link href={batchesHref(false)} aria-current={!riskOnly ? 'true' : undefined}>전체 배치</Link>
          </Button>
          <Button asChild size="sm" variant={riskOnly ? 'default' : 'outline'}>
            <Link href={batchesHref(true)} aria-current={riskOnly ? 'true' : undefined}>위험만 보기</Link>
          </Button>
        </div>
      </div>
      <Card>
        {error ? <CardContent className="p-4 text-sm text-destructive" role="alert">{error}</CardContent> : data && (
          <>
            <CardHeader className="p-4">
              <p className="text-sm font-medium">{riskOnly ? '위험 배치' : '전체 배치'} {data.total.toLocaleString('ko-KR')}건</p>
            </CardHeader>
            <CardContent className="px-2 pb-4 sm:px-4">
              {!data.rows.length ? <p className="p-4 text-sm text-muted-foreground">조건에 맞는 배치가 없습니다.</p> : (
                <TableElement aria-label="생산 배치 목록">
                  <TableHeader>
                    <TableRow>
                      <TableHead scope="col">배치</TableHead>
                      <TableHead scope="col">품질 측정</TableHead>
                      <TableHead scope="col">판정과 이유</TableHead>
                      <TableHead scope="col" className="hidden sm:table-cell">시정조치</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.rows.map((batch) => {
                      const status = batch.status ? statusLabels[batch.status] : '미등록';
                      const actionHref = batchesHref(riskOnly, data.page, batch.batch_id);
                      return (
                        <TableRow key={batch.batch_id}>
                          <TableCell>
                            <span className="block font-medium tabular-nums">#{batch.batch_id}</span>
                            <Link href={actionHref} aria-label={`배치 ${batch.batch_id} 시정조치 (${status})`} className="mt-1 block text-xs underline sm:hidden">{status}</Link>
                          </TableCell>
                          <TableCell className="tabular-nums">
                            <span className="block">불량 {Number(batch.defect_rate).toFixed(2)}<span className="block text-xs text-muted-foreground sm:inline"> 개/1,000개</span></span>
                            <span className="block text-muted-foreground">품질 {Number(batch.quality_score).toFixed(2)}점</span>
                          </TableCell>
                          <TableCell>
                            {batch.risk_reasons === null ? <Badge variant="outline">판정 불가</Badge> :
                              batch.risk_reasons.length ? (
                                <>
                                  <Badge variant="destructive">위험</Badge>
                                  <ul className="mt-1 text-xs text-muted-foreground">{batch.risk_reasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul>
                                </>
                              ) : <Badge variant="secondary">일반</Badge>}
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">
                            <Button asChild size="sm" variant="outline">
                              <Link href={actionHref} aria-label={`배치 ${batch.batch_id} 시정조치 (${status})`}>{status} · {batch.status ? '수정' : '작성'}</Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </TableElement>
              )}
              {data.pages > 1 && (
                <nav aria-label="배치 페이지" className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {data.page > 1 && <Button asChild size="sm" variant="outline"><Link href={batchesHref(riskOnly, data.page - 1)}>이전</Link></Button>}
                  <span className="px-2 text-sm tabular-nums">{data.page} / {data.pages} 페이지</span>
                  {data.page < data.pages && <Button asChild size="sm" variant="outline"><Link href={batchesHref(riskOnly, data.page + 1)}>다음</Link></Button>}
                </nav>
              )}
            </CardContent>
          </>
        )}
      </Card>
    </section>
  );
}
