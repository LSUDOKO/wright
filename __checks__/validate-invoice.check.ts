import { readFileSync } from "node:fs";
import { ApiCheck, AssertionBuilder, EmailAlertChannel } from "checkly/constructs";

// Capability: the deployed validator tells an exact VAT total apart from one that is one cent off.
// Both documents are the committed synthetic BR-CO-14 fixtures (made-up parties, see scenario.json).
// Paths are relative to the repo root, where the Checkly CLI runs.
const BASE_URL = process.env.INVOICEWRIGHT_URL ?? "https://invoicewright.vercel.app";
const VALID = readFileSync("fixtures/rules/BR-CO-14/valid.xml", "utf8");
const ONE_CENT_OFF = readFileSync("fixtures/rules/BR-CO-14/invalid.xml", "utf8");

/** BT-110 (invoice total VAT) is the first TaxAmount in the document. */
function totalVat(xml: string): string | undefined {
  return /<cbc:TaxAmount currencyID="EUR">([0-9.]+)<\/cbc:TaxAmount>/.exec(xml)?.[1];
}

// Fail at `checkly test` / `checkly deploy` time if a fixture drifts, so the monitor keeps
// asserting what its name says.
if (totalVat(VALID) !== "138.61" || totalVat(ONE_CENT_OFF) !== "138.62") {
  throw new Error("BR-CO-14 fixtures changed: expected total VAT 138.61 (valid) and 138.62 (invalid).");
}

// The alert address is not committed. Without CHECKLY_ALERT_EMAIL no alert channel is attached,
// so set it on every `checkly deploy`.
const alertEmail = process.env.CHECKLY_ALERT_EMAIL;
const alertChannels = alertEmail
  ? [new EmailAlertChannel("invoicewright-alert-email", { address: alertEmail })]
  : undefined;

const request = (body: string) => ({
  method: "POST" as const,
  url: `${BASE_URL}/api/validate`,
  headers: [{ key: "Content-Type", value: "application/xml" }],
  bodyType: "RAW" as const,
  body,
});

new ApiCheck("validate-known-invoice", {
  name: "Validator accepts the known invoice (total VAT 138.61)",
  alertChannels,
  degradedResponseTime: 5000,
  maxResponseTime: 15000,
  request: {
    ...request(VALID),
    assertions: [
      AssertionBuilder.statusCode().equals(200),
      AssertionBuilder.jsonBody("$.ok").equals(true),
      AssertionBuilder.jsonBody("$.valid").equals(true),
      AssertionBuilder.jsonBody("$.documentType").equals("Invoice"),
    ],
  },
});

new ApiCheck("validate-vat-total-one-cent-off", {
  name: "Validator rejects total VAT 138.62 with BR-CO-14",
  alertChannels,
  degradedResponseTime: 5000,
  maxResponseTime: 15000,
  request: {
    ...request(ONE_CENT_OFF),
    assertions: [
      AssertionBuilder.statusCode().equals(200),
      AssertionBuilder.jsonBody("$.ok").equals(true),
      AssertionBuilder.jsonBody("$.valid").equals(false),
      // Failure order is not meaningful, so match the rule anywhere in the body, as an error
      // (a warning would leave the VAT total unenforced). The API serialises id, then severity.
      AssertionBuilder.textBody().contains('"id":"BR-CO-14","severity":"error"'),
    ],
  },
});
