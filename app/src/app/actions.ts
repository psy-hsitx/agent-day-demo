'use server';

import { revalidatePath } from 'next/cache';

import { saveAction } from '@/lib/corrective-actions';

export type SaveState = { message: string; saved: boolean };

export async function saveCorrectiveAction(id: number, _previous: SaveState, form: FormData): Promise<SaveState> {
  try {
    const error = await saveAction(id, form);
    if (error) return { message: error, saved: false };
    revalidatePath('/');
    return { message: '시정조치를 저장했습니다.', saved: true };
  } catch (error) {
    console.error('Corrective action save failed:', error instanceof Error ? error.name : 'Unknown error');
    return { message: '시정조치를 저장하지 못했습니다. 다시 시도해 주세요.', saved: false };
  }
}
