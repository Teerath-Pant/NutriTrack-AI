import { scaleNutrition, sumNutrition } from '@/features/nutrition/calc';
import { istDateKey } from '@/utils/date';

const snack = {
  basisQuantity: 100,
  calories: 551,
  protein: 7,
  carbs: 52,
  fat: 35,
  fiber: null,
};

test('scales by quantity over the food basis', () => {
  expect(scaleNutrition(snack, 48).calories).toBe(264.48);
});

test('unknown nutrients stay null, not zero', () => {
  expect(scaleNutrition(snack, 48).fiber).toBeNull();
  expect(sumNutrition([scaleNutrition(snack, 48)]).fiber).toBeNull();
});

test('sum skips unknown values and keeps known ones', () => {
  const known = { calories: 100, protein: 1, carbs: 2, fat: 3, fiber: 4 };
  expect(sumNutrition([known, scaleNutrition(snack, 100)])).toEqual({
    calories: 651,
    protein: 8,
    carbs: 54,
    fat: 38,
    fiber: 4,
  });
});

test('the day changes at midnight in Asia/Kolkata', () => {
  expect(istDateKey(new Date('2026-12-24T18:29:59Z'))).toBe('2026-12-24');
  expect(istDateKey(new Date('2026-12-24T18:30:00Z'))).toBe('2026-12-25');
});
