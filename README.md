# Invoicewright

**E-invoices built by agents, approved by the official validator.**

[![CI](https://github.com/LSUDOKO/wright/actions/workflows/ci.yml/badge.svg)](https://github.com/LSUDOKO/wright/actions/workflows/ci.yml)
[![CodeQL](https://github.com/LSUDOKO/wright/actions/workflows/codeql.yml/badge.svg)](https://github.com/LSUDOKO/wright/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Peppol BIS 3.0.21](https://img.shields.io/badge/Peppol%20BIS-3.0.21-0b5cad)
![EN 16931](https://img.shields.io/badge/EN-16931-0b5cad)

Invoicewright helps freelancers and small businesses create **EN 16931 / Peppol BIS Billing 3.0**
e-invoices (UBL 2.1 XML + PDF) and check any UBL invoice against the official business rules, in
plain language. It is built by **the Wrightshop**, an agent software factory whose backlog comes from
the official business rules and whose definition of done is the official validator, not the agent's
own opinion.

**Live:** [invoicewright.vercel.app](https://invoicewright.vercel.app) · Built for the Qodo
"Build your software factory" hackathon (November–December 2026).

![Invoicewright home page: cobalt doodle desk, outlined wordmark, liquid glass buttons](docs/evidence/img/ui-home-hero.jpg)

| Create an invoice                                           | Check any invoice                                        |
| ----------------------------------------------------------- | -------------------------------------------------------- |
| ![Invoice editor with live VAT totals](docs/img/editor.png) | ![Validation result naming BR-CO-15](docs/img/check.png) |

<sub>Screenshots from the production build (`pnpm build && pnpm start`), synthetic data.</sub>

## What it does

- **Create** an Invoice or Credit Note with VAT categories S, Z, E and AE. Totals and the VAT
  breakdown update as you type, using integer minor-unit money with one rounding place.
- **Download** UBL 2.1 XML (Peppol BIS 3.0 CustomizationID) and a readable PDF.
- **Check** any UBL invoice, pasted or uploaded, against the official CEN EN 16931 and Peppol BIS
  3.0.21 Schematron rules. Every failure shows its official rule ID and text.
- **Anonymous by default.** Drafts stay in your browser, and checked XML is not stored.
- **Optional accounts.** When the deployment enables them, you can sign in (Clerk) and save
  invoices to your account. Saved invoices are stored by a Go API in Neon Postgres. You can delete
  one invoice, or all of your data, at any time. See [Architecture](#architecture).
- **Accessible:** axe WCAG 2.1 A/AA checks run in CI on every page and on a failing verdict
  (`e2e/a11y.spec.ts`). A one-off Lighthouse run on the local production build on 2026-12-02
  scored 98–100 in every category ([numbers in PR #22](https://github.com/LSUDOKO/wright/pull/22));
  it is not re-run in CI.

## Why

Structured e-invoices are becoming mandatory across Europe:

- **Belgium**: structured B2B e-invoices between VAT-liable businesses since 1 January 2026, exchanged over Peppol by default ([FPS Finance](https://einvoice.belgium.be/en/article/structured-electronic-invoices-between-companies-are-compulsory-2026)).
- **Germany**: every business must be able to receive e-invoices since 1 January 2025; issuing becomes mandatory in 2027/2028 ([BMF](https://www.bundesfinanzministerium.de/Content/DE/FAQ/e-rechnung.html)).
- **France**: receiving, and issuing for large and mid-size companies, since 1 September 2026; SMEs from 1 September 2027 ([impots.gouv.fr](https://www.impots.gouv.fr/professionnel/questions/partir-de-quand-suis-je-concerne-par-la-reforme-de-la-facturation)).
- **EU**: the VAT in the Digital Age package lets every member state mandate e-invoicing; cross-border digital reporting from 1 July 2030 ([European Commission](https://taxation-customs.ec.europa.eu/taxation/vat/vat-digital-age-vida_en)).

Small businesses need a simple, trustworthy way to produce a compliant invoice. Sources and caveats:
[docs/research/facts.md](docs/research/facts.md).

## How it is checked

Every invoice is checked by the **official** CEN EN 16931 and Peppol BIS 3.0 Schematron rules, in two
independent layers that run the same rule files:

1. **In the app**: SaxonJS runs the official XSLT, compiled to SEF (`POST /api/validate`).
2. **In CI**: the KoSIT reference validator (Java) runs XML Schema + the same XSLT. CI fails if the
   two layers disagree on any fixture or official example.

## The Wrightshop factory

```mermaid
flowchart LR
  A[Official XSLT rules<br/>pinned, SHA-256] --> B[pnpm coverage]
  B --> C[pnpm rules-to-issues<br/>one issue per rule]
  C -->|human triages,<br/>adds ready-for-agent| D[Agent workflow<br/>Claude Code]
  D --> E[PR: fixture + code<br/>Closes #N]
  E --> F{Quality gate}
  F -->|CI: lint, types, tests,<br/>E2E, KoSIT oracle| G[Merge]
  F -->|Qodo review:<br/>no valid High/Medium| G
  F -->|src/tax/**: human<br/>tax-approved label| G
```

![Business rule coverage](docs/factory/coverage.svg)

Coverage counts rules with a fixture in `fixtures/rules/<RULE-ID>/` that both validation layers agree
on. The backlog is the rest. Details: [docs/factory/README.md](docs/factory/README.md),
[quality gate](docs/factory/quality-gate.md), [challenge evidence](docs/evidence/).

## Proof (screenshots and links)

Every claim below links to a real run. Full per-day evidence: [docs/evidence/](docs/evidence/README.md).

| What                                                                            | Proof                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Live validator rejects a one-cent VAT error (BR-CO-14)                          | [screenshot](docs/evidence/img/day-01-validate-br-co-14.png)                                                                                                                                                                                                                                                                                              |
| Both validation layers agree on every fixture                                   | `pnpm oracle`: 21 documents, 0 problems ([Day 13 fresh session](docs/evidence/day-13.md))                                                                                                                                                                                                                                                                 |
| Factory turns rule issues into merged PRs                                       | BR-01 #40, BR-02 #41, BR-03 #42 (each gated by CI and a Qodo review at head)                                                                                                                                                                                                                                                                              |
| Production monitoring + alert (Checkly)                                         | [test session](docs/evidence/img/day-20-checkly-test-session.jpg), [monitors](docs/evidence/img/day-20-checkly-monitors.jpg), [alert sent](docs/evidence/img/day-20-checkly-alert-sent.jpg)                                                                                                                                                               |
| Security scan (Arnica): 0 secrets, 0 IaC, 6 SAST (fixed or justified in PR #44) | [scan jobs](docs/evidence/img/day-16-arnica-scan-jobs.jpg), [SAST](docs/evidence/img/day-16-arnica-sast.jpg)                                                                                                                                                                                                                                              |
| Quality gate with Qodo severity mapping                                         | [docs/factory/quality-gate.md](docs/factory/quality-gate.md)                                                                                                                                                                                                                                                                                              |
| Qodo portal: 6 active rules incl. new rule 5062817 (Day 5)                      | [rules](docs/evidence/img/day-05-qodo-rules.jpg), [pending: empty](docs/evidence/img/day-05-qodo-pending-rules.jpg)                                                                                                                                                                                                                                       |
| Qodo repo-scoped review instructions (Day 11)                                   | [before](docs/evidence/img/day-11-qodo-config-before.jpg), [after](docs/evidence/img/day-11-qodo-config-after.jpg)                                                                                                                                                                                                                                        |
| Qodo workflow + approval guard for wright (Day 14)                              | [workflows before](docs/evidence/img/day-14-qodo-workflows-before.jpg), [workflow](docs/evidence/img/day-14-qodo-workflow-created.jpg), [guard on src/tax/\*\*](docs/evidence/img/day-14-qodo-guard-src-tax.jpg), [#50 held by guard](docs/evidence/img/day-14-qodo-triage-pr50-guard.jpg), [#51 approved](docs/evidence/img/day-14-qodo-triage-pr51.jpg) |
| Qodo portal overview                                                            | [home](docs/evidence/img/qodo-portal-home.jpg)                                                                                                                                                                                                                                                                                                            |

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|draft in localStorage| B
  B -->|POST XML| V["Next.js /api/validate<br/>SaxonJS + official Schematron"]
  B -->|sign in| C[Clerk]
  B -->|Bearer session token| G["Go API (backend/)<br/>net/http, pgx"]
  G -->|verify JWT, azp| C
  G -->|rows scoped by user id| N[(Neon Postgres)]
  V -.errors.-> S[Sentry]
  G -.errors.-> S
```

| Part                 | Owns                                                       | Notes                                                                  |
| -------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------- |
| Next.js app (`src/`) | Editor, UBL building, VAT/tax (`src/tax`), PDF, validation | Works with no backend. Tax changes need the human `tax-approved` label |
| Go API (`backend/`)  | Saved invoices, delete-my-data                             | Never computes tax or money. Rejects a verdict for other XML (rule 6)  |
| Clerk                | Sign-in, session JWTs                                      | Optional; on only when `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` is set      |
| Neon Postgres        | `invoices` table, integer minor-unit amounts               | Every query is scoped by the Clerk user id                             |
| Sentry               | Errors and traces, web and API                             | Off unless a DSN is set. No request bodies, headers, cookies or IPs    |

Environment (all optional; without them the app stays anonymous and stateless):

| Variable                                                            | Used by | Purpose                                      |
| ------------------------------------------------------------------- | ------- | -------------------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `NEXT_PUBLIC_API_URL`          | web     | Turn on sign-in and "Save to my account"     |
| `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN` (source maps)         | web     | Error monitoring                             |
| `DATABASE_URL`, `CLERK_SECRET_KEY`, `ALLOWED_ORIGINS`, `SENTRY_DSN` | API     | See [`backend/README.md`](backend/README.md) |

![Clerk sign-in from the editor's "Sign in to save" button (development instance)](docs/evidence/img/accounts-clerk-sign-in.jpg)

![Saved invoices page: the Go API verified the Clerk session and served the invoice from Neon; "Check with official rules" re-ran the official rules on the server (synthetic test user)](docs/evidence/img/accounts-saved-invoices.jpg)

## Quick start

Requires Node 22+ and pnpm (`corepack enable`). Java 17+ only for the CI oracle.

```bash
git clone https://github.com/LSUDOKO/wright.git invoicewright
cd invoicewright
pnpm install
pnpm dev            # downloads the pinned validation artifacts on first run, then http://localhost:3000
```

Checks:

```bash
pnpm lint && pnpm typecheck && pnpm test
pnpm exec playwright install chromium     # once, for the E2E browser
pnpm build && pnpm test:e2e
pnpm artifacts --oracle && pnpm oracle    # agreement with the KoSIT validator (Java)
```

## Built with AI agents

Implementation is drafted by an AI coding agent (Claude Code) working through GitHub issues, and
every pull request is reviewed by Qodo against the rules in [AGENTS.md](AGENTS.md). Product scope,
priorities, approvals for the VAT code and merges are decided by the author. Each PR says which
parts were AI-written and what a human decided.

## Project docs

- [AGENTS.md](AGENTS.md): project rules for agents and humans
- [docs/PLAN.md](docs/PLAN.md): architecture, phases, risks
- [docs/factory/quality-gate.md](docs/factory/quality-gate.md): definition of done
- [docs/factory/decisions/](docs/factory/decisions/): architecture decision records
- [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

## Disclaimer

Invoicewright is **not legal or tax advice**. It does not send invoices over the Peppol network and
is not a certified Peppol access point. All example data is synthetic.

## License

[MIT](LICENSE). Validation artifacts are third-party material, downloaded at build time and not
included in this repository: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
