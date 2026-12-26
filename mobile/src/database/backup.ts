import { scaleNutrition } from '@/features/nutrition/calc';

import { seed } from './seed';
import { transaction } from './transaction';
import type { Db } from './types';

// Parents before children, so foreign keys hold while restoring. undo_log is not worth keeping.
const TABLES = [
  'user_profiles', 'foods', 'food_units', 'recipe_ingredients', 'diet_plans', 'diet_plan_items',
  'diet_plan_versions', 'daily_logs', 'daily_food_logs', 'day_types', 'weight_logs',
  'activity_logs', 'chat_messages', 'exercises', 'workout_sets',
];

type Row = Record<string, string | number | null>;

export async function exportData(db: Db): Promise<string> {
  const tables: Record<string, Row[]> = {};
  for (const table of TABLES) tables[table] = await db.getAllAsync<Row>(`SELECT * FROM ${table}`);
  return JSON.stringify({ app: 'nutritrack', format: 1, exportedAt: new Date().toISOString(), tables });
}

async function clear(db: Db): Promise<void> {
  for (const table of [...TABLES, 'undo_log'].reverse()) await db.runAsync(`DELETE FROM ${table}`);
}

/** Replaces everything with the backup, or changes nothing if the file is not valid. */
export async function importData(db: Db, json: string): Promise<void> {
  const backup = JSON.parse(json) as { app?: string; format?: number; tables?: Record<string, Row[]> };
  if (backup.app !== 'nutritrack' || backup.format !== 1 || !backup.tables?.user_profiles?.length) {
    throw new Error('This file is not a NutriTrack backup');
  }
  await transaction(db, async () => {
    await clear(db);
    for (const table of TABLES) {
      const known = (await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`)).map((c) => c.name);
      for (const row of backup.tables![table] ?? []) {
        const columns = Object.keys(row);
        if (columns.some((column) => !known.includes(column))) {
          throw new Error(`The backup has an unknown field in ${table}`);
        }
        await db.runAsync(
          `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
          ...Object.values(row),
        );
      }
    }
  });
}

/** Back to a first-run state: the seeded profile, plan and foods, and no history. */
export async function wipeData(db: Db): Promise<void> {
  await transaction(db, async () => {
    await clear(db);
    await seed(db);
    await db.runAsync(
      `INSERT INTO foods (name, basis_quantity, basis_unit, calories, source, verification_status)
       VALUES ('Chai', 1, 'cup', 85, 'project spec example', 'estimate')`,
    );
  });
}

const cell = (value: unknown) => {
  const text = value === null || value === undefined ? '' : String(value);
  // A leading =, +, - or @ would be run as a formula by spreadsheet apps.
  const safe = /^[=+\-@]/.test(text) && Number.isNaN(Number(text)) ? `'${text}` : text;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export async function foodLogCsv(db: Db): Promise<string> {
  const rows = await db.getAllAsync<Row>(
    `SELECT date, meal_type, name, quantity, unit, status, basis_quantity, calories, protein, carbs, fat, fiber
     FROM daily_food_logs ORDER BY date, sort_order, id`,
  );
  const lines = rows.map((r) => {
    const n = scaleNutrition(
      {
        basisQuantity: r.basis_quantity as number,
        calories: r.calories as number | null,
        protein: r.protein as number | null,
        carbs: r.carbs as number | null,
        fat: r.fat as number | null,
        fiber: r.fiber as number | null,
      },
      r.quantity as number,
    );
    return [r.date, r.meal_type, r.name, r.quantity, r.unit, r.status, n.calories, n.protein, n.carbs, n.fat, n.fiber]
      .map(cell)
      .join(',');
  });
  return ['date,meal,food,quantity,unit,status,calories,protein,carbs,fat,fiber', ...lines].join('\n');
}
