# For judges: claim → code → proof

Every claim in the README, where it lives in the code, and how to check it yourself. Outputs are
from real runs on 2026-12-02; links go to the real PRs, issues and CI runs.

## The product

| Claim                                                     | Code                                                                       | How to check                                                                                                            |
| --------------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Every failure is named by its official rule ID            | `src/validate/engine.ts`, `src/app/api/validate/route.ts`                  | `curl -s -X POST --data-binary @fixtures/rules/BR-CO-15/invalid.xml localhost:3000/api/validate` → `"ids":["BR-CO-15"]` |
| The official rules run in the app (SaxonJS, compiled SEF) | `src/validate/engine.ts`, `src/validate/worker-pool.ts`                    | `pnpm artifacts` downloads and SHA-256-checks the files in `artifacts/artifacts.lock.json`, then compiles them          |
| Two layers agree (SaxonJS and the KoSIT validator)        | `factory/scripts/oracle.ts`, CI job `oracle` in `.github/workflows/ci.yml` | `pnpm artifacts --oracle && pnpm oracle` (needs Java 17+) → `N documents, 0 problem(s)`                                 |
| Money is integer minor units, rounded in one place        | `src/money/round.ts`, `src/money/decimal.ts`, `src/money/currency.ts`      | `pnpm test` (property tests in `src/money/money.test.ts`)                                                               |
| VAT breakdown and totals follow BR-CO-10..17, BR-S-08     | `src/tax/breakdown.ts` (rule IDs in comments)                              | `pnpm test` (`src/tax/breakdown.test.ts`)                                                                               |
| UBL 2.1 Invoice and CreditNote, Peppol CustomizationID    | `src/ubl/build.ts`                                                         | Download XML in `/new`, then paste it in `/validate` → passes                                                           |
| A verdict belongs to the exact document checked           | `src/app/new/editor.tsx`, `src/app/validate/`                              | `e2e/validate-page.spec.ts`: edit one character and the verdict is gone                                                 |
| "Not legal or tax advice" next to every verdict           | editor and check page                                                      | `e2e/editor.spec.ts`, `e2e/validate-page.spec.ts` assert it                                                             |
| XXE and entity expansion rejected, 2 MB cap               | `src/validate/engine.ts:90`                                                | `src/validate/engine.test.ts`, `src/app/api/validate/route.test.ts`                                                     |
| Accessible (WCAG 2.1 A/AA, axe)                           | `e2e/a11y.spec.ts`                                                         | `pnpm build && pnpm test:e2e`                                                                                           |
| Optional accounts: Go API scoped by user id               | `backend/api.go` (routes at lines 78–83)                                   | `(cd backend && go test ./...)`; CI job "Go API (vet, tests against Postgres)"                                          |

