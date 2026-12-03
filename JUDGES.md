# For judges: claim → code → proof

Every claim in the README, where it lives in the code, and how to check it yourself. Outputs are
from real runs on 2026-12-02; links go to the real PRs, issues and CI runs.

## The product

| Claim                                                     | Code                                                                       | How to check                                                                                                                                                                     |
| --------------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every failure is named by its official rule ID            | `src/validate/engine.ts`, `src/app/api/validate/route.ts`                  | `curl -s -X POST -H 'Content-Type: application/xml' --data-binary @fixtures/rules/BR-CO-15/invalid.xml localhost:3000/api/validate \| jq -c '[.failures[].id]'` → `["BR-CO-15"]` |
| The official rules run in the app (SaxonJS, compiled SEF) | `src/validate/engine.ts`, `src/validate/worker-pool.ts`                    | `pnpm artifacts` downloads and SHA-256-checks the files in `artifacts/artifacts.lock.json`, then compiles them                                                                   |
| Two layers agree (SaxonJS and the KoSIT validator)        | `factory/scripts/oracle.ts`, CI job `oracle` in `.github/workflows/ci.yml` | `pnpm artifacts --oracle && pnpm oracle` (needs Java 17+) → `N documents, 0 problem(s)`                                                                                          |
| Money is integer minor units, rounded in one place        | `src/money/round.ts`, `src/money/decimal.ts`, `src/money/currency.ts`      | `pnpm test` (property tests in `src/money/money.test.ts`)                                                                                                                        |
| VAT breakdown and totals follow BR-CO-10..17, BR-S-08     | `src/tax/breakdown.ts` (rule IDs in comments)                              | `pnpm test` (`src/tax/breakdown.test.ts`)                                                                                                                                        |
| UBL 2.1 Invoice and CreditNote, Peppol CustomizationID    | `src/ubl/build.ts`                                                         | Download XML in `/new`, then paste it in `/validate` → passes                                                                                                                    |
| A verdict belongs to the exact document checked           | `src/app/new/editor.tsx`, `src/app/validate/`                              | `e2e/validate-page.spec.ts`: edit one character and the verdict is gone                                                                                                          |
| "Not legal or tax advice" next to every verdict           | editor and check page                                                      | `e2e/editor.spec.ts`, `e2e/validate-page.spec.ts` assert it                                                                                                                      |
| XXE and entity expansion rejected, 2 MB cap               | `src/validate/engine.ts:90`                                                | `src/validate/engine.test.ts`, `src/app/api/validate/route.test.ts`                                                                                                              |
| Accessible (WCAG 2.1 A/AA, axe)                           | `e2e/a11y.spec.ts`                                                         | `pnpm build && pnpm test:e2e`                                                                                                                                                    |
| Optional accounts: Go API scoped by user id               | `backend/api.go` (routes at lines 78–83)                                   | `(cd backend && go test ./...)`; CI job "Go API (vet, tests against Postgres)"                                                                                                   |

## The factory

| Claim                                                    | Code or record                                                                                        | How to check                                                                           |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| The backlog comes from the official rules                | `factory/scripts/coverage.ts`, `factory/scripts/rules-to-issues.ts`                                   | `pnpm coverage` → `total: 9/1144 covered`; `pnpm rules-to-issues` (dry run by default) |
| One fixture folder per rule                              | `fixtures/rules/<RULE-ID>/` with `valid.xml`, `invalid.xml`, `scenario.json`                          | `ls fixtures/rules` → BR-01..BR-06, BR-61, BR-CO-14, BR-CO-15                          |
| The agent has a fixed prompt and tool allow-list         | `.github/workflows/agent.yml`                                                                         | Read the `prompt:` block and `allowedTools`                                            |
| A fresh ticket went through the factory                  | [#36](https://github.com/LSUDOKO/wright/issues/36) → [#37](https://github.com/LSUDOKO/wright/pull/37) | Timings, turns and outputs in [docs/evidence/final.md](docs/evidence/final.md)         |
| The agent stops at a real blocker instead of faking a PR | [#29 comment](https://github.com/LSUDOKO/wright/issues/29#issuecomment-7336517713)                    | No PR was opened for #29                                                               |
| VAT code needs a human                                   | `.github/workflows/tax-guard.yml` (required check), Qodo approval guard                               | [Day 14 evidence](docs/evidence/day-14.md); a push to `src/tax/**` removes the label   |
| Definition of done                                       | [docs/factory/quality-gate.md](docs/factory/quality-gate.md)                                          | Required checks on `main`: `ci`, `tax-guard`                                           |

## Qodo

| Claim                                                         | Proof                                                                                                                                                                              |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 120 findings on 20 shipped PRs, 108 implemented               | `pnpm qodo-stats --exclude 49` (runs `qodo read pr-review-session findings` on every PR; #49 is a closed experiment)                                                               |
| All 21 `action_required` findings on shipped PRs implemented  | Same command: `action_required by status: 21 implemented`                                                                                                                          |
| Findings change the design, not just the code                 | PR [#53](https://github.com/LSUDOKO/wright/pull/53) body: three findings on the first approach, then a redesign; [screenshot](docs/img/qodo/pr53-high-rule-violation.png)          |
| Repo rules and review instructions in Qodo                    | [rules](docs/evidence/img/day-05-qodo-rules.jpg), [instructions before](docs/evidence/img/day-11-qodo-config-before.jpg) / [after](docs/evidence/img/day-11-qodo-config-after.jpg) |
| Same code, reviewed before and after the instructions         | PR #49 re-reviews the exact code of #14: [docs/evidence/day-11.md](docs/evidence/day-11.md)                                                                                        |
| Qodo workflow auto-approves low-risk PRs, guards `src/tax/**` | [workflow](docs/evidence/img/day-14-qodo-workflow-created.jpg), [guard](docs/evidence/img/day-14-qodo-guard-src-tax.jpg), [PR #62 approval](docs/img/qodo/pr62-approved.png)       |

## Test runs (local, 2026-12-02)

```
pnpm lint                 # clean
pnpm typecheck            # clean
pnpm format:check         # All matched files use Prettier code style!
pnpm test                 # Test Files 10 passed (10), Tests 83 passed (83)
pnpm build && pnpm test:e2e   # 13 passed
(cd backend && go test ./...) # ok github.com/LSUDOKO/wright/backend
pnpm coverage             # EN16931: 9/979 covered (2 app-only); PEPPOL: 0/165; total: 9/1144
```

CI runs the same on every PR: [Actions](https://github.com/LSUDOKO/wright/actions/workflows/ci.yml).

## What is not done

See [README → Measured, not claimed](README.md#measured-not-claimed) (rule coverage and the open
Qodo findings) and [README → Where a human stepped in](README.md#where-a-human-stepped-in).
