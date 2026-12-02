/**
 * Builds a Peppol BIS Billing 3.0 UBL 2.1 Invoice or CreditNote from an InvoiceDoc.
 * Amounts come from src/tax/breakdown.ts; this module only formats them.
 */
import { format, parseDec } from "@/money/decimal";
import { REVERSE_CHARGE } from "@/tax/categories";
import { totals, type BreakdownRow } from "@/tax/breakdown";
import type { InvoiceDoc, Line, Party } from "./model";

const NS = {
  Invoice: "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2",
  CreditNote: "urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2",
  cac: "urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2",
  cbc: "urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2",
};

/** PEPPOL-EN16931-R004 / R007: Peppol BIS 3.0 specification and business process identifiers. */
const CUSTOMIZATION_ID = "urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0";
const PROFILE_ID = "urn:fdc:peppol.eu:2017:poacc:billing:01:1.0";

/** XML 1.0 allows tab, LF and CR but no other C0 control (and not U+FFFE/U+FFFF). */
function xmlChar(c: string): boolean {
  const n = c.codePointAt(0) ?? 0;
  return n >= 0x20 ? n !== 0xfffe && n !== 0xffff : n === 0x9 || n === 0xa || n === 0xd;
}

/** Escapes text for XML and drops characters XML 1.0 forbids (pasted text, e.g. Word's vertical tab, can carry them). */
function esc(s: string): string {
  return [...s]
    .filter(xmlChar)
    .join("")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** PEPPOL-EN16931-R008: never write an empty element, so optional values are skipped when blank. */
function el(name: string, value: string | undefined, attrs = ""): string {
  if (value === undefined || value.trim() === "") return "";
  return `<${name}${attrs}>${esc(value.trim())}</${name}>`;
}

const amt = (name: string, value: string, currency: string) =>
  el(name, value, ` currencyID="${esc(currency)}"`);

/**
 * BR-06 / BR-07: the Seller name (BT-27) and Buyer name (BT-44) are written as
 * PartyLegalEntity/RegistrationName; docProblems() blocks a blank name before building.
 */
function party(p: Party, withLegalId: boolean): string {
  return `<cac:Party>${el("cbc:EndpointID", p.endpointId, ` schemeID="${esc(p.endpointScheme.trim())}"`)}<cac:PartyName>${el("cbc:Name", p.name)}</cac:PartyName><cac:PostalAddress>${el("cbc:StreetName", p.street)}${el("cbc:CityName", p.city)}${el("cbc:PostalZone", p.postalZone)}<cac:Country>${el("cbc:IdentificationCode", p.country)}</cac:Country></cac:PostalAddress>${
    p.vatId?.trim()
      ? `<cac:PartyTaxScheme>${el("cbc:CompanyID", p.vatId)}<cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>`
      : ""
  }<cac:PartyLegalEntity>${el("cbc:RegistrationName", p.name)}${withLegalId ? el("cbc:CompanyID", p.legalId) : ""}</cac:PartyLegalEntity></cac:Party>`;
}

/**
 * BR-E-10: an exempt breakdown carries an exemption reason.
 * BR-AE-10: a reverse-charge breakdown carries the reason code VATEX-EU-AE / text "Reverse charge".
 */
function exemption(row: BreakdownRow, doc: InvoiceDoc): string {
  if (row.category === "E") return el("cbc:TaxExemptionReason", doc.exemptionReason);
  if (row.category === "AE")
    return (
      el("cbc:TaxExemptionReasonCode", REVERSE_CHARGE.code) +
      el("cbc:TaxExemptionReason", REVERSE_CHARGE.text)
    );
  return "";
}

const taxCategory = (tag: string, category: string, rate: string, extra = "") =>
  `<cac:${tag}><cbc:ID>${category}</cbc:ID><cbc:Percent>${rate}</cbc:Percent>${extra}<cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:${tag}>`;

function line(l: Line, i: number, net: string, doc: InvoiceDoc): string {
  const kind = doc.kind === "Invoice" ? "Invoice" : "CreditNote";
  const qtyTag = kind === "Invoice" ? "cbc:InvoicedQuantity" : "cbc:CreditedQuantity";
  const rate = l.category === "S" ? format(parseDec(l.rate)) : "0";
  return `<cac:${kind}Line><cbc:ID>${i + 1}</cbc:ID>${el(qtyTag, format(parseDec(l.quantity)), ` unitCode="${esc(l.unitCode)}"`)}${amt("cbc:LineExtensionAmount", net, doc.currency)}<cac:Item>${el("cbc:Name", l.name)}${taxCategory("ClassifiedTaxCategory", l.category, rate)}</cac:Item><cac:Price>${amt("cbc:PriceAmount", format(parseDec(l.price)), doc.currency)}</cac:Price></cac:${kind}Line>`;
}

/**
 * BR-61: credit transfer (code 30) needs the payee account, so PaymentMeans is written only with
 * an IBAN. A credit note has no document-level DueDate; without an IBAN its due date goes into
 * payment terms (BT-20), which also satisfies BR-CO-25.
 */
function paymentBlocks(doc: InvoiceDoc, root: "Invoice" | "CreditNote"): string {
  const iban = doc.iban?.replace(/\s+/g, "");
  const due = root === "CreditNote" ? doc.dueDate?.trim() : undefined;
  if (iban) {
    return `<cac:PaymentMeans><cbc:PaymentMeansCode>30</cbc:PaymentMeansCode>${el("cbc:PaymentDueDate", due)}${el("cbc:PaymentID", doc.number)}<cac:PayeeFinancialAccount>${el("cbc:ID", iban)}</cac:PayeeFinancialAccount></cac:PaymentMeans>`;
  }
  return due ? `<cac:PaymentTerms>${el("cbc:Note", `Payment due ${due}`)}</cac:PaymentTerms>` : "";
}

export function buildUbl(doc: InvoiceDoc): string {
  const t = totals(doc.lines, doc.currency);
  const c = doc.currency;
  const root = doc.kind;
  const typeCode = root === "Invoice" ? "cbc:InvoiceTypeCode" : "cbc:CreditNoteTypeCode";
  const subtotals = t.breakdown
    .map(
      (b) =>
        `<cac:TaxSubtotal>${amt("cbc:TaxableAmount", format(b.taxable), c)}${amt("cbc:TaxAmount", format(b.tax), c)}${taxCategory("TaxCategory", b.category, b.category === "S" ? format(b.rate) : "0", exemption(b, doc))}</cac:TaxSubtotal>`,
    )
    .join("");
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<${root} xmlns="${NS[root]}" xmlns:cac="${NS.cac}" xmlns:cbc="${NS.cbc}">` +
    `<cbc:CustomizationID>${CUSTOMIZATION_ID}</cbc:CustomizationID><cbc:ProfileID>${PROFILE_ID}</cbc:ProfileID>` +
    // BR-02: the Invoice number (BT-1); docProblems() blocks a blank number before building.
    el("cbc:ID", doc.number) +
    // BR-03: the Invoice issue date (BT-2); docProblems() blocks a blank or malformed date before building.
    el("cbc:IssueDate", doc.issueDate) +
    // Invoice only: UBL CreditNote has no DueDate element at document level.
    (root === "Invoice" ? el("cbc:DueDate", doc.dueDate) : "") +
    // BR-04: the Invoice type code (BT-3) is always written: 380 (commercial invoice) or 381 (credit note).
    `<${typeCode}>${root === "Invoice" ? "380" : "381"}</${typeCode}>` +
    el("cbc:Note", doc.note) +
    // BR-05: the Invoice currency code (BT-5); docProblems() blocks a currency outside CURRENCIES before building.
    el("cbc:DocumentCurrencyCode", c) +
    // PEPPOL-EN16931-R003: a buyer reference or an order reference must be present.
    el("cbc:BuyerReference", doc.buyerReference) +
    (doc.precedingInvoice?.trim()
      ? `<cac:BillingReference><cac:InvoiceDocumentReference>${el("cbc:ID", doc.precedingInvoice)}</cac:InvoiceDocumentReference></cac:BillingReference>`
      : "") +
    `<cac:AccountingSupplierParty>${party(doc.seller, true)}</cac:AccountingSupplierParty>` +
    `<cac:AccountingCustomerParty>${party(doc.buyer, true)}</cac:AccountingCustomerParty>` +
    paymentBlocks(doc, root) +
    `<cac:TaxTotal>${amt("cbc:TaxAmount", format(t.taxTotal), c)}${subtotals}</cac:TaxTotal>` +
    `<cac:LegalMonetaryTotal>${amt("cbc:LineExtensionAmount", format(t.lineExtension), c)}${amt("cbc:TaxExclusiveAmount", format(t.taxExclusive), c)}${amt("cbc:TaxInclusiveAmount", format(t.taxInclusive), c)}${amt("cbc:PayableAmount", format(t.payable), c)}</cac:LegalMonetaryTotal>` +
    doc.lines.map((l, i) => line(l, i, format(t.lineNets[i]), doc)).join("") +
    `</${root}>\n`;
  return xml;
}
