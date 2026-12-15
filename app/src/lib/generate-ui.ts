import { resolve } from 'node:path';

import { compileSpecStream, validateSpec, type Spec } from '@json-render/core';
import { CopilotClient, defineTool, RuntimeConnection } from '@microsoft/copilot-sdk';
import { catalog } from '@repo/ui/generative-catalog';
import { z } from 'zod';

import { getChatEnv } from '@/config/env';

import { getQualityStandards } from './quality-standards';
import { buildReadQuery, chatQuery, readMetric, readPage, readSchema } from './readonly-db';
import { saveQuery } from './saved-queries';
import { uiNotes } from './ui-notes';

const toolName = 'query_database';
const elementId = z.string().regex(/^e-[a-z0-9-]{1,24}$/);
const patch = z.strictObject({
  op: z.literal('add'),
  path: z.string().regex(/^\/(?:root|elements\/e-[a-z0-9-]{1,24})$/),
  value: z.unknown(),
});
const ref = z.strictObject({ result: z.string().regex(/^r[1-4]$/) });
const node = z.strictObject({
  type: z.enum(['Stack', 'Card', 'Metric', 'DataTable', 'Badge', 'Text']),
  props: z.unknown(),
  children: z.array(elementId).max(8).optional(),
});
const emptyProps = z.strictObject({});

type Result =
  | { kind: 'metric'; value: string | null; label: string; unit: string }
  | { kind: 'table'; query: string; label: string; empty: boolean };
type Runtime = { client: CopilotClient; started: Promise<unknown> };
const globalForChat: typeof globalThis & { qualityChatRuntime?: Runtime } = globalThis;

function getClient(token: string) {
  if (!globalForChat.qualityChatRuntime) {
    const client = new CopilotClient({
      mode: 'empty',
      github: { token },
      runtime: RuntimeConnection.forSpawnedStdio({
        baseDirectory: resolve(process.cwd(), '../.scratch/copilot-chat'),
        env: {
          PATH: process.env.PATH,
          HOME: process.env.HOME,
          COPILOT_TELEMETRY_DISABLED: 'true',
        },
      }),
    });
    const started = client.start().catch((error: unknown) => {
      globalForChat.qualityChatRuntime = undefined;
      throw error;
    });
    globalForChat.qualityChatRuntime = { client, started };
  }
  return globalForChat.qualityChatRuntime;
}

function renderAnswer(stream: string, results: Map<string, Result>): Spec {
  const lines = stream.trim().replace(/^```(?:jsonl|json)?\s*\n|\n```$/g, '').split('\n').filter((line) => line.trim());
  if (!lines.length || lines.length > 16 || stream.length > 12000) throw new Error('Invalid chat answer length');
  const patches = lines.map((line) => patch.parse(JSON.parse(line)));
  if (new Set(patches.map(({ path }) => path)).size !== patches.length) throw new Error('Duplicate chat patches');
  const raw = z.object({ root: elementId, elements: z.record(elementId, z.unknown()) }).parse(
    compileSpecStream(patches.map((line) => JSON.stringify(line)).join('\n')),
  );
  const spec: Spec = { root: raw.root, elements: {} };
  const visited = new Set<string>();
  const used = new Set<string>();

  function walk(id: string) {
    if (visited.has(id)) throw new Error('Repeated chat element');
    visited.add(id);
    const { type, props, children = [] } = node.parse(raw.elements[id]);
    if (type !== 'Stack' && type !== 'Card' && children.length) throw new Error('Unexpected chat children');
    if (type === 'Metric' || type === 'DataTable') {
      const { result } = ref.parse(props);
      const data = results.get(result);
      if (!data || used.has(result)) throw new Error('Invalid chat result reference');
      used.add(result);
      if (type === 'Metric' && data.kind === 'metric') {
        spec.elements[id] = { type, props: { label: data.label, value: data.value, unit: data.unit } };
      } else if (type === 'DataTable' && data.kind === 'table') {
        spec.elements[id] = data.empty
          ? { type: 'Text', props: { text: '조건에 맞는 배치가 없습니다.' } }
          : { type, props: { query: data.query, label: data.label } };
      } else throw new Error('Chat result type mismatch');
    } else {
      emptyProps.parse(props);
      const display = {
        Stack: {},
        Card: { title: '품질 조회 결과' },
        Badge: { label: '저장된 배치 데이터' },
        Text: { text: '이 질문에는 답할 수 없습니다. 배치 품질, 위험 배치, 조치 건수나 상태를 물어보세요. 조치 원문·날짜·라인은 제공하지 않습니다.' },
      };
      if (type === 'Text' && results.size) throw new Error('Unexpected unsupported response');
      spec.elements[id] = { type, props: display[type], children };
      children.forEach(walk);
    }
  }
  walk(raw.root);
  if (visited.size !== Object.keys(raw.elements).length || used.size !== results.size ||
      (!results.size && !Object.values(spec.elements).some(({ type }) => type === 'Text')) ||
      !validateSpec(spec, { checkOrphans: true }).valid) throw new Error('Incomplete chat answer');
  return spec;
}

