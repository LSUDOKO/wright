# Testing and observed verification

## Commands

From the repository root:

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm format:check
pnpm test
pnpm exec playwright install chromium
pnpm build
pnpm test:e2e --workers=2
pnpm artifacts --oracle
pnpm oracle
```

The Chromium download is needed once for this Playwright version. Use the operating-system dependencies reported by Playwright if they are missing. Java 17+ is needed for the independent KoSIT oracle, not for normal browser use. Playwright starts the production app on port 3100 unless `E2E_BASE_URL` selects an already-running environment.

## Local observations — December 18, 2026

| Check                                                                             | Observed result                                                                                                                                  |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Frozen dependency install and pinned artifacts                                    | Passed                                                                                                                                           |
| Lint, type checking and whole-project formatting                                  | Passed                                                                                                                                           |
| Unit/property/API suite                                                           | 107 tests passed across 13 files                                                                                                                 |
| Production build                                                                  | Passed                                                                                                                                           |
| Production dependency audit (`pnpm audit --prod`)                                 | No known vulnerabilities reported                                                                                                                |
| Browser/accessibility/API regression suite                                        | 21 tests passed, including the expanded race-condition checks                                                                                    |
| Independent KoSIT comparison                                                      | 29 documents, 0 problems                                                                                                                         |
| Separate development-app browser run                                              | Rejection, application with human VAT, quantity correction, official validation, approval, XML/PDF/review downloads and edit invalidation passed |
| Desktop/mobile inspection                                                         | Screenshots inspected; no browser page errors or horizontal mobile overflow in the exercised workflow                                            |
| Unconfigured live-model route                                                     | Returned 503; live button disabled; sample/manual flow remained usable                                                                           |
| Genuine free-model inference                                                      | Not run: no Groq key/Free-plan account was available                                                                                             |
| Remote CI, deployment, full-history secret scan, optional Go/accounts integration | Not reverified in this adaptation                                                                                                                |

The first browser attempt failed because this version's Chromium binary was missing. After `pnpm exec playwright install chromium`, the complete initial suite passed. This was an environment failure, not a passing app test.

## What the tests establish

- Strict proposals reject model-supplied VAT/totals, unsupported fields, malformed decimals, missing/duplicate/extra citations and facts not present in the quoted source.
- API tests use mocked responses to verify exactly one bounded call, free-plan configuration, model allow-listing, input limits, instance quotas, truncation, provider failures and usage reporting. They do not establish provider availability or model extraction quality.
- Browser tests exercise the real editor, official-rule validation, human VAT, rejection, approval-gated downloads, edits/reverts/reloads/resets, source changes, other-tab updates, stale proposals, exemption problems and validator outages.
- Additional race tests cover delayed validation, repeated validation and a confirmation changed during evidence hashing.
- Existing property tests cover exact decimal arithmetic and generated invoices; the oracle independently checks fixture expectations and rule IDs against the reference validator.
- Accessibility tests check WCAG A/AA violations on the homepage, editor, standalone validator and a failing verdict. Automated accessibility checks are not a complete usability study.

Exact source matching establishes provenance, not semantic correctness or contractual truth. Passing fixtures do not prove every tax/currency/jurisdiction case; the existing zero-minor-unit VAT rounding concern remains unresolved. Runtime validation is business-rule validation, not XSD or legal/tax certification.

## Live-inference and release evidence

The keyless fixture is deliberately labeled **not live AI**, with zero calls/tokens. A genuine submission run must use a confirmed Free-plan account and show actual proposal sources, reported usage, human judgment and final exports. Do not relabel mocked tests or automated runtime duration as model quality or founder time saved.

The optional Go API needs separate database/auth integration verification if enabled. Local passing checks do not certify the existing deployment, remote CI or actual Devpost submission. See [HUMAN_TODO](HUMAN_TODO.md) for the remaining release checks.
