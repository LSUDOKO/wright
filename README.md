<div align="center">

![Invoicewright: e-invoices built by agents, approved by the official validator](docs/img/banner.png)

**[Live app](https://invoicewright.vercel.app)** · **[For judges](JUDGES.md)** · **[Evidence, day by day](docs/evidence/README.md)** · **[Quality gate](docs/factory/quality-gate.md)** · **[Agent rules](AGENTS.md)**

[![CI](https://github.com/LSUDOKO/wright/actions/workflows/ci.yml/badge.svg)](https://github.com/LSUDOKO/wright/actions/workflows/ci.yml)
[![CodeQL](https://github.com/LSUDOKO/wright/actions/workflows/codeql.yml/badge.svg)](https://github.com/LSUDOKO/wright/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2f5bd3.svg)](LICENSE)
![Peppol BIS 3.0.21](https://img.shields.io/badge/Peppol%20BIS-3.0.21-2f5bd3)
![EN 16931](https://img.shields.io/badge/EN-16931-2f5bd3)
![Reviewed by Qodo](https://img.shields.io/badge/reviewed%20by-Qodo-e0a82e)

Built for the Qodo **"Build your software factory"** hackathon, November–December 2026.

</div>

---

## In one minute

**The problem.** Structured e-invoices are becoming mandatory across Europe:
[Belgium](https://einvoice.belgium.be/en/article/structured-electronic-invoices-between-companies-are-compulsory-2026)
since 1 January 2026, [Germany](https://www.bundesfinanzministerium.de/Content/DE/FAQ/e-rechnung.html)
(receiving since 2025, issuing from 2027/2028),
[France](https://www.impots.gouv.fr/professionnel/questions/partir-de-quand-suis-je-concerne-par-la-reforme-de-la-facturation)
from September 2026, and [EU-wide reporting](https://taxation-customs.ec.europa.eu/taxation/vat/vat-digital-age-vida_en)
from 2030. EN 16931 has hundreds of business rules (BR-CO-15: "Invoice total amount with VAT =
total without VAT + total VAT"), and one cent off fails it. Most tools say "invalid" and leave you
guessing which rule you broke. Sources and caveats: [docs/research/facts.md](docs/research/facts.md).

**The product.** Invoicewright lets a freelancer **create** an EN 16931 / Peppol BIS Billing 3.0
invoice (UBL 2.1 XML + PDF) with live VAT totals, and **check** any UBL invoice against the
official rules, with each failure named by its official rule ID and text.

**The factory.** The app is built by **the Wrightshop**, an agent software factory where:

- the **backlog** comes from the official rule files (one issue per uncovered rule ID),
- an **agent** turns one ticket into one PR,
- **Qodo** reviews every PR against the project's own rules ([AGENTS.md](AGENTS.md)),
- and **the official validator**, not the agent, decides when a rule is done.

## Walkthrough

<sub>Recorded from the local production build (`pnpm build && pnpm start`) with synthetic data.</sub>

### 1. Land on the desk

![Home page: cobalt doodle desk, outlined wordmark, liquid glass buttons, scroll motion](docs/img/gif/home.gif)

### 2. Create an invoice: totals update as you type, the official rules approve it, download XML

![Editor: quantity changed to 20, amount due becomes 1960.20, "Check with official rules" passes, XML downloads](docs/img/gif/create.gif)

### 3. Check any invoice: a one-line mistake is named by its rule

![Check page: invalid XML pasted, the result names BR-CO-15 with the official rule text](docs/img/gif/check.gif)

| Home                            | Editor, after "Check with official rules"             | Check result                                      |
| ------------------------------- | ----------------------------------------------------- | ------------------------------------------------- |
| ![Home page](docs/img/home.png) | ![Editor with a passing verdict](docs/img/editor.png) | ![Check page naming BR-CO-15](docs/img/check.png) |

Every verdict says **"Not legal or tax advice"**, and every verdict belongs to the exact document
that was checked: edit one character and the verdict disappears (AGENTS.md rule 6).

## How an invoice is judged

Two independent layers run the **same official** CEN EN 16931 and Peppol BIS 3.0.21 Schematron:

```mermaid
flowchart LR
  X[UBL XML] --> A["Layer 1, in the app<br/>SaxonJS runs the official XSLT<br/>compiled to SEF"]
  X --> B["Layer 2, in CI<br/>KoSIT reference validator (Java)<br/>XML Schema + the same XSLT"]
  A --> C{Same rule IDs?}
  B --> C
  C -->|yes| D[Fixture passes: rule covered]
  C -->|no| E[CI fails]
```

The rule files are downloaded at build time and pinned by SHA-256
([`artifacts/artifacts.lock.json`](artifacts/artifacts.lock.json)). Our own unit tests could share
our misunderstanding of a rule; the official validator cannot.

