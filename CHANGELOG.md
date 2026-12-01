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
- AGENTS.md project rules, contribution docs, issue and PR templates.
