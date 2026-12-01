import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { add, format, mul, parseDec } from "./decimal";
import { round } from "./round";

const r = (s: string, scale: number) => format(round(parseDec(s), scale));

describe("decimal", () => {
  it("parses and formats without floating point", () => {
    expect(format(parseDec("0.1"))).toBe("0.1");
    expect(format(add(parseDec("0.1"), parseDec("0.2")))).toBe("0.3");
    expect(format(mul(parseDec("3"), parseDec("33.333")))).toBe("99.999");
    expect(format(parseDec("-0.05"))).toBe("-0.05");
  });
  it("rejects anything that is not a plain decimal", () => {
    for (const bad of ["", "1e3", "1,5", "abc", "1.2.3", "--1"]) expect(() => parseDec(bad)).toThrow();
  });
  it("round-trips any decimal string", () => {
    fc.assert(
      fc.property(fc.bigInt(), fc.nat(6), (units, scale) => {
        const text = format({ units, scale });
        expect(parseDec(text)).toEqual({ units, scale });
      }),
    );
  });
});

describe("round (half away from zero)", () => {
  it("rounds halves away from zero", () => {
    expect(r("0.125", 2)).toBe("0.13");
    expect(r("-0.125", 2)).toBe("-0.13");
    expect(r("2.5", 0)).toBe("3");
    expect(r("-2.5", 0)).toBe("-3");
    expect(r("1.004", 2)).toBe("1.00");
    expect(r("7", 2)).toBe("7.00");
  });
  it("is symmetric and within half a unit", () => {
    fc.assert(
      fc.property(
        fc.bigInt({ min: -(10n ** 12n), max: 10n ** 12n }),
        fc.integer({ min: 3, max: 6 }),
        (units, scale) => {
          const x = { units, scale };
          const neg = round({ units: -units, scale }, 2);
          const pos = round(x, 2);
          expect(neg.units).toBe(-pos.units);
          const diff = pos.units * 10n ** BigInt(scale - 2) - units;
          const half = 10n ** BigInt(scale - 2) / 2n;
          expect(diff <= half && diff >= -half).toBe(true);
        },
      ),
    );
  });
});
