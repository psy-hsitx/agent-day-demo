import { defineCatalog } from '@json-render/core';
import { schema } from '@json-render/react/schema';
import { z } from 'zod';

export const blocks = {
  Stack: z.strictObject({}),
  Card: z.strictObject({ title: z.string() }),
  Metric: z.strictObject({ label: z.string(), value: z.string().nullable(), unit: z.string() }),
  Badge: z.strictObject({ label: z.string() }),
  Text: z.strictObject({ text: z.string() }),
  DataTable: z.strictObject({ query: z.string(), label: z.string() }),
};

export const catalog = defineCatalog(schema, {
  components: {
    Stack: { props: blocks.Stack, slots: ['default'], description: 'Vertical group of results' },
    Card: { props: blocks.Card, slots: ['default'], description: 'Titled group of results' },
    Metric: { props: blocks.Metric, description: 'Database number with a unit' },
    Badge: { props: blocks.Badge, description: 'Short category label' },
    Text: { props: blocks.Text, description: 'Short explanation' },
    DataTable: { props: blocks.DataTable, description: 'Server-paginated database result' },
  },
  actions: {},
});
