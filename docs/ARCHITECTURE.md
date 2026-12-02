# Architecture

Invoicewright is a Next.js app that works on its own, plus an optional Go service for accounts.
Everything that decides whether an invoice is correct lives in the Next.js app, behind protected
paths and the official validator.

```mermaid
flowchart TB
  subgraph Browser
    E[Editor /new<br/>draft in localStorage]
    K[Check page /validate]
  end
  subgraph "Next.js app (src/)"
    M[src/money<br/>integer minor units,<br/>one rounding place]
    T[src/tax<br/>VAT categories, breakdown<br/>protected path]
    U[src/ubl<br/>UBL 2.1 builder, checks]
    P[src/pdf<br/>pdf-lib]
    V[src/validate<br/>SaxonJS worker pool,<br/>official SEF]
    A[/api/validate/]
  end
  subgraph "Go API (backend/), optional"
    G[net/http + pgx]
  end
  E --> M --> T --> U
  U --> P
  E -->|XML| A
  K -->|XML| A
  A --> V
  E -->|save, Clerk token| G --> N[(Neon Postgres)]
```

## Modules

| Module          | Owns                                                                    | Rules that apply (AGENTS.md)          |
| --------------- | ----------------------------------------------------------------------- | ------------------------------------- |
| `src/money/`    | Integer minor units, ISO 4217 exponents, `decimal.ts`, `round.ts`       | 1 integer money, 2 one rounding place |
| `src/tax/`      | VAT categories S, Z, E, AE; breakdown and totals                        | 1, 2, 3 cite the rule; human approval |
| `src/ubl/`      | Invoice and CreditNote builder, pre-build checks (`check.ts`)           | 2, 3, 4 the validator is the judge    |
| `src/pdf/`      | Readable PDF of the same draft                                          | 1                                     |
| `src/validate/` | Runs the official Schematron in worker threads, with time and size caps | 4                                     |
| `src/app/`      | Pages and the API route                                                 | 6 a verdict belongs to its document   |
| `backend/`      | Saved invoices, delete my data                                          | never computes tax or money           |
| `factory/`      | Artifact download, oracle, coverage, rules-to-issues, Qodo stats        |                                       |

## Decisions

- [ADR 0001: two-layer validation](factory/decisions/0001-two-layer-validation.md)
- [ADR 0002: validation artifacts and licensing](factory/decisions/0002-validation-artifacts-licensing.md)

## Data and privacy

- Anonymous by default: drafts stay in `localStorage`; checked XML is validated in memory and not
  stored.
- With accounts on, saved invoices are rows scoped by the Clerk user id; a verdict is stored only
  with the SHA-256 of the XML it was produced for.
- Details: [SECURITY.md](../SECURITY.md), [backend/README.md](../backend/README.md).
