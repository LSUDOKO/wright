import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { buildUbl } from "./build";
import { multiCategoryInvoice } from "./fixtures";

const dir = path.join(process.cwd(), "fixtures/rules/BR-CO-14");

// The committed fixture is exactly what the builder produces, so `pnpm oracle` checks builder output.
it("BR-CO-14 valid fixture is the builder's output", () => {
  expect(readFileSync(path.join(dir, "valid.xml"), "utf8")).toBe(buildUbl(multiCategoryInvoice()));
});

it("BR-CO-14 invalid fixture differs from the valid one only in the total VAT amount", () => {
  const valid = readFileSync(path.join(dir, "valid.xml"), "utf8");
  const invalid = readFileSync(path.join(dir, "invalid.xml"), "utf8");
  const total = /<cac:TaxTotal><cbc:TaxAmount currencyID="EUR">([^<]+)</;
  expect(invalid.replace(total, (m, v: string) => m.replace(v, "X"))).toBe(
    valid.replace(total, (m, v: string) => m.replace(v, "X")),
  );
  expect(invalid.match(total)?.[1]).not.toBe(valid.match(total)?.[1]);
});
