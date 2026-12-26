import { scaleNutrition, type FoodBasis, type Nutrition } from '@/features/nutrition/calc';
import { inBasisUnits } from '@/features/nutrition/units';

import type { ExpenditureMode } from '@/features/activity/energy';

import { loadConversions } from './foods';
import type { MealType } from './seed';
import type { Db } from './types';

export type Profile = {
  name: string;
  startingWeightKg: number;
  targetWeightKg: number;
  calorieTarget: number;
  proteinTarget: number;
  carbsTarget: number;
  fatTarget: number;
  fiberTarget: number;
  gymDayKcal: number;
  restDayKcal: number;
  heightCm: number;
  age: number;
  gender: string;
  expenditureMode: ExpenditureMode;
  activityMultiplier: number;
};

const PROFILE_COLUMNS: Record<keyof Profile, string> = {
  name: 'name',
  age: 'age',
  gender: 'gender',
  heightCm: 'height_cm',
  startingWeightKg: 'starting_weight_kg',
  targetWeightKg: 'target_weight_kg',
  calorieTarget: 'calorie_target',
  proteinTarget: 'protein_target',
  carbsTarget: 'carbs_target',
  fatTarget: 'fat_target',
  fiberTarget: 'fiber_target',
  gymDayKcal: 'gym_day_kcal',
  restDayKcal: 'rest_day_kcal',
  expenditureMode: 'expenditure_mode',
  activityMultiplier: 'activity_multiplier',
};

export type PlanItem = {
  id: number;
  foodId: number;
  sortOrder: number;
  mealType: MealType;
  name: string;
  quantity: number;
  unit: string;
  scheduledTime: string | null;
  verificationStatus: string;
  /** The food's basis expressed in this item's unit, with its nutrients. */
  basis: FoodBasis;
  nutrition: Nutrition;
};

export const MEAL_ORDER = `CASE meal_type WHEN 'breakfast' THEN 1 WHEN 'lunch' THEN 2
  WHEN 'snack' THEN 3 WHEN 'dinner' THEN 4 WHEN 'extra' THEN 5 ELSE 6 END`;

type PlanRow = Omit<PlanItem, 'nutrition' | 'basis'> & FoodBasis & { basisUnit: string };

export async function getPlanItems(db: Db, planId: number): Promise<PlanItem[]> {
  const rows = await db.getAllAsync<PlanRow>(
    `SELECT i.id, i.food_id AS foodId, i.sort_order AS sortOrder, i.meal_type AS mealType, f.name,
       i.quantity, i.unit, i.scheduled_time AS scheduledTime,
       f.verification_status AS verificationStatus, f.basis_unit AS basisUnit,
       f.basis_quantity AS basisQuantity, f.calories, f.protein, f.carbs, f.fat, f.fiber
     FROM diet_plan_items i JOIN foods f ON f.id = i.food_id
     WHERE i.diet_plan_id = ?
     ORDER BY ${MEAL_ORDER}, i.sort_order`,
    planId,
  );
  const conversions = await loadConversions(db);

  return rows.map((row) => {
    const { basisQuantity, basisUnit, calories, protein, carbs, fat, fiber, ...item } = row;
    const inUnit = inBasisUnits(1, row.unit, basisUnit, conversions.get(row.foodId) ?? {});
    const basis = { basisQuantity: basisQuantity / inUnit, calories, protein, carbs, fat, fiber };
    return { ...item, basis, nutrition: scaleNutrition(basis, row.quantity) };
  });
}

export async function getActivePlan(db: Db): Promise<PlanItem[]> {
  const plan = await db.getFirstAsync<{ id: number }>('SELECT id FROM diet_plans WHERE is_active = 1');
  return plan ? getPlanItems(db, plan.id) : [];
}

export async function getProfile(db: Db): Promise<Profile> {
  const columns = Object.entries(PROFILE_COLUMNS).map(([key, column]) => `${column} AS ${key}`);
  const profile = await db.getFirstAsync<Profile>(
    `SELECT ${columns.join(', ')} FROM user_profiles WHERE id = 1`,
  );
  if (!profile) throw new Error('Profile is missing from the database');
  return profile;
}

export async function updateProfile(db: Db, change: Partial<Profile>): Promise<void> {
  const keys = Object.keys(change) as (keyof Profile)[];
  if (keys.length === 0) return;
  await db.runAsync(
    `UPDATE user_profiles SET ${keys.map((key) => `${PROFILE_COLUMNS[key]} = ?`).join(', ')} WHERE id = 1`,
    ...keys.map((key) => change[key]!),
  );
}
