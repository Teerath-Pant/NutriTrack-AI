import { confirmDay } from '@/database/day';
import { exportData, foodLogCsv, importData, wipeData } from '@/database/backup';
import { migrate } from '@/database/migrations';
import { getProfile } from '@/database/repository';
import { getRange, getWeights, logWeight } from '@/database/tracking';

import { memoryDb } from './memory-db';

async function filled() {
  const db = memoryDb();
  await migrate(db);
  await confirmDay(db, '2026-12-24');
  await logWeight(db, { date: '2026-12-24', weightKg: 83, notes: 'a, "b"' });
  return db;
}

test('a backup restores onto a fresh install', async () => {
  const backup = await exportData(await filled());
  const fresh = memoryDb();
  await migrate(fresh);
  await importData(fresh, backup);
  expect(await getWeights(fresh)).toHaveLength(1);
  expect((await getRange(fresh, '2026-12-24', '2026-12-24'))[0].intake).toBe(1986);
});

test('a broken or foreign file changes nothing', async () => {
  const db = await filled();
  await expect(importData(db, '{"hello":1}')).rejects.toThrow('not a NutriTrack backup');
  const broken = JSON.parse(await exportData(db));
  broken.tables.weight_logs[0].weight_kg = -5;
  await expect(importData(db, JSON.stringify(broken))).rejects.toThrow();
  expect(await getWeights(db)).toHaveLength(1);
});

test('column names from a file are never trusted', async () => {
  const db = await filled();
  const evil = JSON.parse(await exportData(db));
  evil.tables.weight_logs = [{ 'date) VALUES (1); DROP TABLE foods; --': 1 }];
  await expect(importData(db, JSON.stringify(evil))).rejects.toThrow();
  expect(await getProfile(db)).toBeTruthy();
});

test('csv quotes commas and lists food by day', async () => {
  const csv = await foodLogCsv(await filled());
  expect(csv.split('\n')[0]).toBe('date,meal,food,quantity,unit,status,calories,protein,carbs,fat,fiber');
  expect(csv).toContain('2026-12-24,breakfast,Whole eggs,4,piece,consumed,288,25');
});

test('wiping returns the app to its starting state', async () => {
  const db = await filled();
  await wipeData(db);
  expect(await getWeights(db)).toHaveLength(0);
  expect((await getProfile(db)).calorieTarget).toBe(1986);
});
