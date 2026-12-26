import type { Db } from './types';
import type { BodyPart } from './workouts';

// The owner's training log as given on 2026-12-24. Cable stacks: 1 plate = 6 kg.
const DATE = '2026-12-24';

/** [name, weight in kg, solo reps, assisted reps]. No numbers: the reps were not given. */
type Row = [string] | [string, number, number, number?];

const LOG: Record<BodyPart, Row[]> = {
  back: [
    ['T-bar row'],
    ['Deadlift'],
    ['Lat pulldown', 54, 7],
    ['Seated cable row', 54, 8],
    ['Seated cable row (wide grip)', 54, 8],
    ['Barbell row, reverse grip (each side)', 17.5, 8],
    ['Barbell row, normal grip (each side)', 17.5, 10],
  ],
  chest: [
    ['Flat bench press'],
    ['Incline bench press', 15, 6],
    ['Incline dumbbell press (each)'],
    ['Butterfly'],
    ['Pull over'],
  ],
  biceps: [
    ['Biceps rope', 30, 8],
    ['Zig-zag curl', 18, 10],
    ['Biceps curl (each)', 7.5, 10],
    ['Seated biceps curl (each)', 7.5, 9],
    ['Hammer curl (each)', 10, 4],
    ['Preacher curl', 25.5, 0, 10],
  ],
  triceps: [
    ['Pull over, drop + super set (each)', 12.5, 12],
    ['Rod pushdown', 24, 6],
    ['Reverse pushdown', 18, 12],
    ['Rope pushdown', 18, 10],
  ],
  legs: [
    ['Smith machine squat (with rod)', 110, 8],
    ['Leg press', 200, 10],
    ['Leg extension', 45, 10],
    ['Hamstring curl', 40, 8],
    ['Hip thrust', 40, 12],
  ],
  shoulders: [
    ['Face pull', 36, 10],
    ['Single arm side raise', 6, 10],
    ['Front raise', 6, 8],
    ['Shoulder press (each)', 20, 7],
  ],
  core: [],
};

/** Adds what is missing and leaves anything already entered alone. */
export async function addMyWorkouts(db: Db): Promise<void> {
  for (const [bodyPart, rows] of Object.entries(LOG)) {
    for (const [name, weight, solo, assisted = 0] of rows) {
      const exists = await db.getFirstAsync(
        'SELECT 1 FROM exercises WHERE body_part = ? AND name = ?', bodyPart, name);
      if (exists) continue;
      await db.runAsync('INSERT INTO exercises (body_part, name) VALUES (?, ?)', bodyPart, name);
      if (weight === undefined) continue;
      await db.runAsync(
        `INSERT INTO workout_sets (exercise_id, date, weight_kg, solo_reps, assisted_reps)
         VALUES (last_insert_rowid(), ?, ?, ?, ?)`,
        DATE, weight, solo!, assisted);
    }
  }
  await db.runAsync(
    "INSERT OR IGNORE INTO weight_logs (date, weight_kg, notes) VALUES (?, 83.5, '')", DATE);
}
