import type { MealType } from '@/database/seed';

export const MEALS: [MealType, string][] = [
  ['breakfast', 'Breakfast'],
  ['lunch', 'Lunch'],
  ['snack', 'Afternoon snack'],
  ['dinner', 'Dinner'],
  ['extra', 'Additional food'],
  ['daily', 'Daily cooking oil'],
];

export const unitLabel = (unit: string) => (unit === 'piece' ? 'pc' : unit);
