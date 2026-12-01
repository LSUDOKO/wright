/**
 * Exact decimals as scaled integers: value = units / 10^scale. No floating point anywhere
 * (AGENTS.md rule 1). Arithmetic here is exact; rounding lives only in ./round.ts (rule 2).
 */
export type Dec = { units: bigint; scale: number };

const DECIMAL = /^(-)?(\d+)(?:\.(\d+))?$/;

/** Parses "12", "-0.5", "1234.5678". Rejects exponents, commas, spaces and empty input. */
export function parseDec(text: string): Dec {
  const m = DECIMAL.exec(text.trim());
  if (!m) throw new Error(`Not a decimal number: "${text}"`);
  const [, sign, int, frac = ""] = m;
  const units = BigInt(int + frac);
  return { units: sign ? -units : units, scale: frac.length };
}

export function isDec(text: string): boolean {
  return DECIMAL.test(text.trim());
}

/** Exact: brings a and b to the larger scale. */
function align(a: Dec, b: Dec): [bigint, bigint, number] {
  const scale = Math.max(a.scale, b.scale);
  return [a.units * 10n ** BigInt(scale - a.scale), b.units * 10n ** BigInt(scale - b.scale), scale];
}

export function add(a: Dec, b: Dec): Dec {
  const [x, y, scale] = align(a, b);
  return { units: x + y, scale };
}

export function mul(a: Dec, b: Dec): Dec {
  return { units: a.units * b.units, scale: a.scale + b.scale };
}

/** Exact division by a power of ten, e.g. a percentage: divPow10(rate, 2) = rate / 100. */
export function divPow10(a: Dec, digits: number): Dec {
  return { units: a.units, scale: a.scale + digits };
}

export function compare(a: Dec, b: Dec): number {
  const [x, y] = align(a, b);
  return x < y ? -1 : x > y ? 1 : 0;
}

export const ZERO: Dec = { units: 0n, scale: 0 };

export function sum(values: Dec[]): Dec {
  return values.reduce(add, ZERO);
}

/** Plain decimal text with exactly `scale` decimals, e.g. format({units: -5n, scale: 2}) = "-0.05". */
export function format(d: Dec): string {
  const neg = d.units < 0n;
  const digits = (neg ? -d.units : d.units).toString().padStart(d.scale + 1, "0");
  const int = digits.slice(0, digits.length - d.scale);
  const frac = d.scale ? "." + digits.slice(digits.length - d.scale) : "";
  return (neg ? "-" : "") + int + frac;
}
