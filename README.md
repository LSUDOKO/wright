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

## The Wrightshop factory

```mermaid
flowchart LR
  A[Official rule files<br/>pinned, SHA-256] --> B[pnpm coverage]
  B --> C[pnpm rules-to-issues<br/>one issue per rule ID]
  C -->|human triages| D[Agent<br/>Claude Code, factory prompt]
  D --> E[PR: fixture + code + test<br/>Closes #N]
  E --> F{Quality gate}
  F -->|CI: lint, types, unit + property tests,<br/>E2E + axe, KoSIT oracle, Go API| G[Merge]
  F -->|Qodo review at head:<br/>no valid High/Medium| G
  F -->|src/tax/**: human-only<br/>tax-approved label| G
```

### One fresh ticket, end to end ([#36](https://github.com/LSUDOKO/wright/issues/36) → [#37](https://github.com/LSUDOKO/wright/pull/37))

| Step                     | What happened                                                                                             | Time (UTC, 2026-12-02) |
| ------------------------ | --------------------------------------------------------------------------------------------------------- | ---------------------- |
| Ticket                   | `pnpm rules-to-issues --apply` opened #36 for BR-06 ("An Invoice shall contain the Seller name (BT-27)")  | before 06:01           |
| Agent run                | Headless Claude Code in a clean worktree, the prompt and tool allow-list of `.github/workflows/agent.yml` | 06:01:45 – 06:05:32    |
| Code                     | `fixtures/rules/BR-06/` (valid + invalid), a property test with 25 generated seller names, a rule comment | 51 agent turns         |
| Agent's own checks       | lint, typecheck, `vitest` 48/48, `pnpm oracle` → `17 documents, 0 problem(s)`                             |                        |
| CI on head `4763ec9`     | `ci`, `tax-guard`, KoSIT oracle, CodeQL green                                                             |                        |
| Qodo review on `4763ec9` | completed; one informational finding, no High/Medium, so the gate passed                                  |                        |
| Merge                    | by the maintainer                                                                                         |                        |

