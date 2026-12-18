# Invoicewright — HETIC implementation scope

The current product is a founder invoice agent: agreed work terms become a source-backed proposal, then a founder-reviewed and explicitly approved invoice. [README](../README.md) is the submission narrative; [Architecture](ARCHITECTURE.md) describes the running modules.

## Scope

| Area                | Required behavior                                                                                        |
| ------------------- | -------------------------------------------------------------------------------------------------------- |
| Extraction          | One bounded Free-plan model call; strict commercial-field schema; exact-source evidence                  |
| Proposal review     | Stage without changing the draft; challenge, reject or explicitly apply                                  |
| Human judgment      | Founder chooses VAT and verifies customer, identifiers and commercial facts                              |
| Reliability         | Exact calculations; current-document rule verdicts; invalidation on edits/source/reset/reload/other tabs |
| Final checkpoint    | Current validation and explicit approval before local XML/PDF/review exports                             |
| Accessibility       | Keyless labeled sample/manual route, no required account, clear errors                                   |
| Submission evidence | Rubric map, architecture, truthful disclosure, time estimate/measurement protocol, privacy/limitations   |

## Verification and remaining work

Use [Testing](TESTING.md) for observed results, not historical counts. Genuine inference, the judge deployment, the new video, team eligibility and actual Devpost submission require separate verification; see [HUMAN_TODO](HUMAN_TODO.md).

## Constraints and risks

- Preserve existing money/tax/UBL code and protected-path approval rules.
- Exact quotes establish provenance, not semantic correctness or contractual truth.
- Browser-local approval is an accidental-export guard, not tamper-proof authentication.
- Runtime business-rule validation is not XSD or tax/legal certification.
- The existing zero-minor-unit VAT rounding concern remains unresolved; do not claim all-currency tax correctness.
- Provider availability/free quota and public-instance abuse limits must be verified in the judge environment.
- Declare reused components; repository creation alone does not certify eligibility.

No external publication or repository/account permission change is authorized by this file. Historical developer tooling and evidence are retained as provenance, not the submitted runtime agent.
