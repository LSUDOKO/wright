# Archived screenshots — December 3, 2026

These historical captures predate the HETIC founder-agent adaptation. They do not show its source-backed proposals, approval gates or current verification results; do not use them as a current demo. See [Testing](../../TESTING.md) and [Video](../../VIDEO.md) for current evidence requirements.

Real captures, taken on 2026-12-03 between 05:33 and 05:43 UTC. Nothing here is a mockup.

- **App pages:** headless Chromium (Playwright) against the live site, 1440×900 at 2× scale,
  then shrunk to 1600 px wide.
- **GitHub pages:** the same browser, signed out, so no account data is on screen.
- **Terminal images:** real command output rendered as a terminal window. The text is passed through
  unchanged. Two edits only: the local checkout path is shortened to `~/wright`, and the lines are
  coloured.

The invoice data is the app's synthetic sample (Northwind Studio BV, `BE0000000097`).

## Product (https://invoicewright.vercel.app)

| File                                                       | What it shows                                                                                                                    | Source      | UTC   |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------- | ----- |
| [app-home.png](app-home.png)                               | Home page                                                                                                                        | `/`         | 05:33 |
| [app-editor.png](app-editor.png)                           | Invoice editor with the sample invoice and live totals (amount due 1052.70 EUR)                                                  | `/new`      | 05:33 |
| [app-editor-pass.png](app-editor-pass.png)                 | After "Check with official rules": "Passes every EN 16931 and Peppol BIS 3.0 business rule." with "Not legal or tax advice."     | `/new`      | 05:33 |
| [app-check-fail-br-co-15.png](app-check-fail-br-co-15.png) | Check page with `fixtures/rules/BR-CO-15/invalid.xml` pasted: "fails 1 business rule", BR-CO-15 named, "Not legal or tax advice" | `/validate` | 05:33 |
| [app-account.png](app-account.png)                         | Saved invoices page when signed out (sign-in is optional)                                                                        | `/account`  | 05:33 |

## Factory proof (GitHub)

| File                                                             | What it shows                                                                    | Source                                                                                                 | UTC   |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ----- |
| [gh-issue36-rule-ticket.png](gh-issue36-rule-ticket.png)         | Ticket #36: official rule text of BR-06 as the acceptance criteria               | https://github.com/LSUDOKO/wright/issues/36                                                            | 05:34 |
| [gh-issues-rule-backlog.png](gh-issues-rule-backlog.png)         | The `rule` backlog: one issue per official rule ID                               | https://github.com/LSUDOKO/wright/issues?q=is%3Aissue+label%3Arule                                     | 05:34 |
| [gh-pr37-conversation.png](gh-pr37-conversation.png)             | PR #37 (closes #36): rule text, acceptance criteria, Qodo as reviewer, merged    | https://github.com/LSUDOKO/wright/pull/37                                                              | 05:34 |
| [gh-pr70-qodo-review.png](gh-pr70-qodo-review.png)               | Qodo's review on PR #70: 6 findings (2 High, 4 Medium), all marked resolved      | https://github.com/LSUDOKO/wright/pull/70#issuecomment-7359874627                                      | 05:36 |
| [gh-pr73-files.png](gh-pr73-files.png)                           | PR #73: the CodeQL fix in `factory/scripts/fetch-artifacts.ts` (host allow-list) | https://github.com/LSUDOKO/wright/pull/73/files                                                        | 05:34 |
| [gh-actions-ci.png](gh-actions-ci.png)                           | CI workflow runs on `main`, latest ones green                                    | https://github.com/LSUDOKO/wright/actions/workflows/ci.yml?query=branch%3Amain                         | 05:34 |
| [gh-security-policy.png](gh-security-policy.png)                 | Security tab: the published security policy                                      | https://github.com/LSUDOKO/wright/security                                                             | 05:34 |
| [gh-discussion23-submission.png](gh-discussion23-submission.png) | The submission post in the hackathon Discussion #23                              | https://github.com/qodo-hackathon/software-factory-hackathon/discussions/23#discussioncomment-20097984 | 05:35 |

## Terminal output

Commands run on `main` at `8a7109d` in a clean checkout.

| File                                         | Command                                                           | Result                                           | UTC   |
| -------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------ | ----- |
| [term-vitest.png](term-vitest.png)           | `vitest run --reporter=verbose` (what `pnpm test` runs)           | 12 files, 97 tests passed                        | 05:37 |
| [term-oracle.png](term-oracle.png)           | `node --import tsx factory/scripts/oracle.ts` (`pnpm oracle`)     | 27 documents, 0 problems: app and KoSIT agree    | 05:37 |
| [term-coverage.png](term-coverage.png)       | `node --import tsx factory/scripts/coverage.ts` (`pnpm coverage`) | 9 of 1144 rules covered by fixtures              | 05:37 |
| [term-pr37-checks.png](term-pr37-checks.png) | `gh pr checks 37 -R LSUDOKO/wright`                               | 9 checks report pass (CodeRabbit skipped review) | 05:41 |
| [term-qodo-stats.png](term-qodo-stats.png)   | `bash factory/scripts/qodo-stats.sh`                              | 126 findings on 17 PRs; 104 implemented          | 05:42 |

## Diagrams

Source HTML (inline SVG) next to each PNG in [`docs/diagrams/`](../../diagrams/):

- [gates.png](../../diagrams/gates.png): ticket to `main` through gates A–E, then a human merge.
- [build-timeline.png](../../diagrams/build-timeline.png): merge times from `gh pr list --state merged`,
  first commit (1 Dec 20:30 UTC) to last merge (3 Dec 05:19 UTC).
