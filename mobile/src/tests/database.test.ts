import { migrate } from '@/database/migrations';
import { getActivePlan, getProfile } from '@/database/repository';
import { sumNutrition } from '@/features/nutrition/calc';

import { memoryDb } from './memory-db';

test('seeded diet totals match the spec', async () => {
  const db = memoryDb();
  await migrate(db);
  const items = await getActivePlan(db);
  const total = sumNutrition(items.map((item) => item.nutrition));

  expect(items).toHaveLength(10);
  expect(total.calories).toBe(1986);
  expect(total.protein).toBe(133.4);
  expect(total.carbs).toBe(201);
  expect(total.fat).toBe(72);
});

test('seeded profile', async () => {
  const db = memoryDb();
  await migrate(db);
  const profile = await getProfile(db);
  expect(profile.name).toBe('Teerath Pant');
  expect(profile.startingWeightKg).toBe(84);
  expect(profile.calorieTarget).toBe(1986);
});

test('running migrations again does not duplicate data', async () => {
  const db = memoryDb();
  await migrate(db);
  await migrate(db);
  expect(await getActivePlan(db)).toHaveLength(10);
});
