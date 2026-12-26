import type { Db } from './types';

export type MealType = 'breakfast' | 'lunch' | 'snack' | 'dinner' | 'daily' | 'extra';

// Calories and protein come from the project spec. The spec gives only plan-wide carbs (201 g)
// and fat (72 g), so the per-food carbs, fat and fiber below are estimates that add up to them.
// prettier-ignore
const ITEMS: [MealType, string, string, number, string, number, number, number, number, number][] = [
  // meal, time, name, quantity, unit, kcal, protein, carbs, fat, fiber
  ['breakfast', '08:00', 'Whole eggs', 4, 'piece', 288, 25, 2, 19, 0],
  ['lunch', '13:00', 'Rice (raw)', 100, 'g', 360, 7, 79, 1, 1.3],
  ['lunch', '13:00', 'Soya chunks (dry)', 100, 'g', 345, 52, 33, 0.5, 13],
  ['lunch', '13:00', 'Paneer (full fat)', 100, 'g', 265, 18, 6.5, 19.4, 0],
  ['lunch', '13:00', 'Dal (raw)', 25, 'g', 88, 6, 15, 0.4, 2.8],
  ['lunch', '13:00', 'Onion', 80, 'g', 32, 1, 7.5, 0.1, 1.4],
  ['snack', '15:30', 'Egg whites', 4, 'piece', 68, 14.4, 1, 0.2, 0],
  ['dinner', '20:30', 'Roti', 2, 'piece', 220, 7, 46, 2, 6],
  ['dinner', '20:30', 'Sabzi', 150, 'g', 80, 3, 11, 2.4, 3],
  ['daily', '', 'Cooking oil', 2, 'tbsp', 240, 0, 0, 27, 0],
];

export async function seed(db: Db): Promise<void> {
  await db.runAsync(
    `INSERT INTO user_profiles (id, name, age, gender, height_cm, starting_weight_kg,
       target_weight_kg, calorie_target, protein_target, carbs_target, fat_target, fiber_target,
       gym_day_kcal, rest_day_kcal)
     VALUES (1, 'Teerath Pant', 26, 'male', 183, 84, 78, 1986, 133.4, 201, 72, 30, 2750, 2500)`,
  );
  await db.runAsync(`INSERT INTO diet_plans (id, name, is_active) VALUES (1, 'Regular diet', 1)`);

  for (const [index, row] of ITEMS.entries()) {
    const [meal, time, name, quantity, unit, kcal, protein, carbs, fat, fiber] = row;
    const id = index + 1;
    await db.runAsync(
      `INSERT INTO foods (id, name, basis_quantity, basis_unit, calories, protein, carbs, fat,
         fiber, source, verification_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'project spec seed', 'estimate')`,
      id, name, quantity, unit, kcal, protein, carbs, fat, fiber,
    );
    await db.runAsync(
      `INSERT INTO diet_plan_items (diet_plan_id, food_id, meal_type, quantity, unit,
         scheduled_time, sort_order)
       VALUES (1, ?, ?, ?, ?, ?, ?)`,
      id, meal, quantity, unit, time || null, index,
    );
  }
}
