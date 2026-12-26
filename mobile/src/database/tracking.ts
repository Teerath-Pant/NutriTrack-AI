import { expenditure, type DayType } from '@/features/activity/energy';
import { addDays } from '@/utils/date';

import { getDay, summarizeDay } from './day';
import { getProfile, type Profile } from './repository';
import type { Db } from './types';

export type Weight = { date: string; weightKg: number; notes: string };

export type NewActivity = {
  date: string;
  type: string;
  durationMinutes: number | null;
  distanceKm: number | null;
  steps: number | null;
  intensity: string | null;
  calories: number | null;
  externalId?: string | null;
};

export type Activity = NewActivity & { id: number };

/** One weight per day; logging again replaces it. */
export const logWeight = (db: Db, weight: Weight) =>
  db.runAsync(
    `INSERT INTO weight_logs (date, weight_kg, notes) VALUES (?, ?, ?)
     ON CONFLICT (date) DO UPDATE SET weight_kg = excluded.weight_kg, notes = excluded.notes`,
    weight.date, weight.weightKg, weight.notes,
  );

export const getWeights = (db: Db) =>
  db.getAllAsync<Weight>('SELECT date, weight_kg AS weightKg, notes FROM weight_logs ORDER BY date');

export const deleteWeight = (db: Db, date: string) =>
  db.runAsync('DELETE FROM weight_logs WHERE date = ?', date);

const SELECT_ACTIVITY = `SELECT id, date, type, duration_minutes AS durationMinutes,
  distance_km AS distanceKm, steps, intensity, calories, external_id AS externalId
  FROM activity_logs`;

export const listActivities = (db: Db, date: string) =>
  db.getAllAsync<Activity>(`${SELECT_ACTIVITY} WHERE date = ? ORDER BY id`, date);

/** An imported record with a known external id is ignored the second time. */
export const addActivity = (db: Db, a: NewActivity) =>
  db.runAsync(
    `INSERT INTO activity_logs (date, type, duration_minutes, distance_km, steps, intensity,
       calories, external_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (external_id) DO NOTHING`,
    a.date, a.type, a.durationMinutes, a.distanceKm, a.steps, a.intensity, a.calories,
    a.externalId ?? null,
  );

export const deleteActivity = (db: Db, id: number) =>
  db.runAsync('DELETE FROM activity_logs WHERE id = ?', id);

/** Six gym days a week: Sunday is assumed to be the rest day until changed. */
export async function getDayType(db: Db, date: string): Promise<DayType> {
  const row = await db.getFirstAsync<{ dayType: DayType }>(
    'SELECT day_type AS dayType FROM day_types WHERE date = ?', date);
  return row?.dayType ?? (new Date(`${date}T00:00:00Z`).getUTCDay() === 0 ? 'rest' : 'gym');
}

export const setDayType = (db: Db, date: string, dayType: DayType) =>
  db.runAsync(
    `INSERT INTO day_types (date, day_type) VALUES (?, ?)
     ON CONFLICT (date) DO UPDATE SET day_type = excluded.day_type`,
    date, dayType,
  );

export type DayEnergy = {
  date: string;
  dayType: DayType;
  burned: number;
  /** null when nothing has been marked eaten: unknown is not the same as zero. */
  intake: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  balance: number | null;
};

async function weightOn(db: Db, date: string, profile: Profile): Promise<number> {
  const row = await db.getFirstAsync<{ weightKg: number }>(
    'SELECT weight_kg AS weightKg FROM weight_logs WHERE date <= ? ORDER BY date DESC LIMIT 1', date);
  return row?.weightKg ?? profile.startingWeightKg;
}

export async function getDayEnergy(db: Db, date: string, known?: Profile): Promise<DayEnergy> {
  const profile = known ?? (await getProfile(db));
  const entries = await getDay(db, date);
  const eaten = entries.some((entry) => entry.status === 'consumed');
  const { consumed } = summarizeDay(entries);
  const dayType = await getDayType(db, date);
  const intake = eaten ? (consumed.calories ?? 0) : null;
  const burned = expenditure({
    profile: { ...profile, weightKg: await weightOn(db, date, profile) },
    mode: profile.expenditureMode,
    dayType,
    gymDayKcal: profile.gymDayKcal,
    restDayKcal: profile.restDayKcal,
    multiplier: profile.activityMultiplier,
    intakeKcal: intake ?? 0,
    activities: await listActivities(db, date),
  });
  return {
    date,
    dayType,
    burned,
    intake,
    protein: eaten ? consumed.protein : null,
    carbs: eaten ? consumed.carbs : null,
    fat: eaten ? consumed.fat : null,
    balance: intake === null ? null : Math.round(burned - intake),
  };
}

export async function getRange(db: Db, from: string, to: string): Promise<DayEnergy[]> {
  const profile = await getProfile(db);
  const days: DayEnergy[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    days.push(await getDayEnergy(db, date, profile));
  }
  return days;
}
