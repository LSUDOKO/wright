# AGENTS.md — Invoicewright

Invoicewright is a web app for freelancers and small businesses to create EN 16931 / Peppol BIS
Billing 3.0 e-invoices (UBL 2.1 XML + PDF) and to check any UBL invoice against the official
business rules. It is built by **the Wrightshop**: an agent software factory whose backlog comes
from the official business rules and whose definition of done is the official validator.

Anonymous and stateless by default: drafts live in the browser (localStorage) and validation stores
nothing. Optional accounts (Clerk) save invoices through the Go API in `backend/` (Neon Postgres).
They are on only when their env vars are set. The Go API never computes tax or money; that stays
in `src/tax` behind the protected path.

## Layout

| Path                     | What lives there                                                          |
| ------------------------ | ------------------------------------------------------------------------- |
| `src/money/`             | Integer minor-unit money, ISO 4217 exponents, the one rounding place      |
| `src/tax/`               | VAT categories S/Z/E/AE and the VAT breakdown — **protected path**        |
| `src/ubl/`               | UBL 2.1 Invoice / CreditNote builder and parser                           |
| `src/pdf/`               | PDF rendering                                                             |
| `src/validate/`          | Runs the official Schematron rules (SaxonJS, compiled SEF)                |
| `src/app/`               | Next.js App Router pages and API routes                                   |
| `src/accounts/`          | Optional sign-in (Clerk) and calls to the Go API                          |
| `backend/`               | Go API: saved invoices in Neon Postgres (`go test ./...`)                 |
| `fixtures/rules/<RULE>/` | One folder per business rule: `valid.xml`, `invalid.xml`, `scenario.json` |
| `factory/`               | Factory scripts (artifacts, oracle, coverage, rules-to-issues)            |
| `artifacts/`             | Downloaded validation artifacts. Never committed; only the lock file      |

## Setup and verification

```bash
pnpm install
pnpm artifacts            # download pinned artifacts (SHA-256 checked), compile to SEF
pnpm dev                  # http://localhost:3000
pnpm lint && pnpm typecheck && pnpm format:check
pnpm test                 # unit + property tests (Vitest + fast-check)
pnpm build && pnpm test:e2e   # Playwright E2E against the production build
pnpm artifacts --oracle && pnpm oracle   # needs Java 17+: compare with the KoSIT validator
```

A change is done when all of the above pass, CI is green, and the Qodo review on the current head
commit has no valid High/Medium findings (see `docs/factory/quality-gate.md`).

## Project rules

1. **Integer money.** Applies to everything under `src/**`. Every monetary amount is an integer
   number of minor units (cents) of its ISO 4217 currency, or an exact scaled bigint decimal
   (`src/money/decimal.ts`) before rounding; never store or compute money in floating point, and
   never call `toFixed`, `Math.round` or `parseFloat` on an amount.
   _Why:_ floats produce one-cent errors, and one cent is enough to fail BR-CO-10 to BR-CO-16.

2. **One rounding place.** Applies to `src/money/`, `src/tax/`, `src/ubl/`. Rounding happens only in
   `src/money/round.ts`. Other modules call it; they never round themselves.
   _Why:_ EN 16931 totals must reconcile line by line; rounding in two places makes them drift.

3. **Cite the rule.** Applies to `src/tax/**` and `src/ubl/**`. Any function that implements a
   business rule names the rule ID(s) in a comment (e.g. `// BR-CO-15`), and the PR description
   quotes the rule text. _Why:_ reviewers (human and Qodo) must be able to check the code against
   the official rule, not against the author's memory of it.

4. **The validator is the judge.** Applies to any change that alters generated XML. Add or update a
   fixture under `fixtures/rules/<RULE-ID>/` and make sure `pnpm oracle` passes: both validation
   layers agree and the expectation in `scenario.json` holds. _Why:_ our own unit tests can share
   our misunderstanding of a rule; the official validator cannot.
   Only exception: an invalid file the oracle can never judge (the rule guards KoSIT's scenario
   match, e.g. BR-01, or the XML Schema already rejects the document) may set `appOnly` with the
   reason; `pnpm oracle` then checks that KoSIT really skipped it and the app reports the rule.

5. **Synthetic data only.** Applies to fixtures, tests, examples, screenshots and docs. Use made-up
   parties (e.g. "Northwind Studio BV", VAT `BE0000000097`). Never real companies, real VAT
   numbers, IBANs or personal data. _Why:_ privacy, and the hackathon rules.

6. **A verdict belongs to its document.** Applies to `src/app/**`. A validation result, rule
   problem or "ready to download" state on screen must belong to the exact XML or draft that was
   checked. An edit, upload or other-tab change clears it, and a late response for older input is
   dropped. _Why:_ a stale PASS for an edited invoice is the worst error this app can show
   (Qodo 327a4676 on #11 and a1e9adfb on #18: the same bug shipped twice).

## Protected path

`src/tax/**` changes need a human to add the `tax-approved` label (CI job `tax-guard`). Agents
never add that label and never set `ready-for-agent` on issues.

## Working agreement for agents

- One ticket = one branch (`rule/br-co-15-…`, `feat/…`, `fix/…`) = one PR that closes it.
- Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `ci:`).
- PR description: ticket link, acceptance criteria with rule IDs and rule text, test evidence
  (real command output), validator result, Qodo review status, and an "AI-written / human-decided"
  section.
- Never fabricate test output, reviews or screenshots. If something is blocked, say so.
- Show "Not legal or tax advice" next to every validation result.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
