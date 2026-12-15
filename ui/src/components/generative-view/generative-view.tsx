'use client';

import type { Spec } from '@json-render/core';
import { defineRegistry, JSONUIProvider, Renderer } from '@json-render/react';
import { useEffect, useState } from 'react';

import { Badge } from '../badge';
import { Button } from '../button';
import { Card, CardContent, CardHeader, CardTitle } from '../card';
import { catalog } from '../generative-catalog';
import { TableBody, TableCell, TableElement, TableHead, TableHeader, TableRow } from '../table';

type Rows = {
  columns: string[];
  rows: Record<string, string | number>[];
  total: number;
  page: number;
  pageSize: number;
};

function PagedTable({ query, label }: { query: string; label: string }) {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{ page: number; data?: Rows; error?: string }>();

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ id: query, page: String(page) });
    async function load() {
      try {
        const response = await fetch(`/api/rows?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error(response.status === 404 ? '표가 만료됐습니다. 다시 질문해 주세요.' : '표를 불러오지 못했습니다.');
        const data: Rows = await response.json();
        if (!controller.signal.aborted) setResult({ page, data });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ page, error: error instanceof Error ? error.message : '표를 불러오지 못했습니다.' });
      }
    }
    void load();
    return () => controller.abort();
  }, [page, query]);

  const data = result?.page === page ? result.data : undefined;
  if (!data) return result?.page === page && result.error
    ? <p role="alert" className="text-sm text-destructive">{result.error}</p>
    : <p role="status" className="text-sm text-muted-foreground">표를 불러오는 중…</p>;
  if (!data.total) return <p className="text-sm text-muted-foreground">조건에 맞는 배치가 없습니다.</p>;
  return (
    <div className="min-w-0 space-y-2">
      <p className="text-sm font-medium">{label} · {data.total.toLocaleString('ko-KR')}건</p>
      <TableElement aria-label={label} tabIndex={0}>
        <TableHeader><TableRow>{data.columns.map((column) => <TableHead key={column} scope="col" className="whitespace-nowrap">{column}</TableHead>)}</TableRow></TableHeader>
        <TableBody>{data.rows.map((row, index) => (
          <TableRow key={index}>{data.columns.map((column) => <TableCell key={column} className="whitespace-nowrap">{row[column]}</TableCell>)}</TableRow>
        ))}</TableBody>
      </TableElement>
      <nav aria-label="챗봇 표 페이지" className="flex flex-wrap items-center justify-between gap-2">
        <Button size="sm" variant="outline" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>이전</Button>
        <span className="text-xs tabular-nums">{data.page} / {Math.ceil(data.total / data.pageSize)}</span>
        <Button size="sm" variant="outline" disabled={data.page * data.pageSize >= data.total} onClick={() => setPage(data.page + 1)}>다음</Button>
      </nav>
    </div>
  );
}

const { registry } = defineRegistry(catalog, {
  components: {
    Stack: ({ children }) => <div className="grid min-w-0 gap-3 [grid-template-columns:minmax(0,1fr)]">{children}</div>,
    Card: ({ props, children }) => (
      <Card className="min-w-0">
        <CardHeader className="p-3"><CardTitle className="text-sm">{props.title}</CardTitle></CardHeader>
        <CardContent className="grid gap-3 px-3 pb-3 [grid-template-columns:minmax(0,1fr)]">{children}</CardContent>
      </Card>
    ),
    Metric: ({ props }) => (
      <div>
        <p className="text-sm text-muted-foreground">{props.label}</p>
        {props.value === null ? <p className="text-sm">조건에 맞는 데이터가 없습니다.</p> : (
          <p><strong className="text-xl tabular-nums">{props.value}</strong> <span className="text-sm">{props.unit}</span></p>
        )}
      </div>
    ),
    Badge: ({ props }) => <Badge variant="secondary">{props.label}</Badge>,
    Text: ({ props }) => <p className="text-sm text-muted-foreground">{props.text}</p>,
    DataTable: ({ props }) => <PagedTable key={props.query} query={props.query} label={props.label} />,
  },
});

export function GenerativeView({ spec }: { spec: Spec }) {
  return <JSONUIProvider registry={registry} initialState={spec.state ?? {}}><Renderer spec={spec} registry={registry} /></JSONUIProvider>;
}
