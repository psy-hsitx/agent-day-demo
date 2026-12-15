import { z } from 'zod';

import { batchId } from '@/lib/action-fields';
import { readPage } from '@/lib/readonly-db';
import { getQuery } from '@/lib/saved-queries';

export const runtime = 'nodejs';
const idSchema = z.string().regex(/^[0-9a-f]{24}$/);

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const id = idSchema.safeParse(params.get('id'));
  const page = batchId.safeParse(params.get('page') ?? '1');
  if (!id.success || !page.success) return Response.json({ error: '잘못된 표 또는 페이지 번호입니다.' }, { status: 400 });
  const query = getQuery(id.data);
  if (!query) return Response.json({ error: '표가 만료됐습니다. 다시 질문해 주세요.' }, { status: 404 });
  try {
    return Response.json(await readPage(query, page.data), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Chat table query failed:', error instanceof Error ? error.name : 'Unknown error');
    return Response.json({ error: '표를 불러오지 못했습니다.' }, { status: 503 });
  }
}
