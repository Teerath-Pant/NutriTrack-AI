import { records, strengthTrend, type WorkoutSet } from '@/database/workouts';
import { dietProgress } from '@/features/progress/stats';

const set = (date: string, weightKg: number, soloReps: number, assistedReps = 0): WorkoutSet => ({
  id: 0, exerciseId: 1, date, weightKg, soloReps, assistedReps,
});

test('strength compares the best set of the first day with the latest day', () => {
  expect(strengthTrend([set('2026-12-01', 40, 8), set('2026-12-01', 40, 6)])).toBeNull();
  expect(strengthTrend([set('2026-12-13', 45, 6), set('2026-12-01', 40, 8), set('2026-12-01', 40, 6)])).toMatchObject({
    days: 12, from: { weightKg: 40, soloReps: 8 }, to: { weightKg: 45, soloReps: 6 }, trend: 'up',
  });
  expect(strengthTrend([set('2026-12-01', 40, 8), set('2026-12-08', 40, 10)])?.trend).toBe('up');
  expect(strengthTrend([set('2026-12-01', 40, 8), set('2026-12-08', 40, 8)])?.trend).toBe('same');
  expect(strengthTrend([set('2026-12-01', 40, 8), set('2026-12-08', 35, 12)])?.trend).toBe('down');
  expect(records([]).maxWeight).toBeNull();
});

test('diet progress counts finished, logged days only', () => {
  const day = (date: string, intake: number | null, protein: number | null) => ({ date, intake, protein });
  const result = dietProgress(
    [day('2026-12-01', 2100, 100), day('2026-12-02', null, null), day('2026-12-03', 1900, 135), day('2026-12-04', 400, 20)],
    { calorieTarget: 1986, proteinTarget: 133.4 },
    '2026-12-04',
  );
  expect(result).toEqual({
    since: '2026-12-01', totalDays: 3, loggedDays: 2, proteinDays: 1, calorieDays: 1,
    first: { kcal: 2000, protein: 118 }, latest: { kcal: 2000, protein: 118 },
  });
  expect(dietProgress([], { calorieTarget: 1986, proteinTarget: 133.4 }, '2026-12-04')).toBeNull();
});
