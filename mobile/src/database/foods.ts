import { scaleNutrition, sumNutrition, type FoodBasis, type Nutrition } from '@/features/nutrition/calc';
import { inBasisUnits, unitsFor, type Conversions } from '@/features/nutrition/units';

import { lastInsertId, transaction } from './transaction';
import type { Db } from './types';

export type Food = FoodBasis & {
  id: number;
  name: string;
  basisUnit: string;
  isRecipe: number;
  verificationStatus: string;
  conversions: Conversions;
  units: string[];
};

const SELECT_FOOD = `SELECT id, name, basis_quantity AS basisQuantity, basis_unit AS basisUnit,
  calories, protein, carbs, fat, fiber, is_recipe AS isRecipe,
  verification_status AS verificationStatus FROM foods`;

export async function loadConversions(db: Db): Promise<Map<number, Conversions>> {
  const rows = await db.getAllAsync<{ foodId: number; unit: string; amount: number }>(
    'SELECT food_id AS foodId, unit, amount FROM food_units',
  );
  const byFood = new Map<number, Conversions>();
  for (const row of rows) {
    byFood.set(row.foodId, { ...byFood.get(row.foodId), [row.unit]: row.amount });
  }
  return byFood;
}

function withUnits(food: Omit<Food, 'conversions' | 'units'>, all: Map<number, Conversions>): Food {
  const conversions = all.get(food.id) ?? {};
  return { ...food, conversions, units: unitsFor(food.basisUnit, conversions) };
}

export async function searchFoods(db: Db, query: string): Promise<Food[]> {
  const rows = await db.getAllAsync<Omit<Food, 'conversions' | 'units'>>(
    `${SELECT_FOOD} WHERE name LIKE ? ORDER BY name LIMIT 50`,
    `%${query.trim()}%`,
  );
  const conversions = await loadConversions(db);
  return rows.map((row) => withUnits(row, conversions));
}

export async function getFood(db: Db, id: number): Promise<Food> {
  const row = await db.getFirstAsync<Omit<Food, 'conversions' | 'units'>>(
    `${SELECT_FOOD} WHERE id = ?`,
    id,
  );
  if (!row) throw new Error('Food not found');
  return withUnits(row, await loadConversions(db));
}

/** The food's basis expressed in `unit`, so that quantity / basisQuantity still holds. */
export function basisIn(food: Food, unit: string): number {
  return food.basisQuantity / inBasisUnits(1, unit, food.basisUnit, food.conversions);
}

export type NewFood = {
  name: string;
  basisQuantity: number;
  basisUnit: string;
  nutrition: Nutrition;
  extraUnit?: { unit: string; amount: number };
  barcode?: string;
  source?: string;
  verificationStatus?: string;
};

async function insertFood(db: Db, food: NewFood, source: string, isRecipe: number): Promise<number> {
  const status = food.verificationStatus ?? 'estimate';
  const { calories, protein, carbs, fat, fiber } = food.nutrition;
  await db.runAsync(
    `INSERT INTO foods (name, basis_quantity, basis_unit, calories, protein, carbs, fat, fiber,
       source, verification_status, is_recipe, barcode)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    food.name.trim(), food.basisQuantity, food.basisUnit,
    calories, protein, carbs, fat, fiber, food.source ?? source, status, isRecipe,
    food.barcode ?? null,
  );
  const id = await lastInsertId(db);
  if (food.extraUnit) {
    await db.runAsync(
      'INSERT INTO food_units (food_id, unit, amount) VALUES (?, ?, ?)',
      id, food.extraUnit.unit, food.extraUnit.amount,
    );
  }
  return id;
}

export const createFood = (db: Db, food: NewFood) =>
  transaction(db, () => insertFood(db, food, 'entered by hand', 0));

export type Ingredient = { foodId: number; quantity: number; unit: string };

export function recipeTotal(parts: Nutrition[]): Nutrition {
  const total = sumNutrition(parts);
  // A partly unknown nutrient would be silently undercounted, so report it as unknown.
  for (const key of Object.keys(total) as (keyof Nutrition)[]) {
    if (parts.some((part) => part[key] === null)) total[key] = null;
  }
  return total;
}

export function createRecipe(
  db: Db,
  recipe: { name: string; ingredients: Ingredient[]; servings: number; cookedWeight?: number },
): Promise<number> {
  return transaction(db, async () => {
    const parts: Nutrition[] = [];
    for (const ingredient of recipe.ingredients) {
      const food = await getFood(db, ingredient.foodId);
      parts.push(
        scaleNutrition(
          { ...food, basisQuantity: basisIn(food, ingredient.unit) },
          ingredient.quantity,
        ),
      );
    }
    const id = await insertFood(
      db,
      {
        name: recipe.name,
        basisQuantity: recipe.servings,
        basisUnit: 'serving',
        nutrition: recipeTotal(parts),
        extraUnit: recipe.cookedWeight
          ? { unit: 'g', amount: recipe.servings / recipe.cookedWeight }
          : undefined,
      },
      'recipe',
      1,
    );
    for (const { foodId, quantity, unit } of recipe.ingredients) {
      await db.runAsync(
        'INSERT INTO recipe_ingredients (recipe_id, food_id, quantity, unit) VALUES (?, ?, ?, ?)',
        id, foodId, quantity, unit,
      );
    }
    return id;
  });
}

export async function findByBarcode(db: Db, barcode: string): Promise<Food | null> {
  const row = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM foods WHERE barcode = ? ORDER BY id DESC LIMIT 1', barcode);
  return row ? getFood(db, row.id) : null;
}
