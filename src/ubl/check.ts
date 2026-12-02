/** Problems the editor shows before building, so the user fixes them instead of the validator. */
import { add, compare, isDec, mul, parseDec } from "@/money/decimal";
import { exponent } from "@/money/currency";
import { lineNet, rateProblem, totals } from "@/tax/breakdown";
import type { InvoiceDoc } from "./model";

export type Problem = { field: string; message: string };

/** A real calendar date written as YYYY-MM-DD (UBL xs:date without a time zone). */
function isIsoDate(raw: string): boolean {
  const s = raw.trim();
  // xs:date has no year 0000.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || s.startsWith("0000")) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
}

/** PEPPOL-EN16931-R120: the rounded line net must stay within 0.02 of quantity x price. */
function withinR120(quantity: string, price: string, net: ReturnType<typeof lineNet>): boolean {
  const exact = mul(parseDec(quantity), parseDec(price));
  const diff = add(exact, mul(net, parseDec("-1")));
  const abs = compare(diff, parseDec("0")) < 0 ? mul(diff, parseDec("-1")) : diff;
  return compare(abs, parseDec("0.02")) <= 0;
}

/**
 * True when text holds a character XML 1.0 cannot carry: a C0 control other than tab, LF and CR,
 * U+FFFE/U+FFFF, or a lone surrogate. Pasted text (e.g. Word's vertical tab) can carry them.
 */
function hasNonXmlChar(s: string): boolean {
  for (const c of s) {
    const n = c.codePointAt(0) ?? 0;
    const control = n < 0x20 && n !== 0x9 && n !== 0xa && n !== 0xd;
    if (control || (n >= 0xd800 && n <= 0xdfff) || n === 0xfffe || n === 0xffff) return true;
  }
  return false;
}

