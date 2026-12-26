/** A typed amount above zero, or null. Accepts a comma as the decimal separator. */
export function parseAmount(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(value) && value > 0 ? value : null;
}

/** For nutrient fields: blank means unknown, zero is allowed. `undefined` means invalid. */
export function parseNutrient(text: string): number | null | undefined {
  if (text.trim() === '') return null;
  const value = Number(text.trim().replace(',', '.'));
  return Number.isFinite(value) && value >= 0 ? value : undefined;
}
