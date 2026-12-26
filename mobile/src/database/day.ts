import { scaleNutrition, sumNutrition, type FoodBasis } from '@/features/nutrition/calc';

import { basisIn, getFood } from './foods';
import { getActivePlan, MEAL_ORDER, type PlanItem } from './repository';
import type { MealType } from './seed';
import { transaction } from './transaction';
import type { Db } from './types';

export type Status = 'planned' | 'consumed' | 'skipped';

export type Entry = FoodBasis & {
  /** null until something on that day is changed: the day is then still just the plan. */
  id: number | null;
  planItemId: number | null;
  foodId: number;
  mealType: MealType;
  name: string;
  unit: string;
  quantity: number;
  plannedQuantity: number | null;
  status: Status;
};

export type EntryRef = Pick<Entry, 'id' | 'planItemId'>;

export type Addition = {
  foodId: number;
  quantity: number;
  unit: string;
  mealType: MealType;
  requestId: string;
};

const EXTRA_SORT = 100000;

const isLogged = async (db: Db, date: string) =>
  (await db.getFirstAsync('SELECT 1 FROM daily_logs WHERE date = ?', date)) !== null;

export async function getDay(db: Db, date: string): Promise<Entry[]> {
  if (!(await isLogged(db, date))) {
    return (await getActivePlan(db)).map((item) => ({
      ...item.basis,
      id: null,
      planItemId: item.id,
      foodId: item.foodId,
      mealType: item.mealType,
      name: item.name,
      unit: item.unit,
      quantity: item.quantity,
      plannedQuantity: item.quantity,
      status: 'planned',
    }));
  }
  return db.getAllAsync<Entry>(
    `SELECT id, plan_item_id AS planItemId, food_id AS foodId, meal_type AS mealType, name, unit,
       quantity, planned_quantity AS plannedQuantity, status, basis_quantity AS basisQuantity,
       calories, protein, carbs, fat, fiber
     FROM daily_food_logs WHERE date = ? ORDER BY ${MEAL_ORDER}, sort_order, id`,
    date,
  );
}

export function summarizeDay(entries: Entry[]) {
  return {
    consumed: sumNutrition(
      entries.filter((e) => e.status === 'consumed').map((e) => scaleNutrition(e, e.quantity)),
    ),
    planned: sumNutrition(
      entries
        .filter((e) => e.plannedQuantity !== null)
        .map((e) => scaleNutrition(e, e.plannedQuantity!)),
    ),
  };
}

export async function insertPlanned(db: Db, date: string, item: PlanItem): Promise<void> {
  const b = item.basis;
  await db.runAsync(
    `INSERT INTO daily_food_logs (date, plan_item_id, food_id, meal_type, sort_order, name, unit,
       quantity, planned_quantity, basis_quantity, calories, protein, carbs, fat, fiber, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'planned')`,
    date, item.id, item.foodId, item.mealType, item.sortOrder, item.name, item.unit,
    item.quantity, item.quantity, b.basisQuantity, b.calories, b.protein, b.carbs, b.fat, b.fiber,
  );
}

/** Runs a change on one day: copies the plan in first if needed, and remembers how to undo it. */
function changeDay(db: Db, date: string, change: () => Promise<void>): Promise<void> {
  return transaction(db, async () => {
    const logged = await isLogged(db, date);
    const before = logged
      ? JSON.stringify(await db.getAllAsync('SELECT * FROM daily_food_logs WHERE date = ?', date))
      : null;
    if (!logged) {
      await db.runAsync('INSERT INTO daily_logs (date) VALUES (?)', date);
      for (const item of await getActivePlan(db)) await insertPlanned(db, date, item);
    }
    await change();
    await db.runAsync('INSERT INTO undo_log (date, before) VALUES (?, ?)', date, before);
    await db.runAsync(
      'DELETE FROM undo_log WHERE id NOT IN (SELECT id FROM undo_log ORDER BY id DESC LIMIT 30)',
    );
  });
}

async function rowId(db: Db, date: string, ref: EntryRef): Promise<number> {
  const row =
    ref.id !== null
      ? await db.getFirstAsync<{ id: number }>(
          'SELECT id FROM daily_food_logs WHERE id = ? AND date = ?', ref.id, date)
      : await db.getFirstAsync<{ id: number }>(
          'SELECT id FROM daily_food_logs WHERE plan_item_id = ? AND date = ?', ref.planItemId, date);
  if (!row) throw new Error('That item is no longer on this day');
  return row.id;
}