/** "lines.0.name" -> "Line 1 name", "seller.vatId" -> "Seller vat id": readable without the form. */
function fieldLabel(path: string): string {
  const words = path
    .replace(/^lines\.(\d+)/, (_, i) => `line ${Number(i) + 1}`)
    .split(".")
    .join(" ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function docProblems(doc: InvoiceDoc): Problem[] {
  const p: Problem[] = [];
  // Well-formed output: every text field the builder writes must be legal XML 1.0 text.
  // Skip what the builder does not write as given: whitespace leaves the IBAN, and the exemption
  // reason is only written for an exempt (E) line.
  const written = (path: string, v: string) =>
    path === "iban"
      ? v.replace(/\s+/g, "")
      : path === "exemptionReason" && !doc.lines.some((l) => l.category === "E")
        ? ""
        : v;
  const walk = (v: unknown, path: string) => {
    if (typeof v === "string") {
      if (hasNonXmlChar(written(path, v)))
        p.push({
          field: path,
          message: `${fieldLabel(path)}: remove the hidden control or broken character (pasted text?).`,
        });
    } else if (v && typeof v === "object")
      for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}.${k}` : k);
  };
  walk(doc, "");
  // Every message names the official rule it protects, so the user can look it up.
  const need = (field: string, value: string | undefined, label: string, rule?: string) => {
    if (!value?.trim()) p.push({ field, message: `${label} is required${rule ? ` (${rule})` : ""}.` });
  };
  need("number", doc.number, "Invoice number", "BR-02");
  need("issueDate", doc.issueDate, "Issue date", "BR-03");
  if (doc.issueDate?.trim() && !isIsoDate(doc.issueDate))
    p.push({ field: "issueDate", message: "Issue date must be a real date (YYYY-MM-DD)." });
  if (doc.dueDate?.trim() && !isIsoDate(doc.dueDate))
    p.push({ field: "dueDate", message: "Due date must be a real date (YYYY-MM-DD)." });
  // PEPPOL-EN16931-R003
  need("buyerReference", doc.buyerReference, "Buyer reference", "PEPPOL-EN16931-R003");
  if (doc.kind === "CreditNote") need("precedingInvoice", doc.precedingInvoice, "Invoice being credited");
  let currencyOk = true;
  try {
    exponent(doc.currency);
  } catch {
    currencyOk = false;
    p.push({ field: "currency", message: `Unsupported currency ${doc.currency}.` });
  }
  for (const [who, party] of [
    ["seller", doc.seller],
    ["buyer", doc.buyer],
  ] as const) {
    need(`${who}.name`, party.name, "Name", who === "seller" ? "BR-06" : "BR-07");
    need(`${who}.city`, party.city, "City");
    // BR-09, BR-11
    need(`${who}.country`, party.country, "Country", who === "seller" ? "BR-09" : "BR-11");
    // BR-CL-14: ISO 3166-1 alpha-2. Format only here; the official code list is checked by the validator.
    if (party.country?.trim() && !/^[A-Z]{2}$/.test(party.country.trim()))
      p.push({
        field: `${who}.country`,
        message: "Country must be a two-letter code such as BE (BR-CL-14).",
      });
    // PEPPOL-EN16931-R010, R020
    need(
      `${who}.endpointId`,
      party.endpointId,
      "Electronic address",
      who === "seller" ? "PEPPOL-EN16931-R020" : "PEPPOL-EN16931-R010",
    );
    // BR-62, BR-63
    need(
      `${who}.endpointScheme`,
      party.endpointScheme,
      "Electronic address scheme",
      who === "seller" ? "BR-62" : "BR-63",
    );
    // BR-CL-25: EAS codes are four digits (e.g. 0208). Format only; the list is checked by the validator.
    if (party.endpointScheme?.trim() && !/^\d{4}$/.test(party.endpointScheme.trim()))
      p.push({
        field: `${who}.endpointScheme`,
        message: "Scheme must be a four-digit EAS code such as 0208 (BR-CL-25).",
      });
  }
  if (doc.lines.length === 0) p.push({ field: "lines", message: "Add at least one line (BR-16)." });
  doc.lines.forEach((l, i) => {
    const f = (k: string) => `lines.${i}.${k}`;
    need(f("name"), l.name, "Item name", "BR-25");
    if (!isDec(l.quantity))
      p.push({ field: f("quantity"), message: "Quantity must be a number like 2 or 1.5." });
    // BR-27: the item net price shall not be negative.
    if (!isDec(l.price) || l.price.trim().startsWith("-"))
      p.push({ field: f("price"), message: "Price must be a number of zero or more (BR-27)." });
    // BR-CL-23: UN/ECE Rec 20 unit code. Format only; the code list is checked by the validator.
    if (!/^[A-Z0-9]{1,3}$/.test(l.unitCode ?? ""))
      p.push({ field: f("unitCode"), message: "Unit must be a UN/ECE code such as C62 or HUR (BR-CL-23)." });
    if (
      currencyOk &&
      isDec(l.quantity) &&
      isDec(l.price) &&
      !withinR120(l.quantity, l.price, lineNet(l, doc.currency))
    )
      p.push({
        field: f("price"),
        message: `Quantity x price must come to a whole amount in ${doc.currency} (PEPPOL-EN16931-R120).`,
      });
    if (!isDec(l.rate)) p.push({ field: f("rate"), message: "Rate must be a number." });
    else {
      const r = rateProblem(l);
      if (r) p.push({ field: f("rate"), message: r });
    }
  });
  const cats = new Set(doc.lines.map((l) => l.category));
  // BR-S-02, BR-Z-02, BR-E-02, BR-AE-02: VAT-categorised lines need the seller's VAT identifier.
  if (cats.size > 0)
    need(
      "seller.vatId",
      doc.seller.vatId,
      "Seller VAT number",
      [...cats].map((c) => `BR-${c}-02`).join(", "),
    );
  if (cats.has("AE")) need("buyer.vatId", doc.buyer.vatId, "Buyer VAT number (reverse charge)", "BR-AE-02");
  // BR-CO-09: a VAT identifier starts with its ISO 3166-1 alpha-2 country prefix (Greece uses EL).
  // ponytail: shape check only; the official validator also rejects unknown codes such as "XX".
  for (const [field, value] of [
    ["seller.vatId", doc.seller.vatId],
    ["buyer.vatId", doc.buyer.vatId],
  ] as const)
    if (value?.trim() && !/^[A-Z]{2}/.test(value.trim()))
      p.push({
        field,
        message: "VAT number must start with its two-letter country code, e.g. BE (BR-CO-09).",
      });
  if (cats.has("E")) need("exemptionReason", doc.exemptionReason, "Exemption reason", "BR-E-10");
  // BR-CO-25: a positive amount due needs a payment due date or payment terms. The editor asks for
  // the due date; nothing is due on a zero (or negative) total, so it is optional then.
  if (!doc.dueDate?.trim()) {
    const totalsKnown = !p.some((x) => x.field === "currency" || x.field.startsWith("lines"));
    if (!totalsKnown || compare(totals(doc.lines, doc.currency).payable, parseDec("0")) > 0)
      p.push({ field: "dueDate", message: "Due date is required when an amount is due (BR-CO-25)." });
  }
  return p;
}
