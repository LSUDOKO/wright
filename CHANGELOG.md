# Changelog

All notable changes are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
versions follow [SemVer](https://semver.org/).

## [Unreleased]

### Added

- Project foundation: Next.js 16 App Router, strict TypeScript, Tailwind, ESLint, Prettier, Vitest,
  fast-check, Playwright.
- Validation layer 1: official CEN EN 16931 and Peppol BIS 3.0.21 Schematron compiled to SaxonJS
  SEF, `POST /api/validate` with DOCTYPE/size guards.
- Validation layer 2: KoSIT validator 1.6.3 as the CI oracle, with an agreement check (`pnpm oracle`).
- Pinned, SHA-256-verified artifact download (`pnpm artifacts`).
- CI: lint, types, format, unit tests, build, E2E, oracle, `tax-guard`.
- Validation runs in a worker thread with a 30 s timeout and a small queue (503 / Retry-After
  when busy), so a slow document never blocks other requests.
- `tax-guard` runs as `pull_request_target` from the base branch; a push touching `src/tax/**`
  after approval withdraws the `tax-approved` label.
- AGENTS.md project rules, contribution docs, issue and PR templates.
- Money as exact scaled-bigint decimals; the only rounding (half away from zero) in
  `src/money/round.ts`.
- VAT breakdown and document totals for categories S, Z, E and AE (BR-CO-10, BR-CO-13 to
  BR-CO-17).
- Peppol BIS 3.0 Invoice and CreditNote builder; a property test builds random documents and
  requires both official rule sets to pass. Builder-generated BR-CO-14 fixture.
- Factory automation (see `docs/factory/README.md`): `pnpm coverage` writes `coverage.json` and
  `docs/factory/coverage.svg` from the official rule IDs in the pinned XSLTs; `pnpm rules-to-issues`
  turns uncovered rules into `rule` issues (dry run unless `--apply`, idempotent);
  `.github/workflows/agent.yml` runs Claude Code on issues labelled `ready-for-agent`, with a limit
  of 2 failed attempts before `needs-human`.
