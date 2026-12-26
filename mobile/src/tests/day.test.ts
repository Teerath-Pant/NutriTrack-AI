import {
  addFood,
  confirmDay,
  confirmMeal,
  getDay,
  removeEntry,
  replaceEntry,
  setQuantity,
  setStatus,
  skipMeal,
  summarizeDay,
  undo,
  type Entry,
} from '@/database/day';
import { migrate } from '@/database/migrations';

import { memoryDb } from './memory-db';

const TODAY = '2026-12-24';
const TOMORROW = '2026-12-25';

async function setup() {
  const db = memoryDb();
  await migrate(db);
  return db;
}

const find = (entries: Entry[], name: string) => entries.find((e) => e.name.startsWith(name))!;

const totals = async (db: Awaited<ReturnType<typeof setup>>, date = TODAY) =>
  summarizeDay(await getDay(db, date));

async function chaiId(db: Awaited<ReturnType<typeof setup>>) {
  return (await db.getFirstAsync<{ id: number }>("SELECT id FROM foods WHERE name = 'Chai'"))!.id;
}

const chai = async (db: Awaited<ReturnType<typeof setup>>, requestId: string) => ({
  foodId: await chaiId(db),
  quantity: 1,
  unit: 'cup',
  mealType: 'extra' as const,
  requestId,
});

test('a new day shows the plan as planned and nothing consumed', async () => {
  const db = await setup();
  const { consumed, planned } = await totals(db);
  expect(consumed.calories).toBe(0);
  expect(planned.calories).toBe(1986);
});

test('confirming the regular diet plus one chai gives 2071 kcal', async () => {
  const db = await setup();
  await confirmDay(db, TODAY);
  await addFood(db, TODAY, await chai(db, 'a'));
  expect((await totals(db)).consumed.calories).toBe(2071);
});

test('three rotis instead of two adds exactly one roti', async () => {
  const db = await setup();
  await confirmDay(db, TODAY);
  await setQuantity(db, TODAY, find(await getDay(db, TODAY), 'Roti'), 3);
  const { consumed, planned } = await totals(db);
  expect(consumed.calories).toBe(2096);
  expect(planned.calories).toBe(1986);
});

test('changing one day does not touch the next', async () => {
  const db = await setup();
  await addFood(db, TODAY, await chai(db, 'a'));
  expect(await getDay(db, TOMORROW)).toHaveLength(10);
});

test('retrying the same request does not add twice', async () => {
  const db = await setup();
  await addFood(db, TODAY, await chai(db, 'same'));
  await addFood(db, TODAY, await chai(db, 'same'));
  expect((await totals(db)).consumed.calories).toBe(85);
});

test('logged nutrition survives later edits to the food', async () => {
  const db = await setup();
  await confirmDay(db, TODAY);
  await db.execAsync('UPDATE foods SET calories = 999');
  expect((await totals(db)).consumed.calories).toBe(1986);
});

test('skip, remove and replace', async () => {
  const db = await setup();
  await confirmDay(db, TODAY);
  await skipMeal(db, TODAY, 'lunch');
  expect((await totals(db)).consumed.calories).toBe(1986 - 1090);

  await removeEntry(db, TODAY, find(await getDay(db, TODAY), 'Whole eggs'));
  expect((await totals(db)).consumed.calories).toBe(1986 - 1090 - 288);

  await replaceEntry(db, TODAY, find(await getDay(db, TODAY), 'Sabzi'), await chai(db, 'r'));
  expect((await totals(db)).consumed.calories).toBe(1986 - 1090 - 288 - 80 + 85);
  expect((await totals(db)).planned.calories).toBe(1986);
});

test('undo reverses one step at a time, back to an untouched day', async () => {
  const db = await setup();
  await setStatus(db, TODAY, find(await getDay(db, TODAY), 'Whole eggs'), 'consumed');
  await addFood(db, TODAY, await chai(db, 'a'));

  expect(await undo(db, TODAY)).toBe(true);
  expect((await totals(db)).consumed.calories).toBe(288);
  expect(await undo(db, TODAY)).toBe(true);
  expect((await totals(db)).consumed.calories).toBe(0);
  expect((await getDay(db, TODAY)).every((e) => e.id === null)).toBe(true);
  expect(await undo(db, TODAY)).toBe(false);
});

test('ticking a whole meal eats its planned items only, in one undoable step', async () => {
  const db = await setup();
  const breakfast = (await getDay(db, TODAY)).filter((e) => e.mealType === 'breakfast');
  await setStatus(db, TODAY, breakfast[0], 'skipped');
  await confirmMeal(db, TODAY, 'breakfast');

  const after = await getDay(db, TODAY);
  const statuses = after.filter((e) => e.mealType === 'breakfast').map((e) => e.status);
  expect(statuses.filter((s) => s === 'skipped')).toHaveLength(1);
  expect(statuses.filter((s) => s === 'consumed')).toHaveLength(breakfast.length - 1);
  expect(after.filter((e) => e.mealType !== 'breakfast').every((e) => e.status === 'planned')).toBe(true);

  await undo(db, TODAY);
  expect((await totals(db)).consumed.calories).toBe(0);
});
