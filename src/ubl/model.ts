/** The invoice the editor edits and the builder turns into UBL. Amounts are decimal strings. */
import type { VatCategory } from "@/tax/categories";

export type Party = {
  name: string;
  street: string;
  city: string;
  postalZone: string;
  /** ISO 3166-1 alpha-2, e.g. "BE". */
  country: string;
  /** VAT identifier with country prefix, e.g. "BE0000000097". */
  vatId?: string;
  /** Peppol electronic address (BT-34 / BT-49) and its EAS scheme, e.g. 0208. */
  endpointId: string;
  endpointScheme: string;
  /** Legal registration identifier (BT-30 / BT-47), optional. */
  legalId?: string;
};

export type Line = {
  name: string;
  /** Decimal string; may be negative (a returned item). */
  quantity: string;
  /** UN/ECE Rec 20 unit code, e.g. "C62" (one), "HUR" (hour). */
  unitCode: string;
  /** Net price per unit, decimal string, never negative (BR-27). */
  price: string;
  category: VatCategory;
  /** VAT rate in percent, decimal string. Must be 0 for Z, E and AE. */
  rate: string;
};

export type InvoiceDoc = {
  kind: "Invoice" | "CreditNote";
  number: string;
  /** YYYY-MM-DD */
  issueDate: string;
  dueDate?: string;
  currency: string;
  /** BT-10. Peppol requires this or an order reference (PEPPOL-EN16931-R003). */
  buyerReference: string;
  /** For a credit note: the invoice it corrects (BT-25). */
  precedingInvoice?: string;
  note?: string;
  seller: Party;
  buyer: Party;
  lines: Line[];
  /** Exemption reason text for category E (BR-E-10). */
  exemptionReason?: string;
  /** Credit transfer account (BT-84). */
  iban?: string;
};
