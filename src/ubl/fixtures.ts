/** Builder inputs behind the generated fixtures in fixtures/rules/. Synthetic data only. */
import type { InvoiceDoc } from "./model";
import { sampleInvoice } from "./sample";

/** Four VAT breakdown rows (S 21 %, S 6 %, Z, E): fixtures/rules/BR-CO-14/valid.xml. */
export function multiCategoryInvoice(): InvoiceDoc {
  return {
    ...sampleInvoice(),
    number: "NW-2026-0014",
    exemptionReason: "Exempt under a synthetic test article",
    lines: [
      { name: "Design work", quantity: "7.5", unitCode: "HUR", price: "82.40", category: "S", rate: "21" },
      {
        name: "Printed booklets",
        quantity: "120",
        unitCode: "C62",
        price: "1.3375",
        category: "S",
        rate: "6",
      },
      { name: "Export shipping", quantity: "1", unitCode: "C62", price: "45.00", category: "Z", rate: "0" },
      { name: "Training session", quantity: "1", unitCode: "C62", price: "300.00", category: "E", rate: "0" },
      {
        name: "Returned booklets",
        quantity: "-10",
        unitCode: "C62",
        price: "1.3375",
        category: "S",
        rate: "6",
      },
    ],
  };
}

/** Plain invoice whose Seller name (BT-27) is written as RegistrationName: fixtures/rules/BR-06/valid.xml. */
export function sellerNameInvoice(): InvoiceDoc {
  return { ...sampleInvoice(), number: "NW-2026-0006" };
}

/** Plain invoice; the builder always writes the Seller postal address (BG-5): fixtures/rules/BR-08/valid.xml. */
export function sellerAddressInvoice(): InvoiceDoc {
  return { ...sampleInvoice(), number: "NW-2026-0108" };
}

/** Plain invoice; the builder always writes the Specification identifier (BT-24): fixtures/rules/BR-01/valid.xml. */
export function specificationIdInvoice(): InvoiceDoc {
  return { ...sampleInvoice(), number: "NW-2026-0101" };
}

/** Plain invoice; the builder writes the Invoice number (BT-1) as cbc:ID: fixtures/rules/BR-02/valid.xml. */
export function invoiceNumberInvoice(): InvoiceDoc {
  return { ...sampleInvoice(), number: "NW-2026-0102" };
}

/** Plain invoice; the builder writes the Invoice issue date (BT-2) as cbc:IssueDate: fixtures/rules/BR-03/valid.xml. */
export function issueDateInvoice(): InvoiceDoc {
  return { ...sampleInvoice(), number: "NW-2026-0103" };
}

/** Plain invoice; the builder always writes the Invoice type code (BT-3) as cbc:InvoiceTypeCode 380: fixtures/rules/BR-04/valid.xml. */
export function invoiceTypeCodeInvoice(): InvoiceDoc {
  return { ...sampleInvoice(), number: "NW-2026-0104" };
}

/** Plain invoice; the builder writes the Invoice currency code (BT-5) as cbc:DocumentCurrencyCode EUR: fixtures/rules/BR-05/valid.xml. */
export function currencyCodeInvoice(): InvoiceDoc {
  return { ...sampleInvoice(), number: "NW-2026-0105" };
}

/** Credit note with a due date and no IBAN: fixtures/rules/BR-61/valid.xml (payment terms, no PaymentMeans). */
export function creditNoteWithTerms(): InvoiceDoc {
  return {
    ...sampleInvoice(),
    kind: "CreditNote",
    number: "NW-2026-CN-0001",
    precedingInvoice: "NW-2026-0001",
    iban: "",
  };
}
