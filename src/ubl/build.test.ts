import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { CURRENCIES } from "@/money/currency";
import { validateUbl } from "@/validate/engine";
import type { VatCategory } from "@/tax/categories";
import { vatBreakdown } from "@/tax/breakdown";
import { buildUbl } from "./build";
import { docProblems } from "./check";
import type { InvoiceDoc, Line } from "./model";
import { sampleInvoice } from "./sample";

async function errorsOf(doc: InvoiceDoc) {
  const res = await validateUbl(buildUbl(doc));
  if (!res.ok) throw new Error(res.error);
  return res.failures.filter((f) => f.severity === "error").map((f) => `${f.id}: ${f.message}`);
}

describe("buildUbl", () => {
  it("builds the sample invoice with the expected totals", () => {
    const xml = buildUbl(sampleInvoice());
    expect(xml).toContain('<cbc:TaxInclusiveAmount currencyID="EUR">1052.70</cbc:TaxInclusiveAmount>');
    expect(xml).toContain('<cbc:TaxAmount currencyID="EUR">182.70</cbc:TaxAmount>');
  });

  it("escapes markup in free text", () => {
    const doc = sampleInvoice();
    doc.lines[0].name = 'Fish & <chips> "large"';
    expect(buildUbl(doc)).toContain("Fish &amp; &lt;chips&gt; &quot;large&quot;");
  });

  it("the sample invoice and credit note pass every official rule", async () => {
    expect(await errorsOf(sampleInvoice())).toEqual([]);
    const cn: InvoiceDoc = {
      ...sampleInvoice(),
      kind: "CreditNote",
      number: "NW-CN-0001",
      precedingInvoice: "NW-2026-0001",
    };
    expect(await errorsOf(cn)).toEqual([]);
  });

  // Property: whatever lines the editor produces, the official validator accepts the result.
  it("any generated invoice passes every official rule", { timeout: 300_000 }, async () => {
    const category = fc.constantFrom<VatCategory>("S", "S", "Z", "E", "AE");
    const decimal = (maxInt: number, maxScale: number) =>
      fc.tuple(fc.integer({ min: 0, max: maxInt }), fc.integer({ min: 0, max: maxScale })).map(([n, s]) => {
        const str = n.toString().padStart(s + 1, "0");
        return s ? `${str.slice(0, -s)}.${str.slice(-s)}` : str;
      });
    const line: fc.Arbitrary<Line> = fc.record({
      name: fc.constantFrom("Design work", "Hosting", "Consulting", "Licence"),
      quantity: fc.tuple(fc.boolean(), decimal(5000, 3)).map(([neg, q]) => (neg && q !== "0" ? `-${q}` : q)),
      unitCode: fc.constantFrom("C62", "HUR", "DAY"),
      price: decimal(1_000_000, 4),
      category,
      rate: fc.constantFrom("21", "6", "12", "25", "7.7", "19", "5.5"),
    });
    await fc.assert(
      fc.asyncProperty(
        fc.array(line, { minLength: 1, maxLength: 6 }),
        fc.constantFrom("Invoice", "CreditNote"),
        async (lines, kind) => {
          const doc: InvoiceDoc = {
            ...sampleInvoice(),
            kind: kind as InvoiceDoc["kind"],
            lines,
            exemptionReason: "Exempt under a synthetic test article",
            precedingInvoice: kind === "CreditNote" ? "NW-2026-0001" : undefined,
          };
          expect(await errorsOf(doc)).toEqual([]);
        },
      ),
      { numRuns: 60 },
    );
  });
});

describe("docProblems", () => {
  it("is empty for the sample and names the rule when something is missing", async () => {
    const { docProblems } = await import("./check");
    expect(docProblems(sampleInvoice())).toEqual([]);
    const d = sampleInvoice();
    d.lines[0].category = "AE";
    d.lines[0].rate = "0";
    d.buyer.vatId = "";
    d.lines[1].price = "-1";
    expect(docProblems(d).map((x) => x.field)).toEqual(["lines.1.price", "buyer.vatId"]);
  });
});

