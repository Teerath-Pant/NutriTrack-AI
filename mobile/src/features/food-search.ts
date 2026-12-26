export type Product = {
  name: string;
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  fiber: number | null;
};

export const isBarcode = (code: string) => /^\d{8,14}$/.test(code);

/** Open Food Facts, per 100 g. Missing values stay null. Returns null for an unknown product. */
export async function lookupBarcode(code: string): Promise<Product | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,brands,nutriments`,
      { headers: { 'User-Agent': 'NutriTrack/1.0 (personal app)' }, signal: controller.signal },
    );
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Food database error ${response.status}`);
    const body = await response.json();
    if (body.status !== 1 || !body.product) return null;
    const n = body.product.nutriments ?? {};
    const value = (key: string) => (typeof n[key] === 'number' && n[key] >= 0 ? (n[key] as number) : null);
    return {
      name: [body.product.brands?.split(',')[0], body.product.product_name].filter(Boolean).join(' ').slice(0, 80),
      calories: value('energy-kcal_100g'),
      protein: value('proteins_100g'),
      carbs: value('carbohydrates_100g'),
      fat: value('fat_100g'),
      fiber: value('fiber_100g'),
    };
  } finally {
    clearTimeout(timer);
  }
}
