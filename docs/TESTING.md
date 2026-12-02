# Testing

Five layers. CI (`.github/workflows/ci.yml`) runs all of them on every pull request.

| Layer              | Tool                     | Where                                  | Command                                  |
| ------------------ | ------------------------ | -------------------------------------- | ---------------------------------------- |
| Unit and property  | Vitest, fast-check       | `src/**/*.test.ts`, `factory/scripts/` | `pnpm test`                              |
| End to end         | Playwright               | `e2e/*.spec.ts`                        | `pnpm build && pnpm test:e2e`            |
| Accessibility      | axe-core (WCAG 2.1 A/AA) | `e2e/a11y.spec.ts`                     | part of `pnpm test:e2e`                  |
| Official validator | KoSIT validator (Java)   | `factory/scripts/oracle.ts`            | `pnpm artifacts --oracle && pnpm oracle` |
| Go API             | `go test`, real Postgres | `backend/*_test.go`                    | `cd backend && go test -race ./...`      |

## Why the oracle matters

Our own unit tests can share our misunderstanding of a rule. The oracle runs every fixture under
`fixtures/rules/` and the official examples through **both** the in-app SaxonJS layer and the
KoSIT reference validator, and fails if they report different rule IDs or if a fixture's
`scenario.json` expectation does not hold (AGENTS.md rule 4).

A rule counts as covered only when it has a fixture that both layers agree on:

```console
$ pnpm coverage
EN16931: 9/979 covered (2 app-only)
PEPPOL: 0/165 covered (0 app-only)
total: 9/1144 covered -> coverage.json, docs/factory/coverage.svg
```

## Property tests

Parts of the code are tested on generated input, not only examples (fast-check): decimal parsing
round-trips and rounding symmetry on arbitrary big integers and scales (`src/money/money.test.ts`),
and generated invoices and party names with XML special characters and non-ASCII text
(`src/ubl/build.test.ts`). The VAT breakdown has direct example tests for BR-S-08, BR-CO-17 and
BR-CO-10..16 (`src/tax/breakdown.test.ts`).

## Latest local run (2026-12-02)

```console
$ pnpm test
 Test Files  10 passed (10)
      Tests  83 passed (83)
$ pnpm test:e2e
  13 passed
$ (cd backend && go test ./...)
ok  	github.com/LSUDOKO/wright/backend
```

Without `TEST_DATABASE_URL`, the Go Postgres tests skip locally; CI runs them against `postgres:17`.
