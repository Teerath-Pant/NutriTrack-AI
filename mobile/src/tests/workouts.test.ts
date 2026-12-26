import { exportData, importData, wipeData } from '@/database/backup';
import { migrate } from '@/database/migrations';
import {
  addExercise,
  addSet,
  deleteExercise,
  listExercises,
  listSets,
  records,
} from '@/database/workouts';

import { memoryDb } from './memory-db';

async function setup() {
  const db = memoryDb();
  await migrate(db);
  await db.execAsync('DELETE FROM exercises');
  await addExercise(db, 'chest', '  Bench press ');
  const [bench] = await listExercises(db, 'chest');
  const set = (date: string, weightKg: number, soloReps: number, assistedReps = 0) =>
    addSet(db, { exerciseId: bench.id, date, weightKg, soloReps, assistedReps });
  return { db, bench, set };
}

test('exercises belong to one body part and are not added twice', async () => {
  const { db, bench } = await setup();
  expect(bench.name).toBe('Bench press');
  await expect(addExercise(db, 'chest', 'bench PRESS')).rejects.toThrow('already');
  await expect(addExercise(db, 'chest', '   ')).rejects.toThrow('name');
  expect(await listExercises(db, 'back')).toEqual([]);
});

test('records keep max weight, best solo reps and best reps with support apart', async () => {
  const { db, bench, set } = await setup();
  await set('2026-12-20', 40, 12);
  await set('2026-12-22', 60, 3, 2);
  await set('2026-12-22', 60, 4);
  await set('2026-12-24', 50, 8, 6);

  const best = records(await listSets(db, bench.id));
  expect(best.maxWeight).toMatchObject({ weightKg: 60, soloReps: 4 });
  expect(best.maxSolo).toMatchObject({ weightKg: 40, soloReps: 12 });
  expect(best.maxSupport).toMatchObject({ weightKg: 50, soloReps: 8, assistedReps: 6 });
  expect(records([])).toEqual({ maxWeight: null, maxSolo: null, maxSupport: null });
});

test('a set needs at least one rep, in whole numbers', async () => {
  const { set } = await setup();
  await expect(set('2026-12-24', 40, 0, 0)).rejects.toThrow('rep');
  await expect(set('2026-12-24', 40, 2.5)).rejects.toThrow('whole');
  await expect(set('2026-12-24', -1, 5)).rejects.toThrow('Weight');
});

test('workouts survive backup and restore, and go with a deleted exercise or a wipe', async () => {
  const { db, bench, set } = await setup();
  await set('2026-12-24', 40, 10);
  const file = await exportData(db);

  await deleteExercise(db, bench.id);
  expect(await listSets(db, bench.id)).toEqual([]);
  await importData(db, file);
  expect(await listSets(db, bench.id)).toHaveLength(1);
  await wipeData(db);
  expect(await listExercises(db, 'chest')).toEqual([]);
});