describe("review fixes", () => {
  it("keeps rates that differ in the 7th decimal apart and merges 21 with 21.00", () => {
    const doc = sampleInvoice();
    doc.lines = [
      { ...doc.lines[0], rate: "21" },
      { ...doc.lines[0], rate: "21.00" },
      { ...doc.lines[0], rate: "21.0000001" },
      { ...doc.lines[0], rate: "21.0000002" },
    ];
    expect(vatBreakdown(doc.lines, doc.currency)).toHaveLength(3);
  });

  it("flags bad dates, codes and yen lines that R120 would reject", () => {
    const doc = sampleInvoice();
    doc.issueDate = "2026-02-30";
    doc.seller.country = "Belgium";
    doc.currency = "JPY";
    doc.lines = [{ ...doc.lines[0], quantity: "1", price: "1.3375", unitCode: "" }];
    const fields = docProblems(doc).map((p) => p.field);
    expect(fields).toEqual(
      expect.arrayContaining(["issueDate", "seller.country", "lines.0.unitCode", "lines.0.price"]),
    );
  });

  it("a credit note with a due date but no IBAN passes every official rule", async () => {
    const doc = {
      ...sampleInvoice(),
      kind: "CreditNote" as const,
      precedingInvoice: "NW-2026-0001",
      iban: "",
    };
    const r = await validateUbl(buildUbl(doc));
    expect(r.ok && r.failures.filter((f) => f.severity === "error")).toEqual([]);
  });
});

describe("second review fixes", () => {
  it("rejects inherited object keys as currencies, year 0000 and bad schemes; requires a due date", () => {
    const doc = { ...sampleInvoice(), currency: "constructor", issueDate: "0000-01-01", dueDate: "" };
    doc.seller = { ...doc.seller, endpointScheme: "not-a-scheme", country: " BE " };
    const fields = docProblems(doc).map((p) => p.field);
    expect(fields).toEqual(
      expect.arrayContaining(["currency", "issueDate", "dueDate", "seller.endpointScheme"]),
    );
    expect(fields).not.toContain("seller.country");
  });
});

it("writes a padded endpoint scheme trimmed (24d957df)", () => {
  const doc = sampleInvoice();
  doc.seller = { ...doc.seller, endpointScheme: " 0208 " };
  expect(docProblems(doc)).toEqual([]);
  expect(buildUbl(doc)).toContain('schemeID="0208"');
});

describe("editor review fixes", () => {
  it("asks for a due date only when an amount is due (BR-CO-25, Qodo 59ac64a0)", () => {
    const due = { ...sampleInvoice(), dueDate: "" };
    expect(docProblems(due).map((p) => p.message)).toContain(
      "Due date is required when an amount is due (BR-CO-25).",
    );
    const free = { ...due, lines: due.lines.map((l) => ({ ...l, price: "0" })) };
    expect(docProblems(free)).toEqual([]);
  });

  it("names the rule in every blocking message it maps to (Qodo dd317763)", () => {
    const doc = { ...sampleInvoice(), number: "", lines: [] };
    const msgs = docProblems(doc).map((p) => p.message);
    expect(msgs).toContain("Invoice number is required (BR-02).");
    expect(msgs).toContain("Add at least one line (BR-16).");
  });
});

describe("BR-06: An Invoice shall contain the Seller name (BT-27)", () => {
  // Property: any seller name the editor accepts ends up as the seller's RegistrationName,
  // and the official validator does not report BR-06.
  it("any non-blank seller name satisfies BR-06", { timeout: 300_000 }, async () => {
    const char = fc.constantFrom(..."AZaz09 -.,&'\"<>éßøÅ".split(""));
    const name = fc.string({ unit: char, minLength: 1, maxLength: 40 }).filter((s) => s.trim() !== "");
    await fc.assert(
      fc.asyncProperty(name, fc.constantFrom("Invoice", "CreditNote"), async (sellerName, kind) => {
        const doc: InvoiceDoc = {
          ...sampleInvoice(),
          kind: kind as InvoiceDoc["kind"],
          precedingInvoice: kind === "CreditNote" ? "NW-2026-0001" : undefined,
          seller: { ...sampleInvoice().seller, name: sellerName },
        };
        expect(docProblems(doc).filter((p) => p.message.includes("BR-06"))).toEqual([]);
        const res = await validateUbl(buildUbl(doc));
        if (!res.ok) throw new Error(res.error);
        expect(res.failures.map((f) => f.id)).not.toContain("BR-06");
      }),
      { numRuns: 25 },
    );
  });

  it("a blank seller name is blocked in the editor and fails BR-06 in the validator", async () => {
    const doc: InvoiceDoc = { ...sampleInvoice(), seller: { ...sampleInvoice().seller, name: "   " } };
    expect(docProblems(doc)).toContainEqual({ field: "seller.name", message: "Name is required (BR-06)." });
    const res = await validateUbl(buildUbl(doc));
    if (!res.ok) throw new Error(res.error);
    expect(res.failures.map((f) => f.id)).toContain("BR-06");
  });
});

