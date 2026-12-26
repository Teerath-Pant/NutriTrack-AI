import { confirmDay, getDay, setStatus, summarizeDay } from '@/database/day';
import { createFood, createRecipe, searchFoods } from '@/database/foods';
import { migrate } from '@/database/migrations';
import {
  activatePlan,
  addPlanItem,
  duplicatePlan,
  listPlans,
  listVersions,
  moveItem,
  removeItem,
  restoreVersion,
  updateItem,
} from '@/database/plans';
import { getActivePlan } from '@/database/repository';
import { scaleNutrition, sumNutrition } from '@/features/nutrition/calc';
import { inBasisUnits } from '@/features/nutrition/units';

import { memoryDb } from './memory-db';

const TODAY = '2026-12-24';

async function setup() {
  const db = memoryDb();
  await migrate(db);
  return db;
}

const planKcal = async (db: Awaited<ReturnType<typeof setup>>) =>
  sumNutrition((await getActivePlan(db)).map((i) => i.nutrition)).calories;

const planItem = async (db: Awaited<ReturnType<typeof setup>>, name: string) =>
  (await getActivePlan(db)).find((i) => i.name.startsWith(name))!;

test('units convert only when the food defines them', () => {
  expect(inBasisUnits(1.5, 'kg', 'g', {})).toBe(1500);
  expect(inBasisUnits(2, 'cup', 'ml', { cup: 150 })).toBe(300);
  expect(() => inBasisUnits(1, 'cup', 'g', {})).toThrow('cup');
});

test('a phone that has the Phase 1 database upgrades without losing the plan', async () => {
  const db = memoryDb();
  await migrate(db, 1);
  await migrate(db);
  expect(await planKcal(db)).toBe(1986);
  expect(await searchFoods(db, 'chai')).toHaveLength(1);
});

test('editing the plan keeps logged history and updates only what is still planned today', async () => {
  const db = await setup();
  await confirmDay(db, '2026-12-23');
  const day = await getDay(db, TODAY);
  await setStatus(db, TODAY, day.find((e) => e.name === 'Whole eggs')!, 'consumed');

  await updateItem(db, TODAY, await planItem(db, 'Whole eggs'), { quantity: 5 });
  await updateItem(db, TODAY, await planItem(db, 'Roti'), { quantity: 3 });

  expect(await planKcal(db)).toBe(1986 + 72 + 110);
  expect(summarizeDay(await getDay(db, '2026-12-23')).consumed.calories).toBe(1986);
  const today = await getDay(db, TODAY);
  expect(today).toHaveLength(10);
  expect(today.find((e) => e.name === 'Whole eggs')!.quantity).toBe(4);
  expect(today.find((e) => e.name === 'Roti')!.quantity).toBe(3);
});

test('add, reorder and remove plan items, then restore an earlier version', async () => {
  const db = await setup();
  const [chaiFood] = await searchFoods(db, 'chai');
  const planId = (await listPlans(db))[0].id;
  await addPlanItem(db, TODAY, planId, {
    foodId: chaiFood.id,
    quantity: 1,
    unit: 'cup',
    mealType: 'breakfast',
  });
  expect(await planKcal(db)).toBe(2071);

  await moveItem(db, TODAY, await planItem(db, 'Chai'), -1);
  expect((await getActivePlan(db))[0].name).toBe('Chai');

  await removeItem(db, TODAY, await planItem(db, 'Cooking oil'));
  expect(await planKcal(db)).toBe(1831);

  const versions = await listVersions(db, planId);
  await restoreVersion(db, TODAY, planId, versions.at(-1)!.id);
  expect(await planKcal(db)).toBe(1986);
});

test('a duplicated plan can be activated and edited on its own', async () => {
  const db = await setup();
  const first = (await listPlans(db))[0].id;
  const copy = await duplicatePlan(db, first, 'Cut');
  await activatePlan(db, TODAY, copy);
  await removeItem(db, TODAY, await planItem(db, 'Cooking oil'));
  expect(await planKcal(db)).toBe(1746);
  await activatePlan(db, TODAY, first);
  expect(await planKcal(db)).toBe(1986);
});

test('a custom food with an extra unit scales correctly', async () => {
  const db = await setup();
  await createFood(db, {
    name: 'Milk',
    basisQuantity: 100,
    basisUnit: 'ml',
    nutrition: { calories: 60, protein: 3, carbs: 5, fat: 3, fiber: null },
    extraUnit: { unit: 'cup', amount: 200 },
  });
  const [milk] = await searchFoods(db, 'milk');
  expect(milk.units).toEqual(['ml', 'l', 'cup']);
  expect(scaleNutrition(milk, inBasisUnits(1, 'cup', 'ml', milk.conversions)).calories).toBe(120);
});

test('a recipe totals its ingredients; water only changes the weight', async () => {
  const db = await setup();
  const [rice] = await searchFoods(db, 'rice');
  const [dal] = await searchFoods(db, 'dal');
  await createRecipe(db, {
    name: 'Plain khichdi',
    ingredients: [
      { foodId: rice.id, quantity: 100, unit: 'g' },
      { foodId: dal.id, quantity: 25, unit: 'g' },
    ],
    servings: 2,
    cookedWeight: 400,
  });
  const [recipe] = await searchFoods(db, 'khichdi');
  const per = (quantity: number, unit: string) =>
    scaleNutrition(recipe, inBasisUnits(quantity, unit, recipe.basisUnit, recipe.conversions));
  expect(per(1, 'serving').calories).toBe(224);
  expect(per(100, 'g').calories).toBe(112);
});
