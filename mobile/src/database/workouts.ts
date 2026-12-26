import type { Db } from './types';

export const BODY_PARTS = [
  ['biceps', 'Biceps'],
  ['triceps', 'Triceps'],
  ['chest', 'Chest'],
  ['back', 'Back'],
  ['shoulders', 'Shoulders'],
  ['legs', 'Legs'],
  ['core', 'Core'],
] as const;

export type BodyPart = (typeof BODY_PARTS)[number][0];

export type Exercise = { id: number; bodyPart: BodyPart; name: string };

export type NewSet = {
  exerciseId: number;
  date: string;
  /** 0 for a body-weight exercise. */
  weightKg: number;
  soloReps: number;
  /** Reps done with a spotter's help, after or instead of the solo ones. */
  assistedReps: number;
};

export type WorkoutSet = NewSet & { id: number };

const SELECT_EXERCISE = 'SELECT id, body_part AS bodyPart, name FROM exercises';

export const listExercises = (db: Db, bodyPart: BodyPart) =>
  db.getAllAsync<Exercise>(`${SELECT_EXERCISE} WHERE body_part = ? ORDER BY name`, bodyPart);

export const getExercise = (db: Db, id: number) =>
  db.getFirstAsync<Exercise>(`${SELECT_EXERCISE} WHERE id = ?`, id);

export async function addExercise(db: Db, bodyPart: BodyPart, name: string): Promise<void> {
  const clean = name.trim();
  if (!clean) throw new Error('Give the exercise a name');
  const same = await db.getFirstAsync(
    'SELECT id FROM exercises WHERE body_part = ? AND name = ?', bodyPart, clean);
  if (same) throw new Error(`${clean} is already in the list`);
  await db.runAsync('INSERT INTO exercises (body_part, name) VALUES (?, ?)', bodyPart, clean);
}

export const deleteExercise = (db: Db, id: number) =>
  db.runAsync('DELETE FROM exercises WHERE id = ?', id);

/** Newest day first; within a day, in the order the sets were done. */
export const listSets = (db: Db, exerciseId: number) =>
  db.getAllAsync<WorkoutSet>(
    `SELECT id, exercise_id AS exerciseId, date, weight_kg AS weightKg,
       solo_reps AS soloReps, assisted_reps AS assistedReps
     FROM workout_sets WHERE exercise_id = ? ORDER BY date DESC, id`,
    exerciseId,
  );

export async function addSet(db: Db, set: NewSet): Promise<void> {
  if (!(set.weightKg >= 0)) throw new Error('Weight cannot be below zero');
  if (![set.soloReps, set.assistedReps].every((reps) => Number.isInteger(reps) && reps >= 0)) {
    throw new Error('Reps must be whole numbers');
  }
  if (set.soloReps + set.assistedReps === 0) throw new Error('Enter at least one rep');
  await db.runAsync(
    'INSERT INTO workout_sets (exercise_id, date, weight_kg, solo_reps, assisted_reps) VALUES (?, ?, ?, ?, ?)',
    set.exerciseId, set.date, set.weightKg, set.soloReps, set.assistedReps,
  );
}

export const deleteSet = (db: Db, id: number) =>
  db.runAsync('DELETE FROM workout_sets WHERE id = ?', id);

/** "40 kg × 8 solo + 2 with support" */
export function describeSet({ weightKg, soloReps, assistedReps }: NewSet): string {
  const reps = [
    soloReps ? `${soloReps} solo` : null,
    assistedReps ? `${assistedReps} with support` : null,
  ].filter(Boolean).join(' + ');
  return `${weightKg ? `${weightKg} kg` : 'Body weight'} × ${reps}`;
}

export function records(sets: WorkoutSet[]) {
  const best = (list: WorkoutSet[], ...keys: ((set: WorkoutSet) => number)[]) =>
    [...list].sort((a, b) => {
      for (const key of keys) if (key(a) !== key(b)) return key(b) - key(a);
      return 0;
    })[0] ?? null;

  return {
    maxWeight: best(sets, (s) => s.weightKg, (s) => s.soloReps, (s) => s.assistedReps),
    maxSolo: best(sets.filter((s) => s.soloReps > 0), (s) => s.soloReps, (s) => s.weightKg),
    maxSupport: best(
      sets.filter((s) => s.assistedReps > 0),
      (s) => s.soloReps + s.assistedReps,
      (s) => s.weightKg,
    ),
  };
}

/** Best set of the first training day against the latest one; null until there are two days. */
export function strengthTrend(sets: WorkoutSet[]) {
  const dates = sets.map((set) => set.date).sort();
  const [first, last] = [dates[0], dates[dates.length - 1]];
  if (!first || first === last) return null;
  const from = records(sets.filter((set) => set.date === first)).maxWeight!;
  const to = records(sets.filter((set) => set.date === last)).maxWeight!;
  const change =
    to.weightKg - from.weightKg ||
    to.soloReps - from.soloReps ||
    to.assistedReps - from.assistedReps;
  return {
    days: Math.round((Date.parse(last) - Date.parse(first)) / 86400000),
    from,
    to,
    trend: change > 0 ? ('up' as const) : change < 0 ? ('down' as const) : ('same' as const),
  };
}

export const TREND_LABEL = { up: 'Strength badhi ↑', same: 'Barabar', down: 'Kam hui ↓' } as const;

export const listAllExercises = (db: Db) =>
  db.getAllAsync<Exercise>(`${SELECT_EXERCISE} ORDER BY body_part, name`);