describe("BR-02: An Invoice shall have an Invoice number (BT-1)", () => {
  // Property: any invoice number the editor accepts is written as the document's cbc:ID,
  // and the official validator does not report BR-02.
  it("any non-blank invoice number satisfies BR-02", { timeout: 300_000 }, async () => {
    const char = fc.constantFrom(..."AZaz09 -/._#&<>".split(""));
    const number = fc.string({ unit: char, minLength: 1, maxLength: 30 }).filter((s) => s.trim() !== "");
    await fc.assert(
      fc.asyncProperty(number, fc.constantFrom("Invoice", "CreditNote"), async (invoiceNumber, kind) => {
        const doc: InvoiceDoc = {
          ...sampleInvoice(),
          kind: kind as InvoiceDoc["kind"],
          number: invoiceNumber,
          precedingInvoice: kind === "CreditNote" ? "NW-2026-0001" : undefined,
        };
        expect(docProblems(doc).filter((p) => p.message.includes("BR-02"))).toEqual([]);
        const res = await validateUbl(buildUbl(doc));
        if (!res.ok) throw new Error(res.error);
        expect(res.failures.map((f) => f.id)).not.toContain("BR-02");
      }),
      { numRuns: 25 },
    );
  });

  it("a blank invoice number is blocked in the editor and fails BR-02 in the validator", async () => {
    const doc: InvoiceDoc = { ...sampleInvoice(), number: "  " };
    expect(docProblems(doc)).toContainEqual({
      field: "number",
      message: "Invoice number is required (BR-02).",
    });
    const res = await validateUbl(buildUbl(doc));
    if (!res.ok) throw new Error(res.error);
    expect(res.failures.map((f) => f.id)).toContain("BR-02");
  });
});

describe("BR-03: An Invoice shall have an Invoice issue date (BT-2)", () => {
  // Property: any real calendar date the editor accepts is written as cbc:IssueDate,
  // and the official validator does not report BR-03.
  it("any valid issue date satisfies BR-03", { timeout: 300_000 }, async () => {
    const day = fc
      .date({
        min: new Date("1900-01-01T00:00:00Z"),
        max: new Date("2099-12-31T00:00:00Z"),
        noInvalidDate: true,
      })
      .map((d) => d.toISOString().slice(0, 10));
    await fc.assert(
      fc.asyncProperty(day, fc.constantFrom("Invoice", "CreditNote"), async (issueDate, kind) => {
        const doc: InvoiceDoc = {
          ...sampleInvoice(),
          kind: kind as InvoiceDoc["kind"],
          issueDate,
          precedingInvoice: kind === "CreditNote" ? "NW-2026-0001" : undefined,
        };
        expect(docProblems(doc).filter((p) => p.field === "issueDate")).toEqual([]);
        const xml = buildUbl(doc);
        expect(xml).toContain(`<cbc:IssueDate>${issueDate}</cbc:IssueDate>`);
        const res = await validateUbl(xml);
        if (!res.ok) throw new Error(res.error);
        expect(res.failures.map((f) => f.id)).not.toContain("BR-03");
      }),
      { numRuns: 25 },
    );
  });

  it("a blank issue date is blocked in the editor and fails BR-03 in the validator", async () => {
    const doc: InvoiceDoc = { ...sampleInvoice(), issueDate: "  " };
    expect(docProblems(doc)).toContainEqual({
      field: "issueDate",
      message: "Issue date is required (BR-03).",
    });
    const xml = buildUbl(doc);
    expect(xml).not.toContain("<cbc:IssueDate>");
    const res = await validateUbl(xml);
    if (!res.ok) throw new Error(res.error);
    expect(res.failures.map((f) => f.id)).toContain("BR-03");
  });
});

