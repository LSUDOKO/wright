/**
 * Line amounts, the VAT breakdown and the document totals. All arithmetic is exact
 * (src/money/decimal.ts); every rounding goes through src/money/round.ts.
 */
import { compare, divPow10, mul, parseDec, sum, type Dec } from "@/money/decimal";
import { exponent } from "@/money/currency";
import { round } from "@/money/round";
import type { Line } from "@/ubl/model";
import type { VatCategory } from "./categories";

export type BreakdownRow = { category: VatCategory; rate: Dec; taxable: Dec; tax: Dec };

export type Totals = {
  lineNets: Dec[];
  breakdown: BreakdownRow[];
  lineExtension: Dec;
  taxExclusive: Dec;
  taxTotal: Dec;
  taxInclusive: Dec;
  payable: Dec;
};

/**
 * PEPPOL-EN16931-R120: line net = quantity x price (base quantity 1), rounded to the
 * currency's decimals. The rule allows 0.02 of slack; rounding the exact product stays within it.
 */
export function lineNet(line: Line, currency: string): Dec {
  return round(mul(parseDec(line.quantity), parseDec(line.price)), exponent(currency));
}

/** Exact rate without trailing zeros: "21.00" and "21" share a key; 21.0000001 does not. */
function rateKey({ units, scale }: Dec): string {
  while (scale > 0 && units % 10n === 0n) {
    units /= 10n;
    scale--;
  }
  return `${units}e-${scale}`;
}

/**
 * BR-S-08, BR-Z-08, BR-E-08, BR-AE-08: one breakdown row per category and rate, whose taxable
 * amount is the sum of that group's line nets.
 * BR-CO-17: VAT amount = taxable amount x rate / 100, rounded to two decimals.
 * BR-Z-09, BR-E-09, BR-AE-09: the VAT amount of Z, E and AE rows is 0.
 */
export function vatBreakdown(lines: Line[], currency: string): BreakdownRow[] {
  const e = exponent(currency);
  const groups = new Map<string, { category: VatCategory; rate: Dec; nets: Dec[] }>();
  for (const line of lines) {
    const rate = parseDec(line.category === "S" ? line.rate : "0");
    // Same category and exactly the same rate, however it is written ("21" and "21.00").
    const key = `${line.category}|${rateKey(rate)}`;
    const g = groups.get(key) ?? { category: line.category, rate, nets: [] };
    g.nets.push(lineNet(line, currency));
    groups.set(key, g);
  }
  return [...groups.values()].map(({ category, rate, nets }) => {
    const taxable = sum(nets);
    const tax = category === "S" ? round(divPow10(mul(taxable, rate), 2), e) : round(parseDec("0"), e);
    return { category, rate, taxable: round(taxable, e), tax };
  });
}

/**
 * BR-CO-10: sum of line nets = LineExtensionAmount.
 * BR-CO-13: TaxExclusiveAmount = LineExtensionAmount (no document allowances or charges).
 * BR-CO-14: invoice total VAT = sum of breakdown VAT amounts.
 * BR-CO-15: TaxInclusiveAmount = TaxExclusiveAmount + total VAT.
 * BR-CO-16: PayableAmount = TaxInclusiveAmount (no prepaid amount, no rounding amount).
 */
export function totals(lines: Line[], currency: string): Totals {
  const e = exponent(currency);
  const lineNets = lines.map((l) => lineNet(l, currency));
  const breakdown = vatBreakdown(lines, currency);
  const lineExtension = round(sum(lineNets), e);
  const taxTotal = round(sum(breakdown.map((b) => b.tax)), e);
  const taxInclusive = round(sum([lineExtension, taxTotal]), e);
  return {
    lineNets,
    breakdown,
    lineExtension,
    taxExclusive: lineExtension,
    taxTotal,
    taxInclusive,
    payable: taxInclusive,
  };
}

/** Rates the editor must reject before building: S needs a rate above 0 (BR-S-05). */
export function rateProblem(line: Line): string | null {
  const rate = parseDec(line.rate);
  if (line.category === "S" && compare(rate, parseDec("0")) <= 0)
    return "Standard rate needs a rate above 0 % (BR-S-05).";
  if (line.category !== "S" && compare(rate, parseDec("0")) !== 0)
    return "This category needs a rate of 0 %.";
  return null;
}