The run before it ([#29](https://github.com/LSUDOKO/wright/issues/29), BR-01) **stopped at a real
blocker**, as the prompt tells it to: KoSIT picks its scenario by CustomizationID, so a document
that breaks BR-01 is never checked by KoSIT. The agent posted the evidence and three options
([comment](https://github.com/LSUDOKO/wright/issues/29#issuecomment-7336517713)) and opened no PR.
The maintainer chose an app-only fixture, with the reason recorded (AGENTS.md rule 4, PR #40).
Full write-up: [docs/evidence/final.md](docs/evidence/final.md).

## How Qodo is used

Qodo is the reviewer in the quality gate, at three levels.

**1. It reviews every PR against this repo's own rules.** The Qodo portal holds the
[AGENTS.md](AGENTS.md) rules (integer money, one rounding place, cite the rule, the validator is
the judge, synthetic data), plus repo-scoped review instructions. Rule 6, "a verdict belongs to its
document", came from a Qodo finding that shipped twice.

| Rules in the Qodo portal                               | Repo-scoped review instructions                                      |
| ------------------------------------------------------ | -------------------------------------------------------------------- |
| ![Qodo rules](docs/evidence/img/day-05-qodo-rules.jpg) | ![Qodo instructions](docs/evidence/img/day-11-qodo-config-after.jpg) |

**2. Its findings are worked, not ignored.** Example from PR #53 (itself a fix for a Qodo finding
on #49): the first version silently stripped control characters inside the XML builder. Qodo
flagged a **High "Rule violation"** (generated XML changed without a fixture, AGENTS.md rule 4) and
two Medium bugs in that approach. The fix was redesigned: the builder stays unchanged, and the
editor names the field that holds the bad character instead. Each finding was then marked
implemented with the Qodo CLI (`qodo pr-review-session mark-implemented`).

| PR #53: High rule violation and four Medium bugs, all resolved        | PR #62: four findings resolved, then approved by a Qodo workflow                                                      |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| ![Qodo findings on PR 53](docs/img/qodo/pr53-high-rule-violation.png) | ![Qodo findings on PR 62](docs/img/qodo/pr62-findings-resolved.png) ![Qodo approval](docs/img/qodo/pr62-approved.png) |

**3. It guards the protected path.** A Qodo workflow auto-approves low-risk PRs, but an approval
guard on `src/tax/**` holds any VAT change for a human
([guard](docs/evidence/img/day-14-qodo-guard-src-tax.jpg),
[#50 held](docs/evidence/img/day-14-qodo-triage-pr50-guard.jpg),
[#51 approved](docs/evidence/img/day-14-qodo-triage-pr51.jpg)). The required CI check `tax-guard`
enforces the same rule on GitHub.

Severity mapping and triage rules: [docs/factory/quality-gate.md](docs/factory/quality-gate.md).

## Measured, not claimed

Numbers read from GitHub, the Qodo CLI and local runs on 2026-12-02. How to reproduce each one:
[JUDGES.md](JUDGES.md).

| What                            | Number                                                                                                    |
| ------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Qodo findings on shipped PRs    | **120** on 20 PRs: **108 implemented (90 %)**, 11 open, 1 outdated                                        |
| Qodo `action_required` findings | **21 of 21** implemented on shipped PRs                                                                   |
| Unit + property tests           | **83** passing (Vitest + fast-check)                                                                      |
| End-to-end tests                | **13** passing (Playwright), including axe WCAG 2.1 A/AA on every page                                    |
| Go API tests                    | 7 test functions, run in CI against a real Postgres                                                       |
| Official rules with a fixture   | **9 of 1,144** (EN 16931 9/979, Peppol 0/165; 2 of the 9 are app-only). The rest is the factory's backlog |
| Validator agreement             | `pnpm oracle`: both layers agree on every fixture and official example                                    |

The 11 open findings are 6 informational ones and 5 the maintainer kept open on purpose (listed in
[Known limitations](#known-limitations)). PR #49, a closed re-review experiment on the code of PR #14,
is left out of the totals; its one `action_required` finding is listed below too.

## Where a human stepped in

The factory does not run itself, and this README does not pretend it does.

1. **Triage.** A human picks which generated tickets the agent works.
2. **Blockers.** When the BR-01 run stopped, the human chose how to cover the rule.
3. **VAT code.** Since PR #14, only the human adds the `tax-approved` label to `src/tax/**` changes.
   PR #14 itself was approved by the agent under a one-time pre-authorisation, disclosed in
   [the PR](https://github.com/LSUDOKO/wright/pull/14).
4. **Merges.** The human merges after CI and Qodo are green on the head commit.
5. **Trigger.** The agent ran as the maintainer's Claude Code CLI with the workflow's prompt. The
   Actions trigger (`ready-for-agent` label) needs a token secret that is not set yet.

## Tech stack

| Layer         | Choice                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------ |
| App           | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Outfit + JetBrains Mono          |
| Money and VAT | Integer minor units and scaled bigint decimals, one rounding place (`src/money/round.ts`)        |
| E-invoice     | UBL 2.1 builder and parser (`src/ubl`), PDF with `pdf-lib` (`src/pdf`)                           |
| Validation    | Official CEN + Peppol Schematron, compiled to SEF with `xslt3`, run by SaxonJS in a worker pool  |
| Oracle        | KoSIT reference validator (Java), in CI                                                          |
| AI fill       | Optional: Groq (`gpt-oss-120b`) proposes draft fields from a description; `src/ai`, `/api/draft` |
| Accounts      | Optional: Clerk sign-in, a Go API (`net/http`, `pgx`) on Neon Postgres                           |
| Tests         | Vitest, fast-check, Playwright, axe-core, Go `testing`                                           |
| Review        | Qodo (PR review, rules, workflows, approval guard, CLI)                                          |
| Agent         | Claude Code, with the prompt in `.github/workflows/agent.yml`                                    |
| Security      | CodeQL, GitGuardian, Dependabot, Arnica scan, strict CSP, XXE rejection                          |
| Ops           | GitHub Actions, Vercel, Checkly monitors, Sentry (off unless a DSN is set)                       |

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
| Go API (`backend/`)  | Saved invoices, delete-my-data                             | Never computes tax or money                                            |
| Clerk                | Sign-in, session JWTs                                      | Optional; on only when `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` is set      |
| Neon Postgres        | `invoices` table, integer minor-unit amounts               | Every query is scoped by the Clerk user id                             |
| Sentry               | Errors and traces, web and API                             | Off unless a DSN is set. No request bodies, headers, cookies or IPs    |

API endpoints: `POST /api/validate` (Next.js); `GET|POST /v1/invoices`, `GET|DELETE /v1/invoices/{id}`,
`DELETE /v1/me/data`, `GET /healthz` (Go, see [backend/README.md](backend/README.md)).

| Clerk sign-in from the editor                                  | Saved invoices, served by the Go API from Neon                   |
| -------------------------------------------------------------- | ---------------------------------------------------------------- |
| ![Clerk sign-in](docs/evidence/img/accounts-clerk-sign-in.jpg) | ![Saved invoices](docs/evidence/img/accounts-saved-invoices.jpg) |

## Quick start

Requires Node 22+ and pnpm (`corepack enable`). Java 17+ only for the oracle.

```bash
git clone https://github.com/LSUDOKO/wright.git invoicewright
cd invoicewright
pnpm install
pnpm dev            # downloads the pinned validation artifacts on first run, then http://localhost:3000
```

Checks (the same ones CI runs):

```bash
pnpm lint && pnpm typecheck && pnpm format:check && pnpm test
pnpm exec playwright install chromium     # once, for the E2E browser
pnpm build && pnpm test:e2e
pnpm artifacts --oracle && pnpm oracle    # agreement with the KoSIT validator (Java)
(cd backend && go test ./...)             # Go API; DB tests need DATABASE_URL
```

Environment (all optional; without them the app stays anonymous and stateless):

| Variable                                                            | Used by | Purpose                                      |
| ------------------------------------------------------------------- | ------- | -------------------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `NEXT_PUBLIC_API_URL`          | web     | Turn on sign-in and "Save to my account"     |
| `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN` (source maps)         | web     | Error monitoring                             |
| `GROQ_API_KEY`, `GROQ_MODEL` (optional)                             | web     | Turn on "Fill with AI" in the editor         |
| `DATABASE_URL`, `CLERK_SECRET_KEY`, `ALLOWED_ORIGINS`, `SENTRY_DSN` | API     | See [`backend/README.md`](backend/README.md) |

A clean clone was set up by following only this guide; the transcript and the one fix it led to
are in [docs/evidence/final.md](docs/evidence/final.md#step-2-fresh-setup-done-2026-12-02).

## Known limitations

- **AI fill sends the typed description to Groq.** It is off unless `GROQ_API_KEY` is set, runs only
  when the user clicks it, and says so next to the box. The model only proposes fields; totals and VAT
  are computed by `src/tax`, and the official rules still judge the XML. Its rate limit is per server
  instance.
- **Rule coverage is 9 of 1,144.** The app runs every official rule on every check; "coverage"
  means a rule also has its own fixture that both layers agree on. The rest is the backlog.
- **Open Qodo finding, escalated to the maintainer:** "Yen invoices can charge the wrong VAT"
  (`src/tax/breakdown.ts`, found on #49). VAT is rounded to the currency's exponent (0 for JPY),
  where BR-CO-17 calls for two decimals. It is under the protected path, so it waits for a human.
- **Kept open on purpose:** the in-memory draft fallback when localStorage is blocked (#18), and four
  findings on the first PR (#2) about the `ci` aggregate check and the tax approval label, left for
  the maintainer to judge.
- **Not a Peppol access point.** It produces and checks documents; it does not send them.
- **The Actions agent trigger is not connected** (see "Where a human stepped in").

## Project docs

- [JUDGES.md](JUDGES.md): every claim mapped to code and a command that proves it
- [AGENTS.md](AGENTS.md): project rules for agents and humans
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/API.md](docs/API.md), [docs/TESTING.md](docs/TESTING.md), [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md): every outside tool, where it is configured, and its evidence
- [docs/ROADMAP.md](docs/ROADMAP.md), [docs/BUSINESS.md](docs/BUSINESS.md)
- [docs/factory/quality-gate.md](docs/factory/quality-gate.md): definition of done, Qodo severity mapping
- [docs/factory/README.md](docs/factory/README.md), [decisions/](docs/factory/decisions/): factory design and ADRs
- [docs/evidence/](docs/evidence/README.md): evidence for every challenge day
- [docs/brand.md](docs/brand.md): logo, colours, type
- [SECURITY.md](SECURITY.md), [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

## Disclaimer

Invoicewright is **not legal or tax advice**. All example data is synthetic.

## License

[MIT](LICENSE). Validation artifacts are third-party material, downloaded at build time and not
included in this repository: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
