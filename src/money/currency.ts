/** ISO 4217 minor-unit exponents for the currencies the editor offers. */
export const CURRENCIES = {
  EUR: 2,
  USD: 2,
  GBP: 2,
  SEK: 2,
  NOK: 2,
  DKK: 2,
  CHF: 2,
  PLN: 2,
  JPY: 0,
} as const;

export type CurrencyCode = keyof typeof CURRENCIES;

export function exponent(currency: string): number {
  const e = (CURRENCIES as Record<string, number>)[currency];
  if (e === undefined) throw new Error(`Unsupported currency: ${currency}`);
  return e;
}
