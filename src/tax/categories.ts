/** EN 16931 VAT category codes (UNCL5305 subset) supported by Invoicewright. */
export const VAT_CATEGORIES = {
  S: "Standard rate",
  Z: "Zero rated",
  E: "Exempt from VAT",
  AE: "Reverse charge",
} as const;

export type VatCategory = keyof typeof VAT_CATEGORIES;

/** BR-AE-10: reverse charge breakdowns carry this exemption reason code and text. */
export const REVERSE_CHARGE = { code: "VATEX-EU-AE", text: "Reverse charge" } as const;
