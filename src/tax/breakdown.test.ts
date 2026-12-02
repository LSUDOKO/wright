import { describe, expect, it } from "vitest";
import { format } from "@/money/decimal";
import type { Line } from "@/ubl/model";
import { rateProblem, totals, vatBreakdown } from "./breakdown";

const line = (over: Partial<Line>): Line => ({
  name: "Design work",
  quantity: "1",
  unitCode: "C62",
  price: "100",
  category: "S",
  rate: "21",
  ...over,
});

const rows = (lines: Line[], currency = "EUR") =>
  vatBreakdown(lines, currency).map((r) => [r.category, format(r.rate), format(r.taxable), format(r.tax)]);

describe("vatBreakdown", () => {
  // BR-S-08: one row per category and rate; "21" and "21.00" are the same rate.
  it("groups lines by category and exact rate", () => {
    expect(rows([line({}), line({ rate: "21.00", price: "50" }), line({ rate: "6", price: "10" })])).toEqual([
      ["S", "21", "150.00", "31.50"],
      ["S", "6", "10.00", "0.60"],
    ]);
  });

  // A rate that differs only in a far decimal is a different rate, not a rounding of 21.
  it("keeps nearby rates apart", () => {
    expect(rows([line({}), line({ rate: "21.0000001" })])).toHaveLength(2);
  });

  // BR-Z-09, BR-E-09, BR-AE-09: VAT amount of Z, E and AE rows is 0.
  it("gives zero VAT for Z, E and AE", () => {
    const out = rows([
      line({ category: "Z", rate: "0" }),
      line({ category: "E", rate: "0" }),
      line({ category: "AE", rate: "0" }),
    ]);
    expect(out.map((r) => r[3])).toEqual(["0.00", "0.00", "0.00"]);
  });

  // BR-CO-17: VAT = taxable x rate / 100, rounded once on the group total, not per line.
  it("rounds the group VAT once, not per line", () => {
    // 7 lines of 0.10 at 21 %: per line 7 x 0.02 = 0.14; on the group 0.147 -> 0.15.
    const seven = Array.from({ length: 7 }, () => line({ price: "0.10" }));
    expect(rows(seven)).toEqual([["S", "21", "0.70", "0.15"]]);
  });

  it("uses the currency's decimals (JPY has none)", () => {
    expect(rows([line({ price: "1001", rate: "10" })], "JPY")).toEqual([["S", "10", "1001", "100"]]);
  });
});

describe("totals", () => {
  // BR-CO-10, BR-CO-14, BR-CO-15, BR-CO-16 on a negative (returned) line.
  it("reconciles line nets, VAT and payable amount", () => {
    const t = totals(
      [line({ quantity: "3", price: "19.99" }), line({ quantity: "-1", price: "19.99" })],
      "EUR",
    );
    expect(format(t.lineExtension)).toBe("39.98");
    expect(format(t.taxTotal)).toBe("8.40");
    expect(format(t.taxInclusive)).toBe("48.38");
    expect(format(t.payable)).toBe(format(t.taxInclusive));
  });
});

describe("rateProblem", () => {
  it("requires a positive rate for S (BR-S-05) and 0 for the others", () => {
    expect(rateProblem(line({ rate: "0" }))).toMatch(/BR-S-05/);
    expect(rateProblem(line({}))).toBeNull();
    expect(rateProblem(line({ category: "Z", rate: "5" }))).not.toBeNull();
    expect(rateProblem(line({ category: "E", rate: "0" }))).toBeNull();
  });
});
