# Demo video plan (about 3 minutes)

A shot list for the final video. Every shot is something that exists and can be filmed today.
Redeploy production first ([HUMAN_TODO](HUMAN_TODO.md) item 7a), or film the local production
build (`pnpm build && pnpm start`).

| #   | Time      | Shot                                                                                                                    | Say                                                                              |
| --- | --------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 1   | 0:00–0:15 | Home page, scroll the desk                                                                                              | E-invoices are becoming mandatory in Europe; one cent off fails a rule.          |
| 2   | 0:15–0:45 | `/new`: change a quantity, totals update; "Check with official rules" passes; download XML and PDF                      | Create an EN 16931 / Peppol invoice; the official rules approve it.              |
| 3   | 0:45–1:05 | `/validate`: paste `fixtures/rules/BR-CO-15/invalid.xml`; BR-CO-15 is named; type one character, the verdict disappears | Any invoice, checked by rule ID; a verdict never outlives its document.          |
| 4   | 1:05–1:30 | GitHub: an issue made by `pnpm rules-to-issues` (#36), then PR #37 with its fixture and green checks                    | The backlog is the official rule list; one ticket, one PR.                       |
| 5   | 1:30–2:05 | PR #53: the Qodo review with the High rule violation and the redesign; PR #62 approval by the Qodo workflow             | Qodo reviews every PR against our own rules, and its findings change the design. |
| 6   | 2:05–2:20 | Qodo portal: rules, the approval guard on `src/tax/**`; the `tax-guard` check                                           | VAT code always waits for a human.                                               |
| 7   | 2:20–2:40 | Terminal: `pnpm oracle`, then `pnpm qodo-stats --exclude 49`                                                            | The official validator is the judge; 108 of 120 Qodo findings implemented.       |
| 8   | 2:40–3:00 | README "Where a human stepped in" and "Known limitations"; end on the banner                                            | What a human still decides, and what is not done.                                |

Use synthetic data only, and hide personal email addresses in the browser before filming.
