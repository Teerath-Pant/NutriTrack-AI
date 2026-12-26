import { confirmDay, getDay, summarizeDay, undo } from '@/database/day';
import { migrate } from '@/database/migrations';
import { getActivePlan } from '@/database/repository';
import { applyPending, runTool, type ToolContext } from '@/features/ai/tools';
import { ask } from '@/features/ai/assistant';

import { memoryDb } from './memory-db';

const TODAY = '2026-12-24';

async function setup() {
  const db = memoryDb();
  await migrate(db);
  const context: ToolContext = { db, today: TODAY, requestId: 'turn-1', changes: [], pending: [] };
  return { db, context };
}

const kcal = async (db: ReturnType<typeof memoryDb>) =>
  summarizeDay(await getDay(db, TODAY)).consumed.calories;

test('adds food once even if the same call is replayed', async () => {
  const { db, context } = await setup();
  const [chai] = (await runTool(context, 'search_food', { query: 'chai' }, 'c0')) as { foodId: number }[];
  const args = { date: TODAY, foodId: chai.foodId, quantity: 1, unit: 'cup', meal: 'extra' };
  await runTool(context, 'add_food', args, 'c1');
  await runTool(context, 'add_food', args, 'c1');
  expect(await kcal(db)).toBe(85);
  expect(context.changes).toEqual([TODAY]);
});

test('hypothetical and information calls change nothing', async () => {
  const { db, context } = await setup();
  const result = await runTool(context, 'calculate', { items: [{ foodId: 1, quantity: 2, unit: 'piece' }] }, 'c');
  expect(result).toMatchObject({ total: { calories: 144 } });
  await runTool(context, 'get_day', { date: TODAY }, 'd');
  expect((await getDay(db, TODAY)).every((e) => e.id === null)).toBe(true);
});

test('permanent diet changes wait for confirmation', async () => {
  const { db, context } = await setup();
  const eggs = (await getActivePlan(db))[0];
  await runTool(context, 'propose_plan_quantity', { planItemId: eggs.id, quantity: 5 }, 'c');
  expect((await getActivePlan(db))[0].quantity).toBe(4);
  await applyPending(db, TODAY, context.pending[0]);
  expect((await getActivePlan(db))[0].quantity).toBe(5);
});

test('bad input is reported back and nothing is written', async () => {
  const { db, context } = await setup();
  await confirmDay(db, TODAY);
  for (const [name, args] of [
    ['add_food', { date: 'tomorrow', foodId: 1, quantity: 1, unit: 'piece', meal: 'extra' }],
    ['add_food', { date: TODAY, foodId: 1, quantity: -3, unit: 'piece', meal: 'extra' }],
    ['log_weight', { date: TODAY, weightKg: 'heavy' }],
    ['drop_tables', {}],
  ] as const) {
    await expect(runTool(context, name, args, 'x')).rejects.toThrow();
  }
  expect(await kcal(db)).toBe(1986);
});

test('the tool loop returns results to the model and reports what changed', async () => {
  const { db } = await setup();
  const bodies: any[] = [];
  const replies = [
    { status: 'requires_action', steps: [{ type: 'function_call', id: 'a', name: 'confirm_day', arguments: { date: TODAY } }] },
    { status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'text', text: 'Ho gaya.' }] }] },
  ];
  const send = async (body: object) => {
    bodies.push(JSON.parse(JSON.stringify(body)));
    return replies[bodies.length - 1];
  };
  const reply = await ask({ db, today: TODAY, history: [], text: 'sab kha liya', send });

  expect(reply).toMatchObject({ text: 'Ho gaya.', changes: [TODAY] });
  expect(bodies[1].input.at(-1)).toMatchObject({ type: 'function_result', call_id: 'a', name: 'confirm_day' });
  expect(bodies[0]).toMatchObject({ store: false });
  expect(await undo(db, TODAY)).toBe(true);
  expect(await kcal(db)).toBe(0);
});

test('the tool loop stops after a fixed number of rounds', async () => {
  const { db } = await setup();
  let calls = 0;
  const send = async () => {
    calls++;
    return { steps: [{ type: 'function_call', id: `${calls}`, name: 'get_day', arguments: { date: TODAY } }] };
  };
  await expect(ask({ db, today: TODAY, history: [], text: 'loop', send })).rejects.toThrow('too many');
  expect(calls).toBeLessThanOrEqual(8);
});
