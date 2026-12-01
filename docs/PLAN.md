# Invoicewright — plan

Product, factory and rules: [README](../README.md), [AGENTS.md](../AGENTS.md),
[docs/BUILD_PROMPT.md](BUILD_PROMPT.md). Verified facts with sources: [docs/research/facts.md](research/facts.md).

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Invoice editor<br/>drafts in localStorage]
    IMP[Import & validate page]
  end
  subgraph "Next.js on Vercel (stateless)"
    XML[src/ubl<br/>UBL 2.1 builder]
    TAX[src/tax<br/>VAT S/Z/E/AE]
    MON[src/money<br/>integer minor units]
    PDF[src/pdf]
    VAL[src/validate<br/>SaxonJS + official SEF]
  end
  subgraph "CI (GitHub Actions)"
    ORA[KoSIT validator<br/>XSD + same XSLT]
    AGR{agreement<br/>check}
  end
  UI --> XML --> TAX --> MON
  UI --> PDF
  UI -- POST /api/validate --> VAL
  IMP -- POST /api/validate --> VAL
  VAL --> AGR
  ORA --> AGR
```

- `src/money`, `src/tax`, `src/ubl`, `src/validate` are framework-free TypeScript.
- Validation: two layers on the same XSLT bytes ([ADR 0001](factory/decisions/0001-two-layer-validation.md)).
- Artifacts are downloaded at build time, pinned and SHA-256 checked, never committed
  ([ADR 0002](factory/decisions/0002-validation-artifacts-licensing.md)).

## Phases

| Phase | Content                                                                                                                        | Milestone / tag |
| ----- | ------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| P0    | Foundation: scaffold, validator spike, CI with oracle, docs                                                                    | M0, v0.1.0      |
| P1    | Money, VAT S/Z/E/AE, UBL Invoice + CreditNote, first rules with fixtures, PDF, editor UI, import & validate, production deploy | M1, v0.2.0      |
| P2    | Factory automation: rules-to-issues, label-triggered agent workflow, coverage script + chart                                   | M2, v0.3.0      |
| P3    | Qodo deep features per challenge day (rules, workflows, skills, session review, /checks, analytics)                            | M3              |
| P4    | Monitoring (Checkly), final factory run, fresh-setup test                                                                      | M4, v1.0.0      |

## Risks

| Risk                                 | Mitigation                                                 |
| ------------------------------------ | ---------------------------------------------------------- |
| SaxonJS cannot run the official XSLT | Spike passed (docs/evidence/step-1-report.md)              |
| Layers drift apart                   | Same XSLT bytes; CI `oracle` job fails on any disagreement |
| Licence of Peppol artifacts unclear  | Not committed; attributed; ADR 0002 with fallback          |
| Peppol 3.0.22 vs 3.0.21              | Pinned to 3.0.21 (KoSIT bundle); upgrade documented        |
| Cold start on Vercel (8 MB SEF)      | Parsed once per instance and cached in memory              |
| One-cent rounding errors             | Integer money, one rounding place, property tests          |
| XXE / large uploads                  | DOCTYPE rejected, 2 MB cap, tests                          |

## What the maintainer must do by hand

See [docs/HUMAN_TODO.md](HUMAN_TODO.md).