export const setStatus = (db: Db, date: string, ref: EntryRef, status: Status) =>
  changeDay(db, date, async () => {
    await db.runAsync('UPDATE daily_food_logs SET status = ? WHERE id = ?', status, await rowId(db, date, ref));
  });

/** Changing how much you had also records it as eaten. */
export const setQuantity = (db: Db, date: string, ref: EntryRef, quantity: number) =>
  changeDay(db, date, async () => {
    await db.runAsync(
      "UPDATE daily_food_logs SET quantity = ?, status = 'consumed' WHERE id = ?",
      quantity, await rowId(db, date, ref));
  });

export const confirmDay = (db: Db, date: string) =>
  changeDay(db, date, async () => {
    await db.runAsync(
      "UPDATE daily_food_logs SET status = 'consumed' WHERE date = ? AND status = 'planned'", date);
  });

export const confirmMeal = (db: Db, date: string, mealType: MealType) =>
  changeDay(db, date, async () => {
    await db.runAsync(
      "UPDATE daily_food_logs SET status = 'consumed' WHERE date = ? AND meal_type = ? AND status = 'planned'",
      date, mealType);
  });

export const skipMeal = (db: Db, date: string, mealType: MealType) =>
  changeDay(db, date, async () => {
    await db.runAsync(
      "UPDATE daily_food_logs SET status = 'skipped' WHERE date = ? AND meal_type = ?", date, mealType);
  });

async function insertAddition(db: Db, date: string, add: Addition): Promise<void> {
  const food = await getFood(db, add.foodId);
  await db.runAsync(
    `INSERT INTO daily_food_logs (date, food_id, meal_type, sort_order, name, unit, quantity,
       basis_quantity, calories, protein, carbs, fat, fiber, status, request_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'consumed', ?)`,
    date, food.id, add.mealType, EXTRA_SORT, food.name, add.unit, add.quantity,
    basisIn(food, add.unit), food.calories, food.protein, food.carbs, food.fat, food.fiber,
    add.requestId,
  );
}

const alreadyDone = async (db: Db, requestId: string) =>
  (await db.getFirstAsync('SELECT 1 FROM daily_food_logs WHERE request_id = ?', requestId)) !== null;

export async function addFood(db: Db, date: string, add: Addition): Promise<void> {
  if (await alreadyDone(db, add.requestId)) return;
  await changeDay(db, date, () => insertAddition(db, date, add));
}

// Planned food is kept as "skipped" so the day still shows what was planned; extras are deleted.
async function dropRow(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM daily_food_logs WHERE id = ? AND plan_item_id IS NULL', id);
  await db.runAsync("UPDATE daily_food_logs SET status = 'skipped' WHERE id = ?", id);
}

export const removeEntry = (db: Db, date: string, ref: EntryRef) =>
  changeDay(db, date, async () => dropRow(db, await rowId(db, date, ref)));

export async function replaceEntry(db: Db, date: string, ref: EntryRef, add: Addition): Promise<void> {
  if (await alreadyDone(db, add.requestId)) return;
  await changeDay(db, date, async () => {
    await dropRow(db, await rowId(db, date, ref));
    await insertAddition(db, date, add);
  });
}

/** Takes back the latest change to this day. Returns false when there is nothing to take back. */
export function undo(db: Db, date: string): Promise<boolean> {
  return transaction(db, async () => {
    const last = await db.getFirstAsync<{ id: number; before: string | null }>(
      'SELECT id, before FROM undo_log WHERE date = ? ORDER BY id DESC LIMIT 1', date);
    if (!last) return false;

    await db.runAsync('DELETE FROM daily_food_logs WHERE date = ?', date);
    if (last.before === null) {
      await db.runAsync('DELETE FROM daily_logs WHERE date = ?', date);
    } else {
      for (const row of JSON.parse(last.before) as Record<string, string | number | null>[]) {
        const columns = Object.keys(row);
        await db.runAsync(
          `INSERT INTO daily_food_logs (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
          ...Object.values(row));
      }
    }
    await db.runAsync('DELETE FROM undo_log WHERE id = ?', last.id);
    return true;
  });
}
