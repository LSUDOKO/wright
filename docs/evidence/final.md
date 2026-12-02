# Final 3 days: finalize your software factory

**Status: PARTIAL.** The project, the README and the fresh-setup check are done. The fresh-ticket
factory run (step 1) has **not** been run: the author does it, because the agent workflow needs the
`ANTHROPIC_API_KEY` secret and the Claude GitHub App (see `docs/HUMAN_TODO.md`, items 2–4).
Nothing below has been posted.

## Step 2: fresh setup (done, 2026-12-02)

A clean `git clone` of `main` was set up by following only the README, on the author's machine:

| Step                                                            | Result                                                                                                                                                           |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node 22.22.2, pnpm 11.11.0 via corepack, Java 27                | meet the README's prerequisites                                                                                                                                  |
| `pnpm install`                                                  | slow network: two default attempts timed out fetching tarballs; `pnpm install --prefer-offline --network-concurrency 2 --fetch-timeout 300000` finished in 1m46s |
| `pnpm dev`                                                      | downloaded and SHA-256-checked the pinned artifacts, compiled the SEF files, ready on :3000                                                                      |
| `GET /`, `/new`, `/validate`                                    | 200, 200, 200                                                                                                                                                    |
| `POST /api/validate` with `fixtures/rules/BR-CO-15/invalid.xml` | `{"ok":true,"valid":false,"ids":["BR-CO-15"]}`                                                                                                                   |
| `pnpm lint && pnpm typecheck && pnpm test`                      | `Tests 45 passed (45)`                                                                                                                                           |
| `pnpm build && pnpm test:e2e`                                   | `13 passed (6.9s)`                                                                                                                                               |
| `pnpm artifacts --oracle && pnpm oracle`                        | `15 documents, 0 problem(s)`                                                                                                                                     |

Fixed in the guide afterwards: E2E needs the Playwright browser (`pnpm exec playwright install
chromium`). It only passed because Chromium was already cached on the machine; CI installs it
explicitly. Still manual: nothing else.

## Draft reply (Discussion #23)

```markdown
## My project

Repository link (accessible to the judges): https://github.com/LSUDOKO/wright
What the project does and how it works: Invoicewright creates EN 16931 / Peppol BIS 3.0 e-invoices (UBL XML + PDF) for freelancers and small businesses and checks any UBL invoice against the official business rules, by rule ID. Two validation layers run the same official Schematron: SaxonJS in the app, and the KoSIT reference validator in CI; CI fails if they disagree. It is built by "the Wrightshop" factory: the backlog comes from the official rule IDs (`pnpm coverage`, `pnpm rules-to-issues`), an agent works one labelled ticket into one PR, and the definition of done is CI (lint, types, unit/property tests, E2E, axe, KoSIT oracle) plus a Qodo review with no valid High/Medium findings, plus a human `tax-approved` label for anything under `src/tax/`.
What I built or improved during the challenge: everything in the repo (PRs #2–#26): validator in two layers, check page, money/VAT/UBL builder, invoice editor with XML + PDF, factory automation, CodeQL, accessibility checks, evidence for days 1–20.
Any assistance I received: Claude Code wrote most of the code under AGENTS.md; Qodo reviewed every PR (local CLI and hosted). I decided scope, approvals and merges. Each PR has an "AI-written / human-decided" section.

## My factory run

Fresh ticket: INCOMPLETE: <issue link once run>
Tests, Qodo review, and PR link (or where the run stopped): INCOMPLETE: <PR link>
Where I stepped in: <fill in>

## Fresh setup

README or setup guide: https://github.com/LSUDOKO/wright#quick-start
What worked from a clean checkout, what I fixed, and what still needs a manual step: a clean clone followed the README: install, `pnpm dev`, all pages and the API, 45 unit tests, 13 E2E tests, oracle 15 documents / 0 problems. Fixed: the Playwright browser install step was missing from the README. Manual: none beyond the README.
Optional demo or links to earlier challenge submissions: https://invoicewright.vercel.app · evidence for every day in docs/evidence/
```
