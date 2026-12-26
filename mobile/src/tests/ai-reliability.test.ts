import { migrate } from '@/database/migrations';
import { getDay } from '@/database/day';
import { ask, type Response } from '@/features/ai/assistant';
import { send } from '@/features/ai/gemini';

import { memoryDb } from './memory-db';

jest.mock('expo-secure-store', () => ({
  getItemAsync: async (name: string) => (name === 'gemini_key' ? 'test-key' : null),
}));

const said = (text: string): Response => ({ steps: [{ type: 'model_output', content: [{ type: 'text', text }] }] });

test('a busy model hands over to another one, which is then used first', async () => {
  const tried: string[] = [];
  global.fetch = jest.fn(async (_url, options) => {
    const { model } = JSON.parse(String(options!.body));
    tried.push(model);
    return model === 'gemini-3.8-flash'
      ? { ok: false, status: 503, json: async () => ({ error: { message: 'high demand' } }) }
      : { ok: true, status: 200, json: async () => said('ok') };
  }) as unknown as typeof fetch;
  jest.spyOn(console, 'log').mockImplementation(() => {});

  await send({ input: 'a' });
  await send({ input: 'b' });
  expect(tried).toEqual(['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.6-flash']);
});

test('messages that never got an answer are not sent again as new food', async () => {
  const db = memoryDb();
  await migrate(db);
  let sent: { type: string }[] = [];
  await ask({
    db, today: '2026-12-24', text: 'Ek cup chai pi',
    history: [
      { role: 'user', content: 'hello' },
      { role: 'assistant', content: 'hi' },
      { role: 'user', content: 'Ek cup chai pi' },
      { role: 'user', content: 'Ek cup chai pi' },
    ],
    send: async (body) => {
      sent = [...(body as { input: { type: string }[] }).input];
      return said('ok');
    },
  });
  expect(sent.map((s) => s.type)).toEqual(['user_input', 'model_output', 'user_input']);
});

test('a change that was saved is reported even if the answer then fails', async () => {
  const db = memoryDb();
  await migrate(db);
  const chai = (await db.getFirstAsync<{ id: number }>("SELECT id FROM foods WHERE name = 'Chai'"))!;
  let round = 0;
  const reply = await ask({
    db, today: '2026-12-24', text: 'Ek cup chai pi', history: [],
    send: async () => {
      if (round++) throw new Error('busy');
      return {
        steps: [{
          type: 'function_call', id: '1', name: 'add_food',
          arguments: { date: '2026-12-24', foodId: chai.id, quantity: 1, unit: 'cup', meal: 'extra' },
        }],
      };
    },
  });
  expect(reply.changes).toEqual(['2026-12-24']);
  expect(reply.text).toContain('save ho gaya');
  expect((await getDay(db, '2026-12-24')).filter((e) => e.name === 'Chai')).toHaveLength(1);
});
