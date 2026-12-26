/** How many of a food's custom units make up in basis units, e.g. { cup: 150 } for a ml food. */
export type Conversions = Record<string, number>;

const METRIC: Record<string, [base: string, factor: number]> = { kg: ['g', 1000], l: ['ml', 1000] };

export function unitsFor(basisUnit: string, conversions: Conversions): string[] {
  const metric = Object.keys(METRIC).filter((unit) => METRIC[unit][0] === basisUnit);
  return [...new Set([basisUnit, ...metric, ...Object.keys(conversions)])];
}

/** Converts `quantity` of `unit` into the food's basis unit. Never guesses a conversion. */
export function inBasisUnits(
  quantity: number,
  unit: string,
  basisUnit: string,
  conversions: Conversions,
): number {
  if (unit === basisUnit) return quantity;
  const metric = METRIC[unit];
  if (metric && metric[0] === basisUnit) return quantity * metric[1];
  if (conversions[unit]) return quantity * conversions[unit];
  throw new Error(`This food has no "${unit}" measure`);
}
