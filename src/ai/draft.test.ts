import { describe, expect, it } from "vitest";
import { format } from "@/money/decimal";
import { totals } from "@/tax/breakdown";
import { buildUbl } from "@/ubl/build";
import { docProblems } from "@/ubl/check";
import { sampleInvoice } from "@/ubl/sample";
import { applyPatch, parsePatch } from "./draft";

const answer = JSON.stringify({
  currency: "EUR",
  buyer: { name: "Aurelia Bakery BV", city: "Ghent", country: "BE" },
  lines: [{ name: "Design work", quantity: "10", unitCode: "HUR", price: "85", category: "S", rate: "21" }],
});

describe("AI fill", () => {
  it("accepts a well-formed answer and builds a draft that passes the pre-build checks", () => {
    const r = parsePatch(answer);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const doc = applyPatch(sampleInvoice(), r.patch);
    expect(doc.seller).toEqual(sampleInvoice().seller); // the seller is never changed
    expect(doc.number).toBe(sampleInvoice().number);
    expect(doc.buyer.street).toBe(sampleInvoice().buyer.street); // missing fields keep the draft's value
    expect(docProblems(doc)).toEqual([]);
    expect(buildUbl(doc)).toContain("<cbc:Name>Design work</cbc:Name>");
    // Totals come from src/tax, not the model: 10 x 85 = 850 net, 21 % VAT = 178.50.
    const t = totals(doc.lines, doc.currency);
    expect(format(t.payable)).toBe("1028.50");
  });

  it("rejects totals, float numbers, unknown units and non-JSON", () => {
    expect(parsePatch("not json").ok).toBe(false);
    expect(parsePatch("{}").ok).toBe(false);
    const bad = (line: object) =>
      parsePatch(
        JSON.stringify({
          lines: [
            { name: "x", quantity: "1", unitCode: "C62", price: "1", category: "S", rate: "21", ...line },
          ],
        }),
      );
    expect(bad({ price: "1e3" }).ok).toBe(false);
    expect(bad({ price: "-5" }).ok).toBe(false);
    expect(bad({ unitCode: "XYZ" }).ok).toBe(false);
    expect(bad({ category: "K" }).ok).toBe(false);
    expect(parsePatch(JSON.stringify({ currency: "BTC" })).ok).toBe(false);
  });

  it("sets the rate to 0 for zero rated, exempt and reverse charge lines (BR-Z-05, BR-E-05, BR-AE-05)", () => {
    const r = parsePatch(
      JSON.stringify({
        lines: [{ name: "x", quantity: "1", unitCode: "C62", price: "1", category: "AE", rate: "21" }],
      }),
    );
    expect(r.ok && r.patch.lines?.[0].rate).toBe("0");
  });

  it("never pairs a new buyer name with the old buyer's address, VAT or Peppol IDs", () => {
    const r = parsePatch(JSON.stringify({ buyer: { name: "Contoso Garden SRL", country: "BE" } }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const doc = applyPatch(sampleInvoice(), r.patch);
    expect(doc.buyer).toMatchObject({
      name: "Contoso Garden SRL",
      country: "BE",
      street: "",
      endpointId: "",
    });
    expect(doc.buyer.vatId).toBeUndefined();
    expect(docProblems(doc).some((p) => p.field.startsWith("buyer."))).toBe(true); // the editor asks for the rest
    // Same buyer named again: their details stay.
    const same = applyPatch(sampleInvoice(), { buyer: { name: "Aurelia Bakery BV", city: "Ghent" } });
    expect(same.buyer.vatId).toBe("BE0000000196");
  });
});
