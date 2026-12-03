// Day 18 throwaway: a deliberately wrong expectation so CI goes red. Never merged.
import { describe, expect, it } from "vitest";
import { format, parseDec } from "./decimal";
import { round } from "./round";

describe("day 18 red build", () => {
  it("expects banker's rounding (wrong on purpose: the code rounds half away from zero)", () => {
    expect(format(round(parseDec("0.125"), 2))).toBe("0.12");
  });
});
