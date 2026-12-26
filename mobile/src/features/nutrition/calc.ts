export type Nutrition = {
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  fiber: number | null;
};

/** Nutrient values recorded for `basisQuantity` units of a food (100 g, 4 pieces, ...). */
export type FoodBasis = Nutrition & { basisQuantity: number };

const KEYS = ['calories', 'protein', 'carbs', 'fat', 'fiber'] as const;

export const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

function mapNutrients(value: (key: keyof Nutrition) => number | null): Nutrition {
  return Object.fromEntries(KEYS.map((key) => [key, value(key)])) as Nutrition;
}

/** `quantity` must be in the same unit as the food's basis. Unknown stays unknown. */
export function scaleNutrition(food: FoodBasis, quantity: number): Nutrition {
  return mapNutrients((key) => {
    const value = food[key];
    return value === null ? null : round2((value * quantity) / food.basisQuantity);
  });
}

/** Adds the known values; a nutrient is null only when no item knows it. */
export function sumNutrition(items: Nutrition[]): Nutrition {
  return mapNutrients((key) => {
    const known = items.map((item) => item[key]).filter((value) => value !== null);
    if (items.length > 0 && known.length === 0) return null;
    return round2(known.reduce((total, value) => total + value, 0));
  });
}
