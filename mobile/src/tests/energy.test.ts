import { bmr, expenditure, netActivityKcal } from '@/features/activity/energy';
import { weightStats } from '@/features/progress/stats';

const profile = { weightKg: 84, heightCm: 183, age: 26, gender: 'male' };
const base = {
  profile,
  mode: 'manual' as const,
  dayType: 'gym' as const,
  gymDayKcal: 2750,
  restDayKcal: 2500,
  multiplier: 1.4,
  intakeKcal: 2000,
  activities: [],
};

test('Mifflin-St Jeor', () => {
  expect(bmr(profile)).toBe(1858.75);
  expect(bmr({ ...profile, gender: 'female' })).toBe(1692.75);
});

test('net activity energy excludes resting energy; a typed value wins', () => {
  const run = { type: 'running', durationMinutes: 30, intensity: 'moderate', calories: null };
  expect(netActivityKcal(run, 80)).toBe(320);
  expect(netActivityKcal({ ...run, calories: 250 }, 80)).toBe(250);
  expect(netActivityKcal({ ...run, durationMinutes: null }, 80)).toBe(0);
});

test('manual and multiplier modes ignore logged activities', () => {
  const activities = [{ type: 'running', durationMinutes: 60, intensity: 'high', calories: 900 }];
  expect(expenditure({ ...base, activities })).toBe(2750);
  expect(expenditure({ ...base, activities, dayType: 'rest' })).toBe(2500);
  expect(expenditure({ ...base, activities, mode: 'tdee' })).toBe(2602);
});

test('component mode does not count walking again when steps are logged', () => {
  const steps = { type: 'steps', durationMinutes: null, intensity: null, calories: null, steps: 8000 };
  const walk = { type: 'walking', durationMinutes: 40, intensity: 'moderate', calories: 150 };
  const withSteps = expenditure({ ...base, mode: 'component', activities: [steps] });
  expect(expenditure({ ...base, mode: 'component', activities: [steps, walk] })).toBe(withSteps);
  expect(withSteps).toBeGreaterThan(expenditure({ ...base, mode: 'component' }));
});

test('weight progress and seven day average', () => {
  const stats = weightStats(
    [
      { date: '2026-12-10', weightKg: 84 },
      { date: '2026-12-20', weightKg: 82 },
      { date: '2026-12-24', weightKg: 81 },
    ],
    84,
    78,
    '2026-12-24',
  );
  expect(stats.current).toBe(81);
  expect(stats.sevenDayAverage).toBe(81.5);
  expect(stats.lost).toBe(3);
  expect(stats.progressPercent).toBe(50);
  expect(stats.weekChange).toBe(-3);
});
