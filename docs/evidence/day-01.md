# Day 1 — Your factory's first delivery

Challenge: Discussion #2. Evidence collected 2026-12-01 ~23:30 UTC (2026-12-02 local time). All work was done on 2026-12-01 UTC, after
the challenge week; nothing here claims it was done on the day itself.

**Status: DONE except the post.** The capability, the PR and the Qodo review are real and merged; a screenshot of the live app is below. Posting the introduction in the Discussion is the author's step.

## Steps and evidence

| #   | Step                                    | Status     | Evidence                                                                                                                                                                                                                                                       |
| --- | --------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Choose a project and introduce it       | HUMAN      | Project chosen (Invoicewright, see README and AGENTS.md). The Discussion comment is drafted below; the human posts it.                                                                                                                                         |
| 2   | Sign up for Qodo, connect the repo      | DONE       | The `qodo-code-review` bot reviewed PR #2 on 2026-12-01T21:26:34Z (commit b7d6b80) and every PR since. `qodo read whoami` returns a logged-in principal (address not quoted here).                                                                             |
| 3   | Build the first increment, run it       | DONE       | Foundation [#2](https://github.com/LSUDOKO/wright/pull/2) (validator spike, `POST /api/validate`) then the first user-facing capability [#11](https://github.com/LSUDOKO/wright/pull/11): the "check an invoice" page. E2E output in the PR body (`6 passed`). |
| 4   | Open a PR and run a Qodo review         | DONE       | PR [#11](https://github.com/LSUDOKO/wright/pull/11) (closes issue [#9](https://github.com/LSUDOKO/wright/issues/9)), Qodo review on 545f966, 5 findings, merged as 837a1f0.                                                                                    |
| 5   | Learn from the review                   | DONE       | See "What the review taught us" below.                                                                                                                                                                                                                         |
| 6   | Share the delivery (link, demo, lesson) | INCOMPLETE | Link and lesson ready. **No screenshot or demo was captured** for this file; the human adds one.                                                                                                                                                               |

## Qodo findings (real, read with `qodo read pr-review-session findings`)

PR #11, review session completed on head `1f0cfb19` (the merged head):

```
327a4676 [action_required/Correctness] implemented src/app/validate/validate-form.tsx:38 | Edited invoices keep an old verdict
6acd503c [remediation_recommended/Correctness] implemented src/app/page.tsx:35 | The privacy claim hides server upload
702a48cf [remediation_recommended/Correctness] implemented src/app/page.tsx:9 | The headline overstates invoice checks
db1ce434 [remediation_recommended/Correctness] implemented src/app/validate/validate-form.tsx:25 | An earlier upload can replace new XML
b3998c8b [informational/Correctness] implemented src/app/page.tsx:12 | Visitors are offered an absent editor
```

Fix commit: `1f0cfb1 fix: verdict always matches the XML in the form; honest landing copy`
(the form bumps a version on every edit/upload/check and drops late results; see
`src/app/validate/validate-form.tsx` lines 19-66).

PR #2 (foundation) had 28 findings over several rounds. The one with the biggest design impact:
`1f5c56b6 [remediation_recommended/Performance] Large uploads can freeze the validation server`
→ issue [#3](https://github.com/LSUDOKO/wright/issues/3) → validation moved into a `worker_threads`
worker with a 30 s timeout and a queue limit of 4 (`src/validate/worker-pool.ts`), closed by comment
"Done in #2 (caa888f)".

## What the review taught us

- **Useful:** Qodo found a real correctness bug the e2e tests did not: after editing the XML, the page
  still showed the verdict for the previous XML (327a4676). The tests only checked one submit.
- **Useful, product-level:** two findings were about honest copy (6acd503c, 702a48cf): the page said
  nothing about the XML being sent to the server, and the headline overstated what the check proves.
- **Questioned:** on PR #2, finding 0272d724 ("CEN-only fixtures fail the oracle gate") describes
  behaviour we want: a fixture the KoSIT oracle cannot judge proves nothing. It is listed for human
  dismissal in `docs/HUMAN_TODO.md` item 5. Note: Qodo now shows it as `implemented`, which does not
  match the "kept on purpose" note; the human should check which is true.
- **Missed:** none found yet. We did not check this systematically.

## Human steps

1. Post the Discussion comment below in Discussion #2.
2. Capture a screenshot or short demo of `/validate` with the synthetic fixture
   `fixtures/rules/BR-CO-15/invalid.xml` (shows BR-CO-15) and add it to the comment.

## Discussion reply (paste into Discussion #2)

```markdown
## My project

What I plan to build: Invoicewright, a web app to create EN 16931 / Peppol BIS Billing 3.0 e-invoices (UBL 2.1 XML + PDF) and to check any UBL invoice against the official business rules. It is built by "the Wrightshop", an agent factory whose backlog comes from the official rules and whose definition of done is the official validator.
Who it will help: freelancers and small businesses in the EU (Belgium already requires Peppol B2B e-invoices since 2026-01-01) who cannot afford an ERP but must send valid e-invoices.
One small capability I’ll work on today: a "check an invoice" page: paste or upload UBL XML and see which official rules (e.g. BR-CO-15) it breaks.

## My first delivery

Repository or PR link: https://github.com/LSUDOKO/wright/pull/11 (foundation and validator spike: https://github.com/LSUDOKO/wright/pull/2)
Screenshot or short demo: <ADD SCREENSHOT OF /validate SHOWING BR-CO-15>
One lesson or decision from the Qodo review: Qodo caught that after editing the XML the page still showed the verdict for the old XML (finding 327a4676). Our e2e tests only submitted once, so they missed it. Fix: every edit, upload or check bumps a version and late results are dropped. On the foundation PR it also flagged that a 2 MB invoice could block the server (1f5c56b6), so validation now runs in a worker thread with a timeout.
```

## Update 2026-12-02: screenshot of the live capability

Production <https://invoicewright.vercel.app/validate>, the committed synthetic fixture `fixtures/rules/BR-CO-14/invalid.xml` uploaded (total VAT 138.62 instead of 138.61). Captured with Playwright on 2026-12-02. The page reports BR-CO-14 and BR-CO-15 with "Not legal or tax advice".

![Check page rejecting a one-cent VAT error](img/day-01-validate-br-co-14.png)

The editor and home page on production:

![Editor](img/app-editor.png)
![Home](img/app-home.png)
