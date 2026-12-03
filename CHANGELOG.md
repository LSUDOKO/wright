# Changelog

All notable changes are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
versions follow [SemVer](https://semver.org/).

## [Unreleased]

### Added

- BR-08 (Seller postal address, BG-5): builder-generated fixture under `fixtures/rules/BR-08/`
  (invalid = no seller `cac:PostalAddress`, judged by both layers because UBL's XML Schema makes it
  optional), a property test that every generated invoice and credit note, with random printable-ASCII
  street, city and postcode values of up to 30 characters (blank included), carries exactly one seller
  address and passes BR-08, and a test that a
  document without one fails BR-08 (#74).
- `JUDGES.md`: every README claim mapped to the code and a command that checks it.
- `pnpm qodo-stats` (`factory/scripts/qodo-stats.sh`): counts Qodo findings across PRs by status
  and action level, so the README numbers can be reproduced.
- Docs pages: `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/TESTING.md`, `docs/DEPLOYMENT.md`,
  `docs/INTEGRATIONS.md`, `docs/ROADMAP.md`, `docs/BUSINESS.md`.
- README walkthrough GIFs and Qodo review screenshots under `docs/img/`.

### Changed

- README rewritten for the final submission: walkthrough, factory run, how Qodo is used, measured
  numbers, where a human stepped in, and known limitations.

### Added

- BR-05 (Invoice currency code, BT-5): builder-generated fixture under `fixtures/rules/BR-05/`
  (invalid = no `cbc:DocumentCurrencyCode`, judged by both layers because UBL's XML Schema makes it
  optional), a property test that every generated invoice and credit note in every offered currency
  carries exactly one matching currency code and passes BR-05, and a test that a document without
  one fails BR-05 (#35).
- BR-04 (Invoice type code, BT-3): builder-generated fixture under `fixtures/rules/BR-04/` (invalid =
  no `cbc:InvoiceTypeCode`, judged by both layers because UBL's XML Schema makes it optional), a
  property test that every generated invoice and credit note carries exactly one type code (380 / 381)
  and passes BR-04, and a test that a document without one fails BR-04 (#34).
- BR-03 (Invoice issue date, BT-2): builder-generated fixture under `fixtures/rules/BR-03/` (invalid =
  no `cbc:IssueDate`, app-only because UBL's XML Schema rejects it before KoSIT runs Schematron), a
  property test that any real calendar issue date passes BR-03, and a test that a blank one is
  blocked (#33).
- BR-02 (Invoice number, BT-1): builder-generated fixture under `fixtures/rules/BR-02/` (invalid =
  empty `cbc:ID`, judged by both layers), a property test that any non-blank invoice number passes
  BR-02, and a test that a blank one is blocked (#32).
- BR-01 fixture (#29). `pnpm oracle` accepts an `appOnly` invalid file for rules KoSIT can never
  see fail (it only checks documents with a Peppol CustomizationID); the oracle verifies it really
  skipped the file and that the in-app validator reports the rule.

### Added

- BR-06 (Seller name, BT-27): builder-generated fixture under `fixtures/rules/BR-06/`, a property
  test that any non-blank seller name passes BR-06, and a test that a blank one is blocked (#36).

## [0.3.0] - 2026-12-02

### Added

- Factory automation (see `docs/factory/README.md`): `pnpm coverage` writes `coverage.json` and
  `docs/factory/coverage.svg` from the official rule IDs in the pinned XSLTs; `pnpm rules-to-issues`
  turns uncovered fatal rules into `rule` issues (dry run unless `--apply`, idempotent);
  `.github/workflows/agent.yml` runs Claude Code on issues a maintainer labels `ready-for-agent`,
  with a limit of 2 failed attempts before `needs-human` (#20).
- Automated WCAG 2.1 A/AA checks (axe) in the E2E suite on every page and on a failing verdict (#22).
- `validate-invoice` project skill for coding agents (`.claude/skills/`) (#24).
- Checkly checks as code for the deployed validator (`__checks__/`, not yet deployed) (#24).
- Challenge evidence for days 1–20 in `docs/evidence/` (#23, #24).
- README with real screenshots, the factory diagram and the coverage chart (#26).

### Changed

- Header, footer and pages share one container width (#26).

## [0.2.0] - 2026-12-02

### Added

- Money as exact scaled-bigint decimals; the only rounding (half away from zero) in
  `src/money/round.ts` (#14).
- VAT breakdown and document totals for categories S, Z, E and AE (BR-CO-10, BR-CO-13 to
  BR-CO-17) (#14).
- Peppol BIS 3.0 Invoice and CreditNote builder; a property test builds random documents and
  requires both official rule sets to pass. Builder-generated BR-CO-14 fixture (#14).
- CodeQL code scanning on push, pull request and weekly (#16).
- Invoice editor (`/new`): live totals and VAT breakdown, rule-cited blocking problems, XML and PDF
  download, a check against the official rules, drafts kept in the browser (#18).
- PDF: width-based wrapping and a repeated table header on continuation pages (#18).

## [0.1.0] - 2026-12-01

### Added

- Project foundation: Next.js 16 App Router, strict TypeScript, Tailwind, ESLint, Prettier, Vitest,
  fast-check, Playwright; AGENTS.md project rules, contribution docs, issue and PR templates (#2).
- Validation layer 1: official CEN EN 16931 and Peppol BIS 3.0.21 Schematron compiled to SaxonJS
  SEF, `POST /api/validate` with DOCTYPE/size guards, in a worker thread with a 30 s timeout and a
  small queue (503 / Retry-After when busy) (#2).
- Validation layer 2: KoSIT validator 1.6.3 as the CI oracle, with an agreement check
  (`pnpm oracle`); pinned, SHA-256-verified artifact download (`pnpm artifacts`) (#2).
- CI: lint, types, format, unit tests, build, E2E, oracle, `tax-guard` (`pull_request_target`
  from the base branch; a push touching `src/tax/**` after approval withdraws `tax-approved`) (#2).
- Check an invoice (`/validate`): paste or upload UBL, results by official rule ID (#11).

[Unreleased]: https://github.com/LSUDOKO/wright/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/LSUDOKO/wright/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/LSUDOKO/wright/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/LSUDOKO/wright/releases/tag/v0.1.0
