import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { buildUbl } from "./build";
import {
  creditNoteWithTerms,
  currencyCodeInvoice,
  invoiceNumberInvoice,
  invoiceTypeCodeInvoice,
  issueDateInvoice,
  multiCategoryInvoice,
  sellerAddressInvoice,
  sellerNameInvoice,
  specificationIdInvoice,
} from "./fixtures";

const OLD_PAYMENT_MEANS =
  "<cac:PaymentMeans><cbc:PaymentMeansCode>30</cbc:PaymentMeansCode><cbc:PaymentDueDate>2026-12-31</cbc:PaymentDueDate></cac:PaymentMeans>";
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

it("BR-61 fixtures: builder output, and the invalid one is the old credit-transfer-without-account output", () => {
  const d = path.join(process.cwd(), "fixtures/rules/BR-61");
  const valid = readFileSync(path.join(d, "valid.xml"), "utf8");
  expect(valid).toBe(buildUbl(creditNoteWithTerms()));
  const invalid = readFileSync(path.join(d, "invalid.xml"), "utf8");
  expect(invalid).toBe(valid.replace(/<cac:PaymentTerms>.*?<\/cac:PaymentTerms>/, OLD_PAYMENT_MEANS));
});

it("BR-06 fixtures: builder output, and the invalid one lacks only the seller RegistrationName", () => {
  const d = path.join(process.cwd(), "fixtures/rules/BR-06");
  const valid = readFileSync(path.join(d, "valid.xml"), "utf8");
  expect(valid).toBe(buildUbl(sellerNameInvoice()));
  const invalid = readFileSync(path.join(d, "invalid.xml"), "utf8");
  // The seller's RegistrationName is the first one in the document (supplier precedes customer).
  const sellerName = "<cbc:RegistrationName>Northwind Studio BV</cbc:RegistrationName>";
  expect(valid.split(sellerName)).toHaveLength(2);
  expect(invalid).toBe(valid.replace(sellerName, ""));
});

it("BR-01 fixtures: builder output, and the invalid one lacks only the CustomizationID", () => {
  const d = path.join(process.cwd(), "fixtures/rules/BR-01");
  const valid = readFileSync(path.join(d, "valid.xml"), "utf8");
  expect(valid).toBe(buildUbl(specificationIdInvoice()));
  const id = /<cbc:CustomizationID>[^<]+<\/cbc:CustomizationID>/;
  expect(valid).toMatch(id);
  expect(readFileSync(path.join(d, "invalid.xml"), "utf8")).toBe(valid.replace(id, ""));
});

it("BR-02 fixtures: builder output, and the invalid one has only an empty Invoice number", () => {
  const d = path.join(process.cwd(), "fixtures/rules/BR-02");
  const valid = readFileSync(path.join(d, "valid.xml"), "utf8");
  expect(valid).toBe(buildUbl(invoiceNumberInvoice()));
  // The document-level cbc:ID follows ProfileID; party and line IDs come later.
  const id = "</cbc:ProfileID><cbc:ID>NW-2026-0102</cbc:ID>";
  expect(valid.split(id)).toHaveLength(2);
  const invalid = readFileSync(path.join(d, "invalid.xml"), "utf8");
  expect(invalid).toBe(valid.replace(id, "</cbc:ProfileID><cbc:ID></cbc:ID>"));
});

it("BR-03 fixtures: builder output, and the invalid one lacks only the Invoice issue date", () => {
  const d = path.join(process.cwd(), "fixtures/rules/BR-03");
  const valid = readFileSync(path.join(d, "valid.xml"), "utf8");
  expect(valid).toBe(buildUbl(issueDateInvoice()));
  const date = "<cbc:IssueDate>2026-12-01</cbc:IssueDate>";
  expect(valid.split(date)).toHaveLength(2);
  // A blank issue date is what the builder omits, so the invalid file is the builder's output for one.
  const invalid = readFileSync(path.join(d, "invalid.xml"), "utf8");
  expect(invalid).toBe(valid.replace(date, ""));
  expect(invalid).toBe(buildUbl({ ...issueDateInvoice(), issueDate: "  " }));
});

it("BR-04 fixtures: builder output, and the invalid one lacks only the Invoice type code", () => {
  const d = path.join(process.cwd(), "fixtures/rules/BR-04");
  const valid = readFileSync(path.join(d, "valid.xml"), "utf8");
  expect(valid).toBe(buildUbl(invoiceTypeCodeInvoice()));
  const code = "<cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>";
  expect(valid.split(code)).toHaveLength(2);
  // The builder always writes a type code, so the invalid file is hand-derived: valid minus BT-3.
  expect(readFileSync(path.join(d, "invalid.xml"), "utf8")).toBe(valid.replace(code, ""));
});

it("BR-05 fixtures: builder output, and the invalid one lacks only the Invoice currency code", () => {
  const d = path.join(process.cwd(), "fixtures/rules/BR-05");
  const valid = readFileSync(path.join(d, "valid.xml"), "utf8");
  expect(valid).toBe(buildUbl(currencyCodeInvoice()));
  const code = "<cbc:DocumentCurrencyCode>EUR</cbc:DocumentCurrencyCode>";
  expect(valid.split(code)).toHaveLength(2);
  // The builder always writes a currency code, so the invalid file is hand-derived: valid minus BT-5.
  expect(readFileSync(path.join(d, "invalid.xml"), "utf8")).toBe(valid.replace(code, ""));
});

it("BR-08 fixtures: builder output, and the invalid one lacks only the seller PostalAddress", () => {
  const d = path.join(process.cwd(), "fixtures/rules/BR-08");
  const valid = readFileSync(path.join(d, "valid.xml"), "utf8");
  expect(valid).toBe(buildUbl(sellerAddressInvoice()));
  // Two addresses: the seller's comes first (AccountingSupplierParty precedes AccountingCustomerParty).
  const address = /<cac:PostalAddress>.*?<\/cac:PostalAddress>/g;
  const [seller, buyer] = [...valid.matchAll(address)].map((m) => m[0]);
  expect(valid.indexOf(seller)).toBeLessThan(valid.indexOf("<cac:AccountingCustomerParty>"));
  expect(valid.indexOf(buyer)).toBeGreaterThan(valid.indexOf("<cac:AccountingCustomerParty>"));
  // The builder always writes the address, so the invalid file is hand-derived: valid minus BG-5.
  const invalid = readFileSync(path.join(d, "invalid.xml"), "utf8");
  expect(invalid).toBe(valid.replace(seller, ""));
  expect([...invalid.matchAll(address)].map((m) => m[0])).toEqual([buyer]);
});
