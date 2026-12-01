/** Result types shared by the validation engine, the API route and the UI. */

export type RuleSeverity = "error" | "warning";

export type RuleFailure = {
  /** Official business rule ID, e.g. "BR-CO-15" or "PEPPOL-EN16931-R003". */
  id: string;
  severity: RuleSeverity;
  /** The rule message exactly as the official artifact states it. */
  message: string;
  /** Simplified XPath of the element that failed, e.g. "/Invoice/TaxTotal/TaxSubtotal". */
  location: string;
  /** Which official rule set reported it. */
  layer: "EN16931" | "PEPPOL";
};

export type ValidationResult =
  | {
      ok: true;
      /** true when there are no error-level failures. Warnings do not make a document invalid. */
      valid: boolean;
      documentType: "Invoice" | "CreditNote";
      failures: RuleFailure[];
      /** Rule sets that ran, with versions. */
      ruleSets: string[];
      /** What this check does NOT cover, stated honestly. */
      scope: string;
      durationMs: number;
    }
  | {
      ok: false;
      /** Input was rejected before validation (too large, DOCTYPE, not well-formed, not UBL). */
      error: string;
      /** true when the server was busy or timed out: retrying later can succeed. */
      busy?: true;
    };