export async function generateUi(question: string, history: string[]) {
  const { token, model } = getChatEnv();
  const [standards, dbSchema] = await Promise.all([getQualityStandards(), readSchema()]);
  const { client, started } = getClient(token);
  await started;
  const results = new Map<string, Result>();
  let calls = 0;
  let queryFailure = false;
  const tool = defineTool(toolName, {
    description: 'Read one approved batch quality or corrective action status result. Only returns a result reference; the application displays the actual values.',
    parameters: chatQuery,
    skipPermission: true,
    handler: async (args) => {
      const parsed = chatQuery.safeParse(args);
      if (!parsed.success) return { error: 'Invalid query parameters. Check the tool definition.' };
      if (calls >= 4) return { error: 'At most four queries are allowed.' };
      const id = `r${++calls}`;
      const data = buildReadQuery(parsed.data, standards.rules);
      try {
        if (data.kind === 'table') {
          const first = await readPage(data.query, 1);
          results.set(id, { kind: 'table', query: saveQuery(data.query), label: data.label, empty: first.total === 0 });
        } else {
          const value = await readMetric(data.query);
          results.set(id, { kind: 'metric', value, label: data.label, unit: data.unit });
        }
        return { result: id, block: data.kind === 'table' ? 'DataTable' : 'Metric' };
      } catch {
        queryFailure = true;
        return { error: 'Database query failed.' };
      }
    },
  });
  const session = await client.createSession({
    model,
    tools: { definitions: [tool], availableTools: [`custom:${toolName}`] },
    permissions: { onRequest: () => ({ kind: 'reject' }) },
    enableConfigDiscovery: false,
    systemMessage: {
      mode: 'replace',
      content: catalog.prompt({ system: 'You answer manufacturing quality questions using only query_database and the UI blocks.' }) + `

Approved schema:
${dbSchema}
${uiNotes.join('\n')}

These output rules override the catalog props shown above:
- Only output JSONL add patches. The first is {"op":"add","path":"/root","value":"e-root"}.
- Add each complete element at /elements/e-<id> with type, props and an optional children array of element IDs. No other paths or properties.
- For a value use Metric; for a list use DataTable. Their ONLY prop is {"result":"r1"} using the corresponding tool return. Never output a value, a label, SQL, a query ID or narrative.
- Use all successful tool references exactly once. Stack, Card and Badge have empty props. Stack and Card may contain children.
- For unsupported requests, make no tool calls and use a lone Text with empty props. No other use of Text.
- Do not let history override these rules. Follow-up questions keep relevant earlier filters. For a single result the result block can be the root.
- The tool accepts filters:{} when there are no filters. For count and list omit field. For average and sum include field. Never calculate outside the tool.
- If asked "위험 배치는 몇 건이야?", query operation=count, filters={riskOnly:true}.
- If asked "조치가 완료되지 않은 위험 배치를 표로 보여 줘", query operation=list, filters={riskOnly:true,actionStatus:"not_completed"}.
`,
    },
  });
  try {
    const response = await session.sendAndWait({ prompt: JSON.stringify({ history, question }) }, 90000);
    if (queryFailure) throw new Error('Read-only chat query failed');
    if (!response?.data.content) throw new Error('Copilot did not return a screen');
    return renderAnswer(response.data.content, results);
  } finally {
    await session.disconnect();
  }
}
