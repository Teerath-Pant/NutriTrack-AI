import { addDays } from '@/utils/date';

export type WeightPoint = { date: string; weightKg: number };

/** A rough planning figure only; water and glycogen move the scale far more day to day. */
export const KCAL_PER_KG = 7700;

const round1 = (value: number) => Math.round(value * 10) / 10;

export const average = (values: number[]) =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;

/** `points` must be sorted by date, oldest first. */
export function weightStats(points: WeightPoint[], start: number, target: number, today: string) {
  const current = points.at(-1)?.weightKg ?? null;
  const since = (days: number) => points.filter((p) => p.date > addDays(today, -days));
  // Change against the last weigh-in on or before N days ago.
  const change = (days: number) => {
    const before = points.filter((p) => p.date <= addDays(today, -days)).at(-1);
    return before && current !== null ? round1(current - before.weightKg) : null;
  };
  const week = average(since(7).map((p) => p.weightKg));
  const lost = current === null ? null : round1(start - current);
  return {
    current,
    sevenDayAverage: week === null ? null : round1(week),
    lost,
    progressPercent:
      lost === null || start === target
        ? null
        : Math.round(Math.min(Math.max((lost / (start - target)) * 100, 0), 100)),
    weekChange: change(7),
    monthChange: change(30),
  };
}

/** Weeks to reach the target at this average daily deficit; null if it is not moving that way. */
export function weeksToTarget(current: number, target: number, dailyDeficit: number): number | null {
  const toLose = current - target;
  if (toLose <= 0 || dailyDeficit <= 0) return null;
  return Math.ceil((toLose * KCAL_PER_KG) / (dailyDeficit * 7));
}

type DietDay = { date: string; intake: number | null; protein: number | null };

/** How the diet has gone since the first logged day. Today is left out: it is not over yet. */
export function dietProgress(
  days: DietDay[],
  targets: { calorieTarget: number; proteinTarget: number },
  today: string,
) {
  const finished = days.filter((day) => day.date < today);
  const logged = finished.filter((day) => day.intake !== null);
  if (!logged.length) return null;
  const summary = (list: DietDay[]) => ({
    kcal: Math.round(average(list.map((day) => day.intake!))!),
    protein: Math.round(average(list.map((day) => day.protein ?? 0))!),
  });
  return {
    since: logged[0].date,
    totalDays: finished.filter((day) => day.date >= logged[0].date).length,
    loggedDays: logged.length,
    proteinDays: logged.filter((day) => (day.protein ?? 0) >= targets.proteinTarget).length,
    calorieDays: logged.filter((day) => day.intake! <= targets.calorieTarget).length,
    first: summary(logged.slice(0, 7)),
    latest: summary(logged.slice(-7)),
  };
}