describe("BR-04: An Invoice shall have an Invoice type code (BT-3)", () => {
  // Property: whatever the editor holds, the builder writes exactly one type code
  // (380 for an Invoice, 381 for a CreditNote) and the official validator does not report BR-04.
  it("every generated invoice and credit note satisfies BR-04", { timeout: 300_000 }, async () => {
    const text = fc.string({ maxLength: 20 });
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom("Invoice", "CreditNote"),
        text,
        fc.option(text, { nil: undefined }),
        fc.option(fc.constant("2027-01-31"), { nil: undefined }),
        async (kind, buyerReference, note, dueDate) => {
          const doc: InvoiceDoc = {
            ...sampleInvoice(),
            kind: kind as InvoiceDoc["kind"],
            buyerReference,
            note,
            dueDate,
            precedingInvoice: kind === "CreditNote" ? "NW-2026-0001" : undefined,
          };
          const xml = buildUbl(doc);
          const tag = kind === "Invoice" ? "cbc:InvoiceTypeCode" : "cbc:CreditNoteTypeCode";
          const code = kind === "Invoice" ? "380" : "381";
          expect(xml.split(`<${tag}>`)).toHaveLength(2);
          expect(xml).toContain(`<${tag}>${code}</${tag}>`);
          const res = await validateUbl(xml);
          if (!res.ok) throw new Error(res.error);
          expect(res.failures.map((f) => f.id)).not.toContain("BR-04");
        },
      ),
      { numRuns: 25 },
    );
  });

  it("a document without a type code fails BR-04 in the validator", async () => {
    for (const kind of ["Invoice", "CreditNote"] as const) {
      const tag = kind === "Invoice" ? "cbc:InvoiceTypeCode" : "cbc:CreditNoteTypeCode";
      const xml = buildUbl({
        ...sampleInvoice(),
        kind,
        precedingInvoice: kind === "CreditNote" ? "NW-2026-0001" : undefined,
      }).replace(new RegExp(`<${tag}>\\d+</${tag}>`), "");
      expect(xml).not.toContain(`<${tag}>`);
      const res = await validateUbl(xml);
      if (!res.ok) throw new Error(res.error);
      expect(res.failures.map((f) => f.id)).toContain("BR-04");
    }
  });
});

describe("BR-05: An Invoice shall have an Invoice currency code (BT-5)", () => {
  // Property: for every currency the editor offers, on an invoice or a credit note, the builder
  // writes exactly one cbc:DocumentCurrencyCode equal to that currency, every amount carries the
  // same currencyID, and the official validator does not report BR-05.
  it("every generated invoice and credit note satisfies BR-05", { timeout: 300_000 }, async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(...(Object.keys(CURRENCIES) as (keyof typeof CURRENCIES)[])),
        fc.constantFrom("Invoice", "CreditNote"),
        async (currency, kind) => {
          const doc: InvoiceDoc = {
            ...sampleInvoice(),
            currency,
            kind: kind as InvoiceDoc["kind"],
            precedingInvoice: kind === "CreditNote" ? "NW-2026-0001" : undefined,
          };
          expect(docProblems(doc).filter((p) => p.field === "currency")).toEqual([]);
          const xml = buildUbl(doc);
          expect(xml.split("<cbc:DocumentCurrencyCode>")).toHaveLength(2);
          expect(xml).toContain(`<cbc:DocumentCurrencyCode>${currency}</cbc:DocumentCurrencyCode>`);
          const ids = [...xml.matchAll(/currencyID="([^"]*)"/g)].map((m) => m[1]);
          expect(ids.length).toBeGreaterThan(0);
          expect(new Set(ids)).toEqual(new Set([currency]));
          const res = await validateUbl(xml);
          if (!res.ok) throw new Error(res.error);
          expect(res.failures.map((f) => f.id)).not.toContain("BR-05");
        },
      ),
      { numRuns: 25 },
    );
  });

  it("a document without a currency code fails BR-05 in the validator", async () => {
    for (const kind of ["Invoice", "CreditNote"] as const) {
      const xml = buildUbl({
        ...sampleInvoice(),
        kind,
        precedingInvoice: kind === "CreditNote" ? "NW-2026-0001" : undefined,
      }).replace(/<cbc:DocumentCurrencyCode>[A-Z]{3}<\/cbc:DocumentCurrencyCode>/, "");
      expect(xml).not.toContain("<cbc:DocumentCurrencyCode>");
      const res = await validateUbl(xml);
      if (!res.ok) throw new Error(res.error);
      expect(res.failures.map((f) => f.id)).toContain("BR-05");
    }
  });

  it("the editor blocks an unsupported currency before building", () => {
    for (const currency of ["", "XXX", "toString"]) {
      expect(docProblems({ ...sampleInvoice(), currency }).map((p) => p.field)).toContain("currency");
    }
  });
});

