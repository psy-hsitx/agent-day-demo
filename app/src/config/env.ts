import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.url(),
  API_BASE_URL: z.url(),
});

export const getEnv = () => envSchema.parse(process.env);

const readOnlySchema = z.url();

export function getReadOnlyUrl() {
  const url = readOnlySchema.safeParse(process.env.READONLY_DATABASE_URL);
  if (!url.success) throw new Error('챗봇의 읽기 전용 DB 연결이 설정되지 않았습니다.');
  return url.data;
}

export function getChatEnv() {
  const token = process.env.COPILOT_GITHUB_TOKEN?.trim() || process.env.GITHUB_TOKEN?.trim();
  const model = process.env.GENERATIVE_UI_MODEL?.trim();
  if (!token || !model) throw new Error('Codespace의 챗봇 인증 또는 모델 설정이 없습니다.');
  return { token, model };
}
