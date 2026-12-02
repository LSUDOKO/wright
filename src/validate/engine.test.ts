import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { attributeValue, precheck, simplifyLocation, validateUbl } from "./engine";

const example = readFileSync(
  path.join(process.cwd(), "artifacts/en16931/examples/ubl-tc434-example1.xml"),
  "utf8",
);

describe("precheck", () => {
  it("accepts a UBL invoice", () => {
    expect(precheck(example)).toEqual({ documentType: "Invoice" });
  });
  it("ignores a fake root inside a leading comment", () => {
    const fake =
      '<?xml version="1.0"?>\n<!-- <CreditNote xmlns="urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2"> -->\n';
    expect(precheck(fake + example.replace(/^<\?xml[^>]*\?>\s*/, ""))).toEqual({ documentType: "Invoice" });
  });
  it("rejects a document whose root element is not first", () => {
    expect(precheck("<x/>" + example)).toHaveProperty("error");
  });
  it("rejects DOCTYPE (XXE guard)", () => {
    const xxe = `<?xml version="1.0"?><!DOCTYPE x [<!ENTITY e SYSTEM "file:///etc/passwd">]>${example.replace(/^<\?xml[^>]*>/, "")}`;
    expect(precheck(xxe)).toEqual({ error: expect.stringContaining("DOCTYPE") });
  });
  it("matches a dotted namespace prefix literally", () => {
    const ns = "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2";
    expect(precheck(`<a.b:Invoice xmlns:a.b="${ns}"/>`)).toEqual({ documentType: "Invoice" });
    // "a.b" must not match the attribute xmlns:aXb.
    expect(precheck(`<a.b:Invoice xmlns:aXb="${ns}"/>`)).toHaveProperty("error");
  });
  it("rejects a non-UBL root", () => {
    expect(precheck("<Invoice xmlns='urn:example'/>")).toEqual({
      error: expect.stringContaining("namespace"),
    });
    expect(precheck("<html/>")).toEqual({ error: "Not a UBL Invoice or CreditNote document." });
  });
  it("rejects oversize input", () => {
    expect(precheck("x".repeat(3 * 1024 * 1024))).toEqual({ error: expect.stringContaining("larger") });
  });
});

describe("simplifyLocation", () => {
  it("strips namespace predicates", () => {
    expect(
      simplifyLocation(
        "/*:Invoice[namespace-uri()='urn:oasis:names:specification:ubl:schema:xsd:Invoice-2'][1]/*:TaxTotal[namespace-uri()='x'][1]",
      ),
    ).toBe("/Invoice/TaxTotal");
  });
});

describe("validateUbl (official CEN example)", () => {
  it("passes every EN 16931 rule on the official example", async () => {
    const r = await validateUbl(example);
    if (!r.ok) throw new Error(r.error);
    expect(r.failures.filter((f) => f.layer === "EN16931" && f.severity === "error")).toEqual([]);
  });
  it("reports BR-CO-16 when the amount due is wrong", async () => {
    const broken = example.replace(/(<cbc:PayableAmount currencyID="EUR">)/, "$1" + "1");
    const r = await validateUbl(broken);
    if (!r.ok) throw new Error(r.error);
    expect(r.valid).toBe(false);
    expect(r.failures.map((f) => f.id)).toContain("BR-CO-16");
  });
  it("rejects a namespace that only appears inside an attribute value", async () => {
    const fake = `<Invoice note="xmlns='urn:oasis:names:specification:ubl:schema:xsd:Invoice-2'"/>`;
    expect(await validateUbl(fake)).toMatchObject({ ok: false });
  });
  it("returns a parse error for malformed XML", async () => {
    const r = await validateUbl(example.replace("</Invoice>", ""));
    expect(r.ok).toBe(false);
  });
});

describe("worker pool", () => {
  it("rejects work beyond the queue limit instead of piling it up", async () => {
    const runs = Array.from({ length: 7 }, () => validateUbl(example));
    const results = await Promise.all(runs);
    expect(results.filter((r) => !r.ok && r.busy).length).toBeGreaterThan(0);
    expect(results.filter((r) => r.ok).length).toBeGreaterThan(0);
  });
});

describe("validateUbl (synthetic BR-CO-15 fixture)", () => {
  const dir = path.join(process.cwd(), "fixtures/rules/BR-CO-15");
  it("accepts the valid fixture with no EN 16931 or Peppol errors", async () => {
    const r = await validateUbl(readFileSync(path.join(dir, "valid.xml"), "utf8"));
    if (!r.ok) throw new Error(r.error);
    expect(r.failures.filter((f) => f.severity === "error")).toEqual([]);
  });
  it("reports BR-CO-15 when the total with VAT is off by one cent", async () => {
    const r = await validateUbl(readFileSync(path.join(dir, "invalid.xml"), "utf8"));
    if (!r.ok) throw new Error(r.error);
    expect(r.failures.filter((f) => f.severity === "error").map((f) => f.id)).toEqual(["BR-CO-15"]);
  });
});

describe("attributeValue", () => {
  it("finds a namespace attribute by exact name", () => {
    expect(attributeValue(' xmlns:cbc="x" xmlns:a.b="urn:u"', "xmlns:a.b")).toBe("urn:u");
    expect(attributeValue(" xmlns:aXb='urn:u'", "xmlns:a.b")).toBeUndefined();
    expect(attributeValue(' xmlns = "urn:d"', "xmlns")).toBe("urn:d");
  });

  it("stays linear on a huge attribute string without '='", () => {
    const huge = " " + "a".repeat(2_000_000);
    const t0 = Date.now();
    expect(attributeValue(huge, "xmlns")).toBeUndefined();
    expect(attributeValue(" =".repeat(500_000), "xmlns")).toBeUndefined();
    expect(Date.now() - t0).toBeLessThan(1000);
  });
});
