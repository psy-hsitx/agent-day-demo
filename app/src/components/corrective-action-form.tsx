'use client';

import { useActionState, useState } from 'react';

import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { Select } from '@repo/ui/form';
import { Link } from '@repo/ui/link';
import { Textarea } from '@repo/ui/textarea';

import { saveCorrectiveAction } from '@/app/actions';
import { actionStatus, statusLabels, type ActionStatus } from '@/lib/action-fields';

export function CorrectiveActionForm({ id, record, closeHref, error }: {
  id: number;
  record?: { problem_text: string | null; action_text: string | null; status: ActionStatus | null };
  closeHref: string;
  error?: string;
}) {
  const [state, dispatch, pending] = useActionState(saveCorrectiveAction.bind(null, id), { message: '', saved: false });
  const [problem, setProblem] = useState(record?.problem_text ?? '');
  const [action, setAction] = useState(record?.action_text ?? '');
  const [status, setStatus] = useState(record?.status ?? 'registered');
  const [edited, setEdited] = useState(false);

  return (
    <section id="corrective-action" aria-labelledby="capa-title">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <CardTitle id="capa-title" className="text-lg">배치 #{id} · 시정조치(CAPA)</CardTitle>
          <Button asChild size="sm" variant="outline"><Link href={closeHref}>목록으로</Link></Button>
        </CardHeader>
        <CardContent>
          {!record ? <p role="alert" className="text-sm text-destructive">{error}</p> : (
            <form action={dispatch} className="grid gap-4" onChange={() => setEdited(true)} onSubmit={() => setEdited(false)}>
              <label className="grid gap-2 text-sm font-medium">
                문제 내용
                <Textarea name="problem" required maxLength={4000} value={problem} onChange={(event) => setProblem(event.target.value)} />
              </label>
              <label className="grid gap-2 text-sm font-medium">
                조치 내용
                <Textarea name="action" required maxLength={4000} value={action} onChange={(event) => setAction(event.target.value)} />
              </label>
              <Select label="상태" registration={{ name: 'status', onChange: async (event) => {
                const next = actionStatus.safeParse(event.target.value);
                if (next.success) setStatus(next.data);
              } }}
                options={Object.entries(statusLabels).map(([value, label]) => ({ value, label }))}
                value={status}
              />
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={pending}>{pending ? '저장 중…' : '저장'}</Button>
                {!pending && !edited && state.message && (
                  <p role={state.saved ? 'status' : 'alert'} className={`text-sm ${state.saved ? 'text-foreground' : 'text-destructive'}`}>{state.message}</p>
                )}
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
