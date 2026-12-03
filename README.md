<div align="center">

![Invoicewright: e-invoices built by agents, approved by the official validator](docs/img/banner.png)

**[Demo video (3 min 14 s)](https://youtu.be/AwHnE09rEjU)** · **[Post on X](https://x.com/_arpit1/status/2128349637774123420)** · **[Live app](https://invoicewright.vercel.app)** · **[For judges](JUDGES.md)** · **[Day by day](#the-20-challenges-day-by-day)** · **[By the numbers](#by-the-numbers)** · **[Quality gate](docs/factory/quality-gate.md)** · **[Agent rules](AGENTS.md)**

[![CI](https://github.com/LSUDOKO/wright/actions/workflows/ci.yml/badge.svg)](https://github.com/LSUDOKO/wright/actions/workflows/ci.yml)
[![CodeQL](https://github.com/LSUDOKO/wright/actions/workflows/codeql.yml/badge.svg)](https://github.com/LSUDOKO/wright/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-2f5bd3.svg)](LICENSE)
![Peppol BIS 3.0.21](https://img.shields.io/badge/Peppol%20BIS-3.0.21-2f5bd3)
![EN 16931](https://img.shields.io/badge/EN-16931-2f5bd3)
![Reviewed by Qodo](https://img.shields.io/badge/reviewed%20by-Qodo-e0a82e)

Built for the Qodo **"Build your software factory"** hackathon, November–December 2026.

</div>

---

## Demo video

[![Watch the Invoicewright demo (3 min 14 s) on YouTube](docs/img/video-thumbnail.jpg)](https://youtu.be/AwHnE09rEjU)

Real captures of the live site and the repository; the voice is Kokoro text-to-speech, the music is
synthesized for the film, and "Lena" is an illustrative persona with synthetic data. The factory
was also shown in a public post on X: <https://x.com/_arpit1/status/2128349637774123420>.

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

![How an invoice is judged: the app's SaxonJS layer and the KoSIT validator in CI run the same official Schematron; a fixture counts only when both report the same rule IDs](docs/diagrams/validation.png)

[Source: `validation.excalidraw`](docs/diagrams/validation.excalidraw)

The rule files are downloaded at build time and pinned by SHA-256
([`artifacts/artifacts.lock.json`](artifacts/artifacts.lock.json)). Our own unit tests could share
our misunderstanding of a rule; the official validator cannot.

## The Wrightshop factory

![The Wrightshop: official rules become one issue each, a human triages, Claude Code opens one PR per ticket, and the PR must pass CI, the KoSIT oracle, a Qodo review and the human-only tax-guard before a human merges and deploys](docs/diagrams/factory.png)

[Source: `factory.excalidraw`](docs/diagrams/factory.excalidraw)

### The gates every pull request passes

![From ticket to main: gates A to E, then a human merges](docs/diagrams/gates.png)

### How long it took

![Build timeline: first commit to last merge in 33 hours](docs/diagrams/build-timeline.png)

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

## Proof, in screenshots

<sub>Real captures from 2026-12-03 (05:33–05:43 UTC); sources are listed in [docs/img/screens/README.md](docs/img/screens/README.md).</sub>

| The product                                                                         |                                                                                                |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| ![Invoice editor with live totals](docs/img/screens/app-editor.png)                 | ![Editor: passes every EN 16931 and Peppol BIS 3.0 rule](docs/img/screens/app-editor-pass.png) |
| ![Check page: invoice fails BR-CO-15](docs/img/screens/app-check-fail-br-co-15.png) | ![Saved invoices (optional sign-in)](docs/img/screens/app-account.png)                         |

| The factory                                                                                           |                                                                                         |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| ![Ticket #36: official rule text as acceptance criteria](docs/img/screens/gh-issue36-rule-ticket.png) | ![Rule backlog: one issue per rule ID](docs/img/screens/gh-issues-rule-backlog.png)     |
| ![PR #37 closes #36, reviewed by Qodo](docs/img/screens/gh-pr37-conversation.png)                     | ![Qodo review on PR #70: 6 findings resolved](docs/img/screens/gh-pr70-qodo-review.png) |
| ![CI runs on main](docs/img/screens/gh-actions-ci.png)                                                | ![gh pr checks 37: all pass](docs/img/screens/term-pr37-checks.png)                     |

| The checks, as run                                        |                                                                                    |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| ![vitest: 97/97 passed](docs/img/screens/term-vitest.png) | ![pnpm oracle: 27 documents, 0 problems](docs/img/screens/term-oracle.png)         |
| ![pnpm coverage](docs/img/screens/term-coverage.png)      | ![qodo-stats: 126 findings, 104 implemented](docs/img/screens/term-qodo-stats.png) |

## By the numbers

![Invoicewright by the numbers: 97 unit and property tests, 118 of 147 Qodo findings fixed, 49 PRs merged, 177 of 201 CI runs green, 9 of 1,144 official rules with a fixture](docs/img/charts/headline.svg)

Read from Vitest, the Qodo CLI, GitHub and `pnpm coverage` on 2026-12-03. Each chart is drawn by
`factory/scripts/charts.ts` from saved command output; the commands, the data and a table for
every chart are in [docs/img/charts/README.md](docs/img/charts/README.md).

![Qodo findings by action level: 118 of 147 fixed; action required 24 of 28 fixed](docs/img/charts/qodo-outcomes.svg)

Qodo raised 147 findings on 25 pull requests. 118 were fixed and marked implemented; 24 of the 28
action-required findings were fixed.

![Qodo findings by category: Correctness 85, Reliability 27, Security 18, Maintainability 7, Observability 6, Performance 2, Testability 2](docs/img/charts/qodo-categories.svg)

85 of the 147 findings are in Qodo's Correctness category.

![Qodo findings per pull request, from PR 2 to PR 70](docs/img/charts/qodo-per-pr.svg)

The first PRs drew the most findings (28 on #2, 16 on #14); most later PRs drew fewer than ten.
The grey bars on #65 and #66 are findings Qodo finished after the merge.

![49 pull requests merged, by Conventional Commit type](docs/img/charts/prs-merged.svg)

49 pull requests merged: 38 from the maintainer and the agent, 11 Dependabot updates.

Also measured:

| What                   | Number                                                                      |
| ---------------------- | --------------------------------------------------------------------------- |
| End-to-end tests       | **14** (Playwright), including axe WCAG 2.1 A/AA on every page              |
| Go API tests           | 7 test functions, run in CI against a real Postgres                         |
| Official rules covered | EN 16931 9/979, Peppol 0/165; 2 of the 9 are app-only. The rest is backlog  |
| Validator agreement    | `pnpm oracle`: both layers agree on every fixture and official example (CI) |

How to reproduce each claim: [JUDGES.md](JUDGES.md).

## The 20 challenges, day by day

One row per challenge day of the hackathon. Each evidence file shows exactly what was done, and for a
partial day, what is missing and why.

| Day   | Challenge                          | Status                                                                         | Main deliverable                                                                                                                                                                                                                                                | Evidence                             | Discussion reply                                                                                                     |
| ----- | ---------------------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| D1    | Your factory's first delivery      | ✅ Done                                                                        | [PR #11](https://github.com/LSUDOKO/wright/pull/11): check any invoice by rule ID; Qodo's 5 findings fixed, including a stale verdict after editing                                                                                                             | [day-01.md](docs/evidence/day-01.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/2#discussioncomment-20098978)       |
| D2    | Your factory, your rules           | ✅ Done                                                                        | [AGENTS.md](AGENTS.md) house rules (integer money, one rounding place, cite the rule) saved as Qodo rules                                                                                                                                                       | [day-02.md](docs/evidence/day-02.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/4#discussioncomment-20098986)       |
| D3    | Connect the factory to the backlog | ✅ Done                                                                        | GitHub Issues to PRs [#11](https://github.com/LSUDOKO/wright/pull/11), [#14](https://github.com/LSUDOKO/wright/pull/14), [#16](https://github.com/LSUDOKO/wright/pull/16), each closing its ticket                                                              | [day-03.md](docs/evidence/day-03.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/5#discussioncomment-20098997)       |
| D4    | Automate the first job             | 🟡 Partial: the Actions trigger needs a token secret and the Claude GitHub App | [`agent.yml`](.github/workflows/agent.yml) on `main`; the same prompt run locally on fresh tickets ([#36](https://github.com/LSUDOKO/wright/issues/36) → [PR #37](https://github.com/LSUDOKO/wright/pull/37))                                                   | [day-04.md](docs/evidence/day-04.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/6#discussioncomment-20099193)       |
| D5    | Make the factory self-improve      | ✅ Done                                                                        | Rule "a verdict belongs to its document": AGENTS.md rule 6 ([#47](https://github.com/LSUDOKO/wright/pull/47)) and an active Qodo rule                                                                                                                           | [day-05.md](docs/evidence/day-05.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/7#discussioncomment-20099199)       |
| D6    | Ask your codebase before you build | ✅ Done                                                                        | Codebase Wisdom rewrote the work order on [#19](https://github.com/LSUDOKO/wright/issues/19) before coding                                                                                                                                                      | [day-06.md](docs/evidence/day-06.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/8#discussioncomment-20099003)       |
| D7    | Close the feedback loop            | ✅ Done                                                                        | Review Resolver loop on [PR #70](https://github.com/LSUDOKO/wright/pull/70): 6 findings fixed, Qodo re-review on `9a344fb` with 0 open                                                                                                                          | [day-07.md](docs/evidence/day-07.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/9#discussioncomment-20099208)       |
| D8    | Review before you commit           | ✅ Done                                                                        | Local Qodo review of an uncommitted code change; finding `ef62d8fe` fixed, re-review clean, then commit `9a344fb`                                                                                                                                               | [day-08.md](docs/evidence/day-08.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/10#discussioncomment-20099210)      |
| D9    | Set up quality gates               | ✅ Done                                                                        | [quality-gate.md](docs/factory/quality-gate.md) with the Qodo severity mapping the factory reads                                                                                                                                                                | [day-09.md](docs/evidence/day-09.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/11#discussioncomment-20099012)      |
| D10   | Factory with verification          | ✅ Done                                                                        | Every gate in order on ticket [#74](https://github.com/LSUDOKO/wright/issues/74) → [PR #76](https://github.com/LSUDOKO/wright/pull/76) (BR-08): Codebase Wisdom, local Qodo review before the first commit, CI, hosted Qodo review with 0 findings, human merge | [day-10.md](docs/evidence/day-10.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/12#discussioncomment-20099225)      |
| D11   | Make the reviewer yours            | ✅ Done                                                                        | Repo-scoped review instructions; re-review [PR #49](https://github.com/LSUDOKO/wright/pull/49) of #14 found 2 real bugs, fixed in [#52](https://github.com/LSUDOKO/wright/pull/52) and [#53](https://github.com/LSUDOKO/wright/pull/53)                         | [day-11.md](docs/evidence/day-11.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/13#discussioncomment-20099020)      |
| D12   | Give the factory the full picture  | ✅ Done                                                                        | Ticket, rules and code in one Qodo review ([#10](https://github.com/LSUDOKO/wright/issues/10) → [#14](https://github.com/LSUDOKO/wright/pull/14))                                                                                                               | [day-12.md](docs/evidence/day-12.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/14#discussioncomment-20099027)      |
| D13   | Teach the factory a new skill      | ✅ Done                                                                        | [`validate-invoice` skill](.claude/skills/validate-invoice/SKILL.md), used in a fresh headless session                                                                                                                                                          | [day-13.md](docs/evidence/day-13.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/15#discussioncomment-20099034)      |
| D14   | Quality gate as a workflow         | ✅ Done                                                                        | Qodo workflow and `src/tax/**` approval guard; both written predictions held                                                                                                                                                                                    | [day-14.md](docs/evidence/day-14.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/16#discussioncomment-20099040)      |
| D15   | Show your factory                  | ✅ Done                                                                        | [Public post on X](https://x.com/_arpit1/status/2128349637774123420) with the demo video                                                                                                                                                                        | [day-15.md](docs/evidence/day-15.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/17#discussioncomment-20099030)      |
| D16   | Scan the repo with Arnica          | ✅ Done                                                                        | Arnica scan: 0 secrets, 0 IaC findings, 6 SAST findings triaged (fixes in [#44](https://github.com/LSUDOKO/wright/pull/44)), 42 licence rows listed for a human decision                                                                                        | [day-16.md](docs/evidence/day-16.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/18#discussioncomment-20099158)      |
| D17   | What did the agent decide?         | ✅ Done                                                                        | Agent Session Review of [PR #14](https://github.com/LSUDOKO/wright/pull/14): the agent's own choice of rounding mode (half away from zero) surfaced, checked against tests and the validator, accepted                                                          | [day-17.md](docs/evidence/day-17.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/19#discussioncomment-20099221)      |
| D18   | Turn a red build into feedback     | 🟡 Partial: Qodo retired `/checks` on 1 Oct                                    | Red builds on [PR #2](https://github.com/LSUDOKO/wright/pull/2) and [PR #75](https://github.com/LSUDOKO/wright/pull/75), read from the CI log, fixed, green, clean Qodo re-review                                                                               | [day-18.md](docs/evidence/day-18.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/20#discussioncomment-20099064)      |
| D19   | What is the factory learning?      | ✅ counted complete by the organiser (Analytics not in trial licences)         | None: Qodo Analytics is not part of the trial licence                                                                                                                                                                                                           | [day-19.md](docs/evidence/day-19.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/21#discussioncomment-20099071)      |
| D20   | Monitor the factory's output       | ✅ Done                                                                        | Checkly monitors on production, and a deliberate failure that sent an alert                                                                                                                                                                                     | [day-20.md](docs/evidence/day-20.md) | [reply](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/22#discussioncomment-20099079)      |
| Final | Finalize the factory               | ✅ Done                                                                        | Fresh ticket [#36](https://github.com/LSUDOKO/wright/issues/36) → [PR #37](https://github.com/LSUDOKO/wright/pull/37) and a fresh-setup test                                                                                                                    | [final.md](docs/evidence/final.md)   | [submission](https://github.com/qodo-hackathon/software-factory-hackathon/discussions/23#discussioncomment-20097984) |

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
| Accounts      | Optional: Clerk sign-in, a Go API (`net/http`, `pgx`) on AWS Lambda, Neon Postgres               |
| Tests         | Vitest, fast-check, Playwright, axe-core, Go `testing`                                           |
| Review        | Qodo (PR review, rules, workflows, approval guard, CLI)                                          |
| Agent         | Claude Code, with the prompt in `.github/workflows/agent.yml`                                    |
| Security      | CodeQL, GitGuardian, Dependabot, Arnica scan, strict CSP, XXE rejection                          |
| Ops           | GitHub Actions, Vercel (web), AWS Lambda (API), Checkly monitors, Sentry (off unless a DSN set)  |

## Architecture

![System architecture: the browser keeps the draft and computes totals; Next.js on Vercel serves /api/validate (official Schematron) and the optional /api/draft (Groq); Clerk signs in; the optional Go API runs on AWS Lambda and stores invoices in Neon; Checkly checks production every 30 minutes](docs/diagrams/architecture.png)

[Source: `architecture.excalidraw`](docs/diagrams/architecture.excalidraw)

_Drawn in Excalidraw; open the `.excalidraw` file at [excalidraw.com](https://excalidraw.com) to edit. Logos are trademarks of their owners and only identify each service._

| Part                 | Owns                                                       | Notes                                                                  |
| -------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------- |
| Next.js app (`src/`) | Editor, UBL building, VAT/tax (`src/tax`), PDF, validation | Works with no backend. Tax changes need the human `tax-approved` label |
| Go API (`backend/`)  | Saved invoices, delete-my-data                             | Runs on AWS Lambda (arm64). Never computes tax or money                |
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
