/** Problems the editor shows before building, so the user fixes them instead of the validator. */
import { isDec } from "@/money/decimal";
import { exponent } from "@/money/currency";
import { rateProblem } from "@/tax/breakdown";
import type { InvoiceDoc } from "./model";

export type Problem = { field: string; message: string };

export function docProblems(doc: InvoiceDoc): Problem[] {
  const p: Problem[] = [];
  const need = (field: string, value: string | undefined, label: string) => {
    if (!value?.trim()) p.push({ field, message: `${label} is required.` });
  };
  need("number", doc.number, "Invoice number");
  need("issueDate", doc.issueDate, "Issue date");
  // PEPPOL-EN16931-R003
  need("buyerReference", doc.buyerReference, "Buyer reference");
  if (doc.kind === "CreditNote") need("precedingInvoice", doc.precedingInvoice, "Invoice being credited");
  try {
    exponent(doc.currency);
  } catch {
    p.push({ field: "currency", message: `Unsupported currency ${doc.currency}.` });
  }
  for (const [who, party] of [
    ["seller", doc.seller],
    ["buyer", doc.buyer],
  ] as const) {
    need(`${who}.name`, party.name, "Name");
    need(`${who}.city`, party.city, "City");
    // BR-09, BR-11
    need(`${who}.country`, party.country, "Country");
    // PEPPOL-EN16931-R010, R020
    need(`${who}.endpointId`, party.endpointId, "Electronic address");
    need(`${who}.endpointScheme`, party.endpointScheme, "Electronic address scheme");
  }
  if (doc.lines.length === 0) p.push({ field: "lines", message: "Add at least one line." }); // BR-16
  doc.lines.forEach((l, i) => {
    const f = (k: string) => `lines.${i}.${k}`;
    need(f("name"), l.name, "Item name"); // BR-25
    if (!isDec(l.quantity))
      p.push({ field: f("quantity"), message: "Quantity must be a number like 2 or 1.5." });
    // BR-27: the item net price shall not be negative.
    if (!isDec(l.price) || l.price.trim().startsWith("-"))
      p.push({ field: f("price"), message: "Price must be a number of zero or more." });
    if (!isDec(l.rate)) p.push({ field: f("rate"), message: "Rate must be a number." });
    else {
      const r = rateProblem(l);
      if (r) p.push({ field: f("rate"), message: r });
    }
  });
  const cats = new Set(doc.lines.map((l) => l.category));
  // BR-S-02, BR-Z-02, BR-E-02, BR-AE-02: VAT-categorised lines need the seller's VAT identifier.
  if (cats.size > 0) need("seller.vatId", doc.seller.vatId, "Seller VAT number");
  if (cats.has("AE")) need("buyer.vatId", doc.buyer.vatId, "Buyer VAT number (reverse charge, BR-AE-02)");
  if (cats.has("E")) need("exemptionReason", doc.exemptionReason, "Exemption reason (BR-E-10)");
  return p;
}
