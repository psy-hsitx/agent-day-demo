import { z } from 'zod';

import { generateUi } from '@/lib/generate-ui';

export const runtime = 'nodejs';
const question = z.string().trim().min(1).max(500);
const input = z.strictObject({ question, history: z.array(question).max(6).optional().default([]) });

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = input.safeParse(body);
  if (!parsed.success) return Response.json({ error: '질문과 최근 질문 최대 6개를 보내 주세요.' }, { status: 400 });
  try {
    const spec = await generateUi(parsed.data.question, parsed.data.history);
    return Response.json({ spec }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Quality chat failed:', error instanceof Error ? error.message : 'Unknown error');
    return Response.json({ error: '챗봇이 답변을 만들지 못했습니다. Copilot 연결 또는 품질 기준을 확인한 뒤 다시 시도해 주세요.' }, { status: 503 });
  }
}
