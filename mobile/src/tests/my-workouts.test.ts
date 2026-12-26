import { migrate } from '@/database/migrations';
import { addMyWorkouts } from '@/database/my-workouts';
import { listExercises, listSets, records } from '@/database/workouts';

import { memoryDb } from './memory-db';

test('the given training log is loaded once', async () => {
  const db = memoryDb();
  await migrate(db);
  await addMyWorkouts(db);

  const count = async (table: string) =>
    (await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`))!.n;
  expect(await count('exercises')).toBe(31);
  expect(await count('workout_sets')).toBe(25);

  const preacher = (await listExercises(db, 'biceps')).find((e) => e.name === 'Preacher curl')!;
  expect(records(await listSets(db, preacher.id)).maxSupport).toMatchObject({
    weightKg: 25.5, soloReps: 0, assistedReps: 10,
  });
});
