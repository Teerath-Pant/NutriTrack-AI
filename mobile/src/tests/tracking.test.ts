import { addFood, confirmDay } from '@/database/day';
import { migrate } from '@/database/migrations';
import { getProfile, updateProfile } from '@/database/repository';
import {
  addActivity,
  getDayEnergy,
  getRange,
  getWeights,
  listActivities,
  logWeight,
  setDayType,
} from '@/database/tracking';

import { memoryDb } from './memory-db';

const THU = '2026-12-24';
const SUN = '2026-12-27';

async function setup() {
  const db = memoryDb();
  await migrate(db);
  return db;
}

test('Sunday is a rest day unless changed, and changing it leaves food alone', async () => {
  const db = await setup();
  await confirmDay(db, THU);
  expect((await getDayEnergy(db, SUN)).dayType).toBe('rest');
  const before = await getDayEnergy(db, THU);
  expect(before).toMatchObject({ dayType: 'gym', burned: 2750, intake: 1986, balance: 764 });

  await setDayType(db, THU, 'rest');
  const after = await getDayEnergy(db, THU);
  expect(after).toMatchObject({ burned: 2500, intake: 1986, balance: 514 });
});

test('a day with nothing eaten has no balance', async () => {
  const db = await setup();
  expect((await getDayEnergy(db, THU)).balance).toBeNull();
});

test('weights and activities are stored, and imports are not duplicated', async () => {
  const db = await setup();
  await logWeight(db, { date: THU, weightKg: 83.5, notes: '' });
  await logWeight(db, { date: THU, weightKg: 83.2, notes: 'morning' });
  expect(await getWeights(db)).toEqual([expect.objectContaining({ date: THU, weightKg: 83.2 })]);

  const run = {
    date: THU, type: 'running', durationMinutes: 20, distanceKm: 2, steps: null,
    intensity: 'moderate', calories: null, externalId: 'hc-1',
  };
  await addActivity(db, run);
  await addActivity(db, run);
  expect(await listActivities(db, THU)).toHaveLength(1);
});

test('range lists each day, with intake only where food was logged', async () => {
  const db = await setup();
  await confirmDay(db, THU);
  await addFood(db, '2026-12-22', {
    foodId: 1, quantity: 4, unit: 'piece', mealType: 'breakfast', requestId: 'x',
  });
  const days = await getRange(db, '2026-12-22', THU);
  expect(days.map((d) => d.intake)).toEqual([288, null, 1986]);
});

test('profile edits are saved', async () => {
  const db = await setup();
  await updateProfile(db, { calorieTarget: 1900, expenditureMode: 'component' });
  expect(await getProfile(db)).toMatchObject({ calorieTarget: 1900, expenditureMode: 'component' });
});
