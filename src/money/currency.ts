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
  // Own keys only: "constructor" or "toString" must not pass as a currency.
  if (!Object.hasOwn(CURRENCIES, currency)) throw new Error(`Unsupported currency: ${currency}`);
  return CURRENCIES[currency as CurrencyCode];
}
