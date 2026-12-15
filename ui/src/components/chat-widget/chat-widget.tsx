'use client';

import type { Spec } from '@json-render/core';
import { MessageCircle, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Button } from '../button';
import { Card, CardContent, CardHeader, CardTitle } from '../card';
import { GenerativeView } from '../generative-view';
import { Input } from '../input';

type Turn = { question: string; spec?: Spec; error?: string };

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }); }, [turns, open]);

  function close() {
    setOpen(false);
    toggle.current?.focus();
  }

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    const history = turns.filter((turn) => turn.spec).slice(-6).map((turn) => turn.question);
    setQuestion('');
    setTurns([...turns, { question: trimmed }]);
    setPending(true);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, history }),
      });
      const answer: { spec?: Spec; error?: string } = await response.json();
      if (!response.ok || !answer.spec) throw new Error(answer.error ?? '답변을 받지 못했습니다.');
      setTurns([...turns, { question: trimmed, spec: answer.spec }]);
    } catch (error) {
      setTurns([...turns, { question: trimmed, error: error instanceof Error ? error.message : '답변을 받지 못했습니다.' }]);
    } finally {
      setPending(false);
    }
  }

  return (
    <aside aria-label="품질 챗봇" className="fixed right-4 bottom-4 z-40 sm:right-6 sm:bottom-6">
      {open && (
        <Card id="quality-chat" aria-labelledby="quality-chat-title"
          className="absolute right-0 bottom-16 flex max-h-[calc(100dvh-6rem)] w-[calc(100vw-2rem)] max-w-lg flex-col overflow-hidden shadow-xl"
          onKeyDown={(event) => { if (event.key === 'Escape') close(); }}>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 border-b p-4">
            <CardTitle id="quality-chat-title" className="text-base">품질 데이터 챗봇</CardTitle>
            <Button type="button" size="icon" variant="ghost" aria-label="챗봇 닫기" onClick={close}><X size={18} /></Button>
          </CardHeader>
          <CardContent role="log" aria-live="polite" className="grid min-h-0 gap-4 overflow-auto p-4 [grid-template-columns:minmax(0,1fr)]">
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>배치 품질, 위험 배치, 조치 상태를 물어보세요. 조치 원문은 조회할 수 없습니다.</p>
              <p className="text-xs">질문은 Copilot으로 전송됩니다. 민감한 내용은 입력하지 마세요.</p>
              {!turns.length && <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => void send('위험 배치는 몇 건이야?')}>위험 배치 수</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => void send('조치가 완료되지 않은 위험 배치를 표로 보여 줘.')}>미완료 위험 배치</Button>
              </div>}
            </div>
            {turns.map((turn, index) => (
              <div key={index} className="min-w-0 space-y-2">
                <p className="ml-auto w-fit max-w-full rounded-lg bg-primary px-3 py-2 text-sm break-words text-primary-foreground">{turn.question}</p>
                {turn.spec && <GenerativeView spec={turn.spec} />}
                {turn.error && <p role="alert" className="text-sm text-destructive">{turn.error}</p>}
              </div>
            ))}
            {pending && <p role="status" className="text-sm text-muted-foreground">저장된 데이터를 확인하는 중…</p>}
            <div ref={end} />
          </CardContent>
          <form className="flex gap-2 border-t p-3" onSubmit={(event) => { event.preventDefault(); void send(question); }}>
            <Input ref={input} value={question} onChange={(event) => setQuestion(event.target.value)} aria-label="품질 질문" placeholder="품질 데이터에 대해 질문하세요" maxLength={500} className="min-w-0" />
            <Button type="submit" disabled={pending || !question.trim()}>보내기</Button>
          </form>
        </Card>
      )}
      <Button ref={toggle} type="button" size="icon" className="size-12 rounded-full shadow-lg"
        aria-label={open ? '챗봇 닫기' : '챗봇 열기'} aria-expanded={open} aria-controls={open ? 'quality-chat' : undefined}
        onClick={() => open ? close() : setOpen(true)}>
        {open ? <X size={20} /> : <MessageCircle size={20} />}
      </Button>
    </aside>
  );
}
