import { addMyWorkouts } from './my-workouts';
import { seed } from './seed';
import type { Db } from './types';

// Append only. PRAGMA user_version records how many have run on this device.
const MIGRATIONS: ((db: Db) => Promise<void>)[] = [
  async (db) => {
    await db.execAsync(`
      CREATE TABLE user_profiles (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        name TEXT NOT NULL,
        age INTEGER NOT NULL,
        gender TEXT NOT NULL,
        height_cm REAL NOT NULL,
        starting_weight_kg REAL NOT NULL,
        target_weight_kg REAL NOT NULL,
        calorie_target REAL NOT NULL,
        protein_target REAL NOT NULL,
        carbs_target REAL NOT NULL,
        fat_target REAL NOT NULL,
        fiber_target REAL NOT NULL,
        gym_day_kcal REAL NOT NULL,
        rest_day_kcal REAL NOT NULL
      );
      CREATE TABLE foods (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        basis_quantity REAL NOT NULL CHECK (basis_quantity > 0),
        basis_unit TEXT NOT NULL,
        calories REAL,
        protein REAL,
        carbs REAL,
        fat REAL,
        fiber REAL,
        source TEXT NOT NULL,
        verification_status TEXT NOT NULL
      );
      CREATE TABLE diet_plans (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 0
      );
      CREATE UNIQUE INDEX one_active_plan ON diet_plans (is_active) WHERE is_active = 1;
      CREATE TABLE diet_plan_items (
        id INTEGER PRIMARY KEY,
        diet_plan_id INTEGER NOT NULL REFERENCES diet_plans (id) ON DELETE CASCADE,
        food_id INTEGER NOT NULL REFERENCES foods (id),
        meal_type TEXT NOT NULL,
        quantity REAL NOT NULL CHECK (quantity > 0),
        unit TEXT NOT NULL,
        scheduled_time TEXT,
        sort_order INTEGER NOT NULL
      );
      CREATE INDEX diet_plan_items_plan ON diet_plan_items (diet_plan_id, sort_order);
    `);
    await seed(db);
  },
  async (db) => {
    await db.execAsync(`
      ALTER TABLE foods ADD COLUMN is_recipe INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE diet_plans ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
      CREATE TABLE food_units (
        food_id INTEGER NOT NULL REFERENCES foods (id) ON DELETE CASCADE,
        unit TEXT NOT NULL,
        amount REAL NOT NULL CHECK (amount > 0),
        PRIMARY KEY (food_id, unit)
      );
      CREATE TABLE recipe_ingredients (
        recipe_id INTEGER NOT NULL REFERENCES foods (id) ON DELETE CASCADE,
        food_id INTEGER NOT NULL REFERENCES foods (id),
        quantity REAL NOT NULL CHECK (quantity > 0),
        unit TEXT NOT NULL
      );
      CREATE TABLE diet_plan_versions (
        id INTEGER PRIMARY KEY,
        diet_plan_id INTEGER NOT NULL REFERENCES diet_plans (id) ON DELETE CASCADE,
        version INTEGER NOT NULL,
        items TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE daily_logs (date TEXT PRIMARY KEY);
      CREATE TABLE daily_food_logs (
        id INTEGER PRIMARY KEY,
        date TEXT NOT NULL REFERENCES daily_logs (date) ON DELETE CASCADE,
        plan_item_id INTEGER,
        food_id INTEGER NOT NULL REFERENCES foods (id),
        meal_type TEXT NOT NULL,
        sort_order INTEGER NOT NULL,
        name TEXT NOT NULL,
        unit TEXT NOT NULL,
        quantity REAL NOT NULL CHECK (quantity > 0),
        planned_quantity REAL,
        basis_quantity REAL NOT NULL CHECK (basis_quantity > 0),
        calories REAL,
        protein REAL,
        carbs REAL,
        fat REAL,
        fiber REAL,
        status TEXT NOT NULL CHECK (status IN ('planned', 'consumed', 'skipped')),
        request_id TEXT UNIQUE
      );
      CREATE INDEX daily_food_logs_date ON daily_food_logs (date);
      CREATE TABLE undo_log (id INTEGER PRIMARY KEY, date TEXT NOT NULL, before TEXT);
      INSERT INTO foods (name, basis_quantity, basis_unit, calories, source, verification_status)
      VALUES ('Chai', 1, 'cup', 85, 'project spec example', 'estimate');
    `);
  },
  async (db) => {
    await db.execAsync(`
      ALTER TABLE user_profiles ADD COLUMN expenditure_mode TEXT NOT NULL DEFAULT 'manual';
      ALTER TABLE user_profiles ADD COLUMN activity_multiplier REAL NOT NULL DEFAULT 1.4;
      CREATE TABLE day_types (date TEXT PRIMARY KEY, day_type TEXT NOT NULL CHECK (day_type IN ('gym', 'rest')));
      CREATE TABLE weight_logs (
        date TEXT PRIMARY KEY,
        weight_kg REAL NOT NULL CHECK (weight_kg > 0),
        recorded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        notes TEXT NOT NULL DEFAULT ''
      );
      CREATE TABLE activity_logs (
        id INTEGER PRIMARY KEY,
        date TEXT NOT NULL,
        type TEXT NOT NULL,
        duration_minutes REAL,
        distance_km REAL,
        steps INTEGER,
        intensity TEXT,
        calories REAL,
        external_id TEXT UNIQUE,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX activity_logs_date ON activity_logs (date);
      CREATE TABLE chat_messages (
        id INTEGER PRIMARY KEY,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        undo_date TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
  },
  async (db) => {
    await db.execAsync('ALTER TABLE foods ADD COLUMN barcode TEXT; CREATE INDEX foods_barcode ON foods (barcode);');
  },
  async (db) => {
    await db.execAsync(`
      CREATE TABLE exercises (
        id INTEGER PRIMARY KEY,
        body_part TEXT NOT NULL,
        name TEXT NOT NULL COLLATE NOCASE,
        UNIQUE (body_part, name)
      );
      CREATE TABLE workout_sets (
        id INTEGER PRIMARY KEY,
        exercise_id INTEGER NOT NULL REFERENCES exercises (id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        weight_kg REAL NOT NULL CHECK (weight_kg >= 0),
        solo_reps INTEGER NOT NULL CHECK (solo_reps >= 0),
        assisted_reps INTEGER NOT NULL CHECK (assisted_reps >= 0),
        CHECK (solo_reps + assisted_reps > 0)
      );
      CREATE INDEX workout_sets_exercise ON workout_sets (exercise_id, date);
    `);
  },
  addMyWorkouts,
];

export async function migrate(db: Db, upTo = MIGRATIONS.length): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');

  for (let version = row?.user_version ?? 0; version < upTo; version++) {
    await db.execAsync('BEGIN');
    try {
      await MIGRATIONS[version](db);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
      await db.execAsync('COMMIT');
    } catch (error) {
      await db.execAsync('ROLLBACK');
      throw error;
    }
  }
}
