# What needs the maintainer (human)

Items the agent cannot or must not do, most urgent first. Deadline for the final submission:
**2026-12-03 07:59 UTC** (midnight Pacific at the end of 2026-12-02).

## Before the deadline

1. ~~Deploy `main` to production~~ Done 2026-12-02 (maintainer ran `vercel deploy --prod`; `/`, `/new`, `/validate` return 200).
2. ~~Decide how BR-01 is covered~~ Done: app-only fixture (PR #40, AGENTS.md rule 4 exception).
3. **Add the Claude subscription token as a repository secret** (no API key needed). In a
   terminal where you are logged in to the `claude` CLI (Pro/Max plan):
   ```bash
   claude setup-token                                 # opens the browser, prints a token
   gh secret set CLAUDE_CODE_OAUTH_TOKEN -R LSUDOKO/wright   # paste the token when asked
   ```
   Paste it only into that prompt; never into a file or a chat. (`ANTHROPIC_API_KEY` also works,
   but bills API usage.)
4. **Install the Claude GitHub App** on LSUDOKO/wright (https://github.com/apps/claude), so the
   agent's PRs trigger `ci` and `tax-guard`.
5. **Post the Discussion replies** (qodo-hackathon/software-factory-hackathon, Day 1 = #2,
   Day 2 = #4, Day N = #(N+2) up to Day 20 = #22, Final = #23). Each `docs/evidence/day-NN.md` ends
   with a ready reply; the final one is in `docs/evidence/final.md`. Fill in the fields marked
   INCOMPLETE once you have done the matching step.
6. **Publish the Day 15 post** from `docs/evidence/day-15.md` (tag Qodo) and post its link.

7a. **Redeploy production before filming the video.** Production was last deployed by hand, before
the new UI (#62), the Outfit type (#64) and the Dependabot updates. Run `vercel deploy --prod`
from an up-to-date `main`, then open `/`, `/new` and `/validate`.
7b. **Open Qodo finding on `src/tax/breakdown.ts` (found on #49):** "Yen invoices can charge the
wrong VAT". VAT is rounded to the currency exponent (0 for JPY) where BR-CO-17 asks for two
decimals. It is under the protected path, so it needs your decision and the `tax-approved`
label. Listed in README → "By the numbers" (docs/img/charts/README.md) and in [day-11.md](evidence/day-11.md).

## Review my decisions

- **Arnica licence findings (Day 16).** 42 SCA/licence rows, mostly `@img/sharp-*` (LGPL-3.0-or-later, optional Next.js image binaries). Accept as dynamic use, or set `images.unoptimized` and drop `sharp`.
- **Arnica SAST items kept (PR #44).** `agent.yml` keeps checkout credentials (it pushes); `tax-guard.yml` keeps `pull_request_target` by design. Confirm in review.
- **Arnica runs on the fork `invoicewright-org/wright`** because Arnica needs an organisation. Moving the main repo into the org would let it scan every PR; do it after the hackathon if wanted.
- **Remove the unused Arnica install on the personal account** (github.com/settings/installations/188153304) if not needed.

7. **Review the `src/tax/**` code merged in PR #14.** Its `tax-approved` label was added by the
   agent under the one-time pre-authorisation (disclosed in the PR). Check the VAT category rules
   against the rule texts quoted in the PR.
8. **Qodo findings left open on purpose** (only you may dismiss them):
   - PR #18 d7fe8bb3, "draft can be kept outside localStorage": the in-memory fallback keeps the
     editor working when storage is blocked or full; the draft never leaves the tab. Dismiss as
     `intentional`, or ask for the fallback to be removed.
   - PR #22 e1d106e4 (informational), "axe `incomplete` results are not gated": gating them makes
     the suite flaky without finding violations.
   - PR #2: 350899b7 (`<!DOCTYPE` inside a comment is rejected on purpose), 632aa3f9 (`before`/
     `after` are documented for `synchronize`), 04fac1b2 (a job cannot `needs:` another
     workflow's job; `tax-guard` is its own required check), e9050c10 and 0ae59afe. The PR #2 body
     says 0ae59afe is fixed but Qodo still shows it pending: check and mark it.
   - Qodo shows 0272d724 as implemented, though an earlier note said it was kept on purpose. No
     action unless you disagree.
9. **Severity mapping for the quality gate:** write down how Qodo's `action_required` /
   `remediation_recommended` / `informational` map to High / Medium / Low in
   `docs/factory/quality-gate.md` (Day 9).
10. **ADRs:** [0001](factory/decisions/0001-two-layer-validation.md) (two validation layers, pinned
    to Peppol 3.0.21) and [0002](factory/decisions/0002-validation-artifacts-licensing.md)
    (artifacts downloaded, not committed). Optional: ask OpenPeppol to confirm the licence terms.

## Portals and accounts (challenge days)

11. **Checkly (Day 20):** `npx checkly login`, `npx checkly test --record`, then
    `CHECKLY_ALERT_EMAIL=<you> npx checkly deploy`. Wait for one scheduled run; for the alert test
    make a temporary UI copy of check one that asserts `valid == false`, save the alert, delete it.
12. **Qodo portal:** Day 11 (scoped review instructions from `day-11.md`, then re-run the review on
    PR #14), Day 14 (workflow: no Medium+ findings → label; guard on `src/tax/**`), Day 5 (add the
    proposed rule), Day 2 (decide whether rule 5060865's "scaled bigint" wording goes into
    AGENTS.md).
13. **Arnica (Day 16):** app.arnica.io → Admin → Integration → GitHub.com → Add → `wright` →
    Install & Authorize.
14. **Day 17:** `qodo skills install qodo-agent-session-review`, then open PR #14 in Agent Session
    Review.
15. **Day 18:** comment on a PR:
    `/checks "https://github.com/LSUDOKO/wright/actions/runs/46747810332/job/143002313186"`.
16. **Day 13:** in a new Claude Code session (no `--resume`) run
    `/validate-invoice Validate fixtures/rules/BR-CO-14/invalid.xml locally. Expectation: it must fail BR-CO-14.`
17. **Day 6:** paste the revised acceptance criteria from `day-06.md` into issue #19 (closed by
    PR #20) or a follow-up issue.

## Housekeeping

18. **Dependabot:** #13 (react 19.3.1) is green: merge it. #12 (dev-dependencies group) fails CI:
    read the log before merging. #4–#8 (action major bumps) need `gh pr update-branch` and a green
    run; note `codeql.yml` pins actions by SHA.
19. **Delete the stale remote branches** `feat/editor` and `feat/invoice-editor` (left from renamed
    branches; their work is in `main`): `git push origin --delete feat/editor feat/invoice-editor`.
20. **v1.0.0:** tag after the production deploy (item 1).