describe("BR-08: An Invoice shall contain the Seller postal address", () => {
  // Property: for random street, city and postcode values (fc.string: printable ASCII, up to 30
  // characters, blank included), on an invoice or a credit note, the builder writes exactly one cac:PostalAddress inside the seller
  // party and the official validator does not report BR-08.
  it("every generated invoice and credit note satisfies BR-08", { timeout: 300_000 }, async () => {
    const text = fc.string({ maxLength: 30 });
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom("Invoice", "CreditNote"),
        text,
        text,
        text,
        async (kind, street, city, postalZone) => {
          const doc: InvoiceDoc = {
            ...sampleInvoice(),
            kind: kind as InvoiceDoc["kind"],
            precedingInvoice: kind === "CreditNote" ? "NW-2026-0001" : undefined,
            seller: { ...sampleInvoice().seller, street, city, postalZone },
          };
          const xml = buildUbl(doc);
          const supplier =
            xml.match(/<cac:AccountingSupplierParty>.*?<\/cac:AccountingSupplierParty>/)?.[0] ?? "";
          expect(supplier.split("<cac:PostalAddress>")).toHaveLength(2);
          const res = await validateUbl(xml);
          if (!res.ok) throw new Error(res.error);
          expect(res.failures.map((f) => f.id)).not.toContain("BR-08");
        },
      ),
      { numRuns: 25 },
    );
  });

  it("a document without the seller postal address fails BR-08 in the validator", async () => {
    for (const kind of ["Invoice", "CreditNote"] as const) {
      const xml = buildUbl({
        ...sampleInvoice(),
        kind,
        precedingInvoice: kind === "CreditNote" ? "NW-2026-0001" : undefined,
      }).replace(/<cac:PostalAddress>.*?<\/cac:PostalAddress>/, "");
      const supplier =
        xml.match(/<cac:AccountingSupplierParty>.*?<\/cac:AccountingSupplierParty>/)?.[0] ?? "";
      expect(supplier).not.toContain("<cac:PostalAddress>");
      const res = await validateUbl(xml);
      if (!res.ok) throw new Error(res.error);
      expect(res.failures.map((f) => f.id)).toContain("BR-08");
    }
  });
});

describe("BR-CO-09 VAT prefix", () => {
  it("flags a seller or buyer VAT number without a country code", () => {
    const d = sampleInvoice();
    d.seller.vatId = "0000000097";
    d.buyer.vatId = "be0000000097";
    expect(
      docProblems(d)
        .filter((x) => x.message.includes("BR-CO-09"))
        .map((x) => x.field),
    ).toEqual(["seller.vatId", "buyer.vatId"]);
  });
  it("accepts prefixed numbers, including EL for Greece", () => {
    const d = sampleInvoice();
    d.seller.vatId = "EL000000000";
    expect(docProblems(d).some((x) => x.message.includes("BR-CO-09"))).toBe(false);
  });
});

describe("characters XML cannot hold", () => {
  it("flags pasted control characters and lone surrogates, so no XML is built", () => {
    const d = sampleInvoice();
    d.seller.name = "Northwind\vStudio BV";
    d.lines[0].name = "\u0007";
    d.buyer.name = "Contoso \ud800";
    const fields = docProblems(d)
      .filter((x) => x.message.includes("control or broken"))
      .map((x) => x.field);
    expect(fields).toEqual(["seller.name", "buyer.name", "lines.0.name"]);
  });
  it("accepts tab, newline and emoji", () => {
    const d = sampleInvoice();
    d.lines[0].name = "Design\twork\nreview \u{1F4C4}";
    expect(docProblems(d).some((x) => x.message.includes("control or broken"))).toBe(false);
  });
  it("names the field in the message, so fields without an inline error are still findable", () => {
    const d = sampleInvoice();
    d.note = "Thanks\u0001";
    expect(docProblems(d).find((x) => x.field === "note")?.message).toMatch(/^Note: /);
  });
  it("ignores text the builder does not write as given", () => {
    const d = sampleInvoice();
    d.iban = "BE71\v0961 2345 6769"; // whitespace is stripped from the IBAN
    d.exemptionReason = "old\u0007"; // no exempt line, so the reason is not written
    expect(docProblems(d).some((x) => x.message.includes("control or broken"))).toBe(false);
  });
});
