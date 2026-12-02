# Day 11: make the reviewer yours

**Status: PARTIAL.** The "before" review is real and analysed below. Changing the Qodo review
configuration and re-running the review on the same unchanged PR were **not** done: both need the
maintainer (a configuration change to the hosted reviewer, and a review re-trigger posted on the
PR). No "after" review exists, so nothing below claims one.

Challenge text: Discussion #13 (`.cache/challenges/d13.md`).

## The PR and the "before" review

- PR: [#14 feat: money, VAT breakdown and UBL builder](https://github.com/LSUDOKO/wright/pull/14)
  (merged, closes [#10](https://github.com/LSUDOKO/wright/issues/10)).
- Qodo review comment: <https://github.com/LSUDOKO/wright/pull/14#issuecomment-7327895627>
- Review session read with `qodo read pr-review-session findings --pr-url https://github.com/LSUDOKO/wright/pull/14 --json`
  (run 2026-12-01, read-only):

```
"review_session":{"run_id":2257500,"status":"completed","commit_sha":"9a5c32c1ff5d811b06fc596cd7ba0fa005f1fe90", ... "review_complete":true}
"finding_count":16
by category:      Correctness: 14, Reliability: 1, Testability: 1
by action level:  action_required: 3, remediation_recommended: 12, informational: 1
```

## Where the review fell short (checked against the code and the rule bundle)

1. **Near-duplicates in one review.** The same problem appears twice under different IDs, and
   each pair was raised on the same commit (`git_sha` `1311ddd`):
   - `878c435f` "VAT is miscalculated for nearby rates" and `61999882` "Distinct tax rates are billed as one";
   - `161634c7` "Yen lines can break the 0.02 tolerance" and `5282d483` "Yen lines can miss the 0.02 line tolerance";
   - `c63157cd` and `898f71a1` (credit note without the transfer account);
   - `24451bed` and `f9b85cbf` (date checks, both on `1311ddd`), plus `3000a45e` (year-zero dates,
     raised later on `acf16f8`).
     That is 16 findings for roughly 10 distinct problems; the useful ones are harder to find.
2. **A finding outside the product's rule set.** `86e60620` "Invoices without a due date fail
   validation" cites BR-CO-25. BR-CO-25 is not in the Peppol BIS 3.0.21 bundle the product is
   pinned to (checked in both XSLTs, recorded in the PR #14 description), so the official
   validator does not fail those invoices. The finding is plausible for EN 16931 in general, not
   for this product's judge. Re-checked today on the downloaded artifacts (`grep -c`; BR-CO-14
   is a control that the search works):

   ```
   artifacts/kosit-bis/resources/peppol/billing-bis/3.0.21/CEN-EN16931-UBL.xslt BR-CO-25: 0 BR-CO-14: 2
   artifacts/kosit-bis/resources/peppol/billing-bis/3.0.21/PEPPOL-EN16931-UBL.xslt BR-CO-25: 0 BR-CO-14: 0
   ```

3. **What it did well** (keep this): finding `5c53685e` cites the project rule
   `https://app.qodo.ai/rules/5060872` ("the validator is the judge": a change to generated XML
   needs a fixture under `fixtures/rules/`), so AGENTS.md rules already reach the reviewer.

**Product decision the review must respect:** the pinned official artifacts (Peppol BIS 3.0.21,
KoSIT bundle) are the judge of validity; a rule that is not in that bundle is a question for the
maintainer, not a bug.

**What I want it to help catch:** totals that do not reconcile to the cent (BR-CO-10 … BR-CO-17,
PEPPOL-EN16931-R120) and any rounding outside `src/money/round.ts`.

## Intended setup (not applied)

Current setup: no Qodo configuration file in the repository (`git ls-files | grep -i qodo` is
empty on `main` at `7352b61`); review rules come from AGENTS.md through Qodo Review Standards.

Intended review instructions (to add in the Qodo portal review configuration, scoped to
`LSUDOKO/wright` only; see <https://docs.qodo.ai/configuration>):

```text
- The judge of validity is the pinned Peppol BIS Billing 3.0.21 / EN 16931 Schematron bundle
  (artifacts/artifacts.lock.json). Before reporting a business-rule violation, name the rule ID and
  say whether it is in that bundle; if it is not, label the finding "question for maintainer".
- Highest priority: totals that do not reconcile to the cent (BR-CO-10..BR-CO-17,
  PEPPOL-EN16931-R120), floating-point money, and rounding outside src/money/round.ts.
- Report one finding per root cause; when a later commit leaves a finding open, update it rather
  than opening a near-duplicate.
```

## Human steps

1. Qodo portal → review configuration for `LSUDOKO/wright`: save a screenshot of the current
   settings, then add the instructions above (repository scope only). If you try a review preset,
   inspect every change it makes before applying it.
2. On PR #14 (code unchanged), re-trigger the Qodo review (comment `/review` on the PR, or the
   portal's re-run). Save the new review link.
3. Read the new session: `qodo read pr-review-session findings --pr-url https://github.com/LSUDOKO/wright/pull/14 --json`
   and compare with the counts above: does `86e60620` still appear, and is it labelled as a
   question? Are the duplicate pairs merged? Separate changes in findings from changes in display.
4. Decide keep / adjust / undo and fill in the reply below.

## Discussion reply (fill the INCOMPLETE fields after the human steps)

```markdown
## My project

Project and PR: Invoicewright, https://github.com/LSUDOKO/wright/pull/14 (money, VAT breakdown and UBL builder)
Product decision I want review to respect: the pinned official Peppol BIS 3.0.21 / EN 16931 rule bundle is the judge of validity; rules outside it are questions for me, not bugs.
What I wanted review to help me catch: totals that do not reconcile to the cent (BR-CO-10..17, PEPPOL-EN16931-R120) and rounding outside src/money/round.ts.
Where the original review fell short: 16 findings for about 10 problems; near-duplicate pairs raised on the same commit 1311ddd (878c435f/61999882, 161634c7/5282d483, c63157cd/898f71a1, 24451bed/f9b85cbf); 86e60620 cites BR-CO-25, which is not in the 3.0.21 bundle our validator runs.

## My setup

Configuration or context changed, with before and after values: before: no repo Qodo config; rules from AGENTS.md via Review Standards. After: INCOMPLETE, not applied yet (intended instructions in docs/evidence/day-11.md).
Where it applies and how I checked that: INCOMPLETE, intended scope LSUDOKO/wright only.

## The comparison

Original review: https://github.com/LSUDOKO/wright/pull/14#issuecomment-7327895627 (session 2257500, commit 9a5c32c, 16 findings)
New review of the same unchanged PR code: INCOMPLETE, not re-run yet.
Anything else that changed between runs: INCOMPLETE
One concrete example checked against the code: 86e60620 (BR-CO-25) checked against the KoSIT 3.0.21 XSLTs: the rule is not there, so the official validator does not fail an invoice without a due date. We still require a due date in the editor because EN 16931 states BR-CO-25.
Did the feedback change, its display change, or both? INCOMPLETE
Anything still unhelpful or useful feedback lost: INCOMPLETE

## My decision

Keep, adjust, or undo, and why: INCOMPLETE
If blocked, the intended setup and what stopped me: the configuration change and the re-run need the Qodo portal and a PR comment, which I (the maintainer) do by hand; intended instructions are in docs/evidence/day-11.md.
```

## Update 2026-12-02: configuration applied; same-code re-review not possible

- **Before:** Qodo portal → Configurations → Repository `LSUDOKO/wright` → Custom instructions:
  both the issue finding agent and the rule enforcer agent boxes were empty (workspace default,
  preset "Recall").
  ![Before: empty repo instructions](img/day-11-qodo-config-before.jpg)
- **After:** the three instructions above were saved in the **issue finding agent** box at
  **repository scope only** (the portal marks it "Overridden"; workspace and other repositories
  unchanged). The rule enforcer box was left empty.
  ![After: repo instructions saved](img/day-11-qodo-config-after.jpg)
- **Re-run on PR #14:** `/review` was commented
  (<https://github.com/LSUDOKO/wright/pull/14#issuecomment-7339159691>). Qodo recorded the
  session as `skipped` at `9a5c32c`, because PR #14 is already merged. The earlier findings (16,
  all `implemented`) are unchanged. **So the same-code before/after comparison is INCOMPLETE**:
  it needs an open PR that was reviewed before the change. The new instructions apply to reviews
  started after 2026-12-02 08:20 UTC.
