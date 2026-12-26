import { insertPlanned } from './day';
import { getActivePlan, type PlanItem } from './repository';
import type { MealType } from './seed';
import { lastInsertId, transaction } from './transaction';
import type { Db } from './types';

export type Plan = { id: number; name: string; isActive: number; version: number };
export type PlanVersion = { id: number; version: number; createdAt: string };

type StoredItem = {
  id: number;
  food_id: number;
  meal_type: string;
  quantity: number;
  unit: string;
  scheduled_time: string | null;
  sort_order: number;
};

export const listPlans = (db: Db) =>
  db.getAllAsync<Plan>('SELECT id, name, is_active AS isActive, version FROM diet_plans ORDER BY id');

export const listVersions = (db: Db, planId: number) =>
  db.getAllAsync<PlanVersion>(
    `SELECT id, version, created_at AS createdAt FROM diet_plan_versions
     WHERE diet_plan_id = ? ORDER BY id DESC`,
    planId,
  );

const storedItems = (db: Db, planId: number) =>
  db.getAllAsync<StoredItem>(
    `SELECT id, food_id, meal_type, quantity, unit, scheduled_time, sort_order
     FROM diet_plan_items WHERE diet_plan_id = ?`,
    planId,
  );

/**
 * Today's not-yet-eaten items follow the active plan. Eaten and skipped items, and every other
 * day, are history and stay as they were.
 */
async function syncDay(db: Db, today: string): Promise<void> {
  if (!(await db.getFirstAsync('SELECT 1 FROM daily_logs WHERE date = ?', today))) return;
  await db.runAsync(
    "DELETE FROM daily_food_logs WHERE date = ? AND status = 'planned' AND plan_item_id IS NOT NULL",
    today,
  );
  for (const item of await getActivePlan(db)) {
    const handled = await db.getFirstAsync(
      `SELECT 1 FROM daily_food_logs
       WHERE date = ? AND food_id = ? AND meal_type = ? AND plan_item_id IS NOT NULL`,
      today, item.foodId, item.mealType,
    );
    if (!handled) await insertPlanned(db, today, item);
  }
}

/** Saves the current items as a version, applies the change, then refreshes today. */
function editPlan(db: Db, today: string, planId: number, change: () => Promise<void>) {
  return transaction(db, async () => {
    await db.runAsync(
      `INSERT INTO diet_plan_versions (diet_plan_id, version, items)
       SELECT id, version, ? FROM diet_plans WHERE id = ?`,
      JSON.stringify(await storedItems(db, planId)), planId,
    );
    await change();
    await db.runAsync('UPDATE diet_plans SET version = version + 1 WHERE id = ?', planId);
    await syncDay(db, today);
  });
}

async function planOf(db: Db, itemId: number): Promise<number> {
  const row = await db.getFirstAsync<{ planId: number }>(
    'SELECT diet_plan_id AS planId FROM diet_plan_items WHERE id = ?', itemId);
  if (!row) throw new Error('That item is no longer in the plan');
  return row.planId;
}

export async function updateItem(
  db: Db,
  today: string,
  item: PlanItem,
  change: { quantity: number; time?: string | null },
) {
  const planId = await planOf(db, item.id);
  await editPlan(db, today, planId, async () => {
    await db.runAsync('UPDATE diet_plan_items SET quantity = ? WHERE id = ?', change.quantity, item.id);
    // The time belongs to the meal, so it moves all of that meal's items.
    if (change.time !== undefined) {
      await db.runAsync(
        'UPDATE diet_plan_items SET scheduled_time = ? WHERE diet_plan_id = ? AND meal_type = ?',
        change.time, planId, item.mealType);
    }
  });
}

export async function addPlanItem(
  db: Db,
  today: string,
  planId: number,
  item: { foodId: number; quantity: number; unit: string; mealType: MealType },
) {
  await editPlan(db, today, planId, async () => {
    await db.runAsync(
      `INSERT INTO diet_plan_items (diet_plan_id, food_id, meal_type, quantity, unit,
         scheduled_time, sort_order)
       SELECT ?, ?, ?, ?, ?,
         (SELECT scheduled_time FROM diet_plan_items WHERE diet_plan_id = ? AND meal_type = ? LIMIT 1),
         (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM diet_plan_items WHERE diet_plan_id = ?)`,
      planId, item.foodId, item.mealType, item.quantity, item.unit, planId, item.mealType, planId,
    );
  });
}

export async function removeItem(db: Db, today: string, item: PlanItem) {
  await editPlan(db, today, await planOf(db, item.id), async () => {
    await db.runAsync('DELETE FROM diet_plan_items WHERE id = ?', item.id);
  });
}

/** Swaps the item with its neighbour in the same meal. */
export async function moveItem(db: Db, today: string, item: PlanItem, direction: -1 | 1) {
  const planId = await planOf(db, item.id);
  const other = await db.getFirstAsync<{ id: number; sortOrder: number }>(
    `SELECT id, sort_order AS sortOrder FROM diet_plan_items
     WHERE diet_plan_id = ? AND meal_type = ? AND sort_order ${direction < 0 ? '<' : '>'} ?
     ORDER BY sort_order ${direction < 0 ? 'DESC' : 'ASC'} LIMIT 1`,
    planId, item.mealType, item.sortOrder,
  );
  if (!other) return;
  await editPlan(db, today, planId, async () => {
    await db.runAsync('UPDATE diet_plan_items SET sort_order = ? WHERE id = ?', other.sortOrder, item.id);
    await db.runAsync('UPDATE diet_plan_items SET sort_order = ? WHERE id = ?', item.sortOrder, other.id);
  });
}

async function insertStored(db: Db, planId: number, item: StoredItem, id: number | null) {
  await db.runAsync(
    `INSERT INTO diet_plan_items (id, diet_plan_id, food_id, meal_type, quantity, unit,
       scheduled_time, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    id, planId, item.food_id, item.meal_type, item.quantity, item.unit,
    item.scheduled_time, item.sort_order,
  );
}

export async function restoreVersion(db: Db, today: string, planId: number, versionId: number) {
  const row = await db.getFirstAsync<{ items: string }>(
    'SELECT items FROM diet_plan_versions WHERE id = ? AND diet_plan_id = ?', versionId, planId);
  if (!row) throw new Error('Version not found');
  await editPlan(db, today, planId, async () => {
    await db.runAsync('DELETE FROM diet_plan_items WHERE diet_plan_id = ?', planId);
    for (const item of JSON.parse(row.items) as StoredItem[]) {
      await insertStored(db, planId, item, item.id);
    }
  });
}

export function duplicatePlan(db: Db, planId: number, name: string): Promise<number> {
  return transaction(db, async () => {
    await db.runAsync('INSERT INTO diet_plans (name, is_active) VALUES (?, 0)', name.trim());
    const copy = await lastInsertId(db);
    for (const item of await storedItems(db, planId)) await insertStored(db, copy, item, null);
    return copy;
  });
}

export function activatePlan(db: Db, today: string, planId: number) {
  return transaction(db, async () => {
    await db.runAsync('UPDATE diet_plans SET is_active = 0 WHERE id <> ?', planId);
    await db.runAsync('UPDATE diet_plans SET is_active = 1 WHERE id = ?', planId);
    await syncDay(db, today);
  });
}
