# Day 11: make the reviewer yours

**Status: DONE (2026-12-02).** Review instructions are applied at repository scope, and the same PR code
was reviewed again under them (replay PR #49, same base and head commits as #14). The comparison
is in "Update 2026-12-02 (comparison)" at the end; earlier sections are kept for history.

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

## Discussion reply

```markdown
## My project

Project and PR: Invoicewright, https://github.com/LSUDOKO/wright/pull/14 (money, VAT breakdown and UBL builder)
Product decision I want review to respect: the pinned official Peppol BIS 3.0.21 / EN 16931 rule bundle is the judge of validity; rules outside it are questions for me, not bugs.
What I wanted review to help me catch: totals that do not reconcile to the cent (BR-CO-10..17, PEPPOL-EN16931-R120) and rounding outside src/money/round.ts.
Where the original review fell short: 16 findings for about 10 problems; near-duplicate pairs raised on the same commit 1311ddd (878c435f/61999882, 161634c7/5282d483, c63157cd/898f71a1, 24451bed/f9b85cbf); 86e60620 cites BR-CO-25, which is not in the 3.0.21 bundle our validator runs, and presents it as a bug.

## My setup

Configuration or context changed, with before and after values: Qodo portal, Configurations, repository LSUDOKO/wright, Custom instructions, issue finding agent. Before: empty (workspace default). After: three instructions: the pinned bundle is the judge, and a rule outside it is a "question for maintainer"; totals and rounding are the highest priority; one finding per root cause. Screenshots: https://github.com/LSUDOKO/wright/blob/main/docs/evidence/img/day-11-qodo-config-before.jpg and https://github.com/LSUDOKO/wright/blob/main/docs/evidence/img/day-11-qodo-config-after.jpg
Where it applies and how I checked that: repository scope only; the portal marks the wright repository "Overridden", and the workspace and the other repositories are unchanged.

## The comparison

Original review: https://github.com/LSUDOKO/wright/pull/14#issuecomment-7327895627 (head 9a5c32c, 16 findings over the PR's commits)
New review of the same unchanged PR code: https://github.com/LSUDOKO/wright/pull/49. #14 is merged, so Qodo skipped a re-run there. #49 has exactly #14's base 837a1f0 and head 9a5c32c. Session completed at 9a5c32c with 4 findings.
Anything else that changed between runs: the original findings came from incremental reviews of each commit (1311ddd, 690d922, acf16f8, then 9a5c32c); the new run reviews the whole diff once. Reviews are not deterministic. So the drop from 16 to 4 cannot be credited to the instructions alone.
One concrete example checked against the code: BR-CO-25. Before, 86e60620 was remediation_recommended: "Invoices without a due date fail validation". After, d609d8fe is informational: it says the rule "is not in the pinned Peppol BIS 3.0.21 bundle" and asks "is this stricter editor policy intended?". I checked the KoSIT 3.0.21 XSLTs: BR-CO-25 is absent (grep count 0), BR-CO-09 is present (2), and BR-CO-17 is present (2).
Did the feedback change, its display change, or both? Both. Framing: rules are now checked against the bundle, and an out-of-bundle rule is raised as a question. Content: no near-duplicates; the highest finding is in the priority area (b437e5dd, yen VAT rounding against BR-CO-17); and two findings are real bugs still on main: c7318396 (BR-CO-09, a VAT number without a country prefix passed the editor) and 84d78960 (pasted control characters made the XML not well-formed).
Anything still unhelpful or useful feedback lost: b437e5dd is debatable (yen has no minor unit) and sits in protected src/tax, so it is my decision. None of the original findings came back, because they were fixed before 9a5c32c.

## My decision

Keep, adjust, or undo, and why: keep. The instructions changed how a rule outside the bundle is raised, removed the near-duplicates, and the run found two real bugs. Fixed in https://github.com/LSUDOKO/wright/pull/52 (BR-CO-09) and https://github.com/LSUDOKO/wright/pull/53 (characters XML cannot hold).
If blocked, the intended setup and what stopped me: not blocked.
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

## Update 2026-12-02 (comparison): same code reviewed under the new instructions

PR #14 is merged, so Qodo skips re-runs on it. To review the same code again, its exact base
(`837a1f0`) and head (`9a5c32c`) were pushed as branches `day11/base-pr14` and
`day11/replay-pr14`, and opened as [#49](https://github.com/LSUDOKO/wright/pull/49) ("do not
merge"). Qodo's session on #49 completed at `9a5c32c`. #49 was then closed without merging and
the two branches deleted.

|                                 | Original (#14, old setup)                               | Replay (#49, new instructions)                                                                                     |
| ------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Commit reviewed                 | 1311ddd, 690d922, acf16f8, 9a5c32c (incremental)        | 9a5c32c (whole diff, one run)                                                                                      |
| Findings                        | 16 (3 action_required, 12 remediation, 1 informational) | 4 (1 action_required, 2 remediation, 1 informational)                                                              |
| Near-duplicate pairs            | 4                                                       | 0                                                                                                                  |
| BR-CO-25 (not in pinned bundle) | 86e60620, remediation, "fail validation"                | d609d8fe, informational, "not in the pinned Peppol BIS 3.0.21 bundle ... is this stricter editor policy intended?" |
| Rule cited with a bundle check  | no                                                      | c7318396 asks to confirm BR-CO-09 in the bundle pinned by `artifacts.lock.json`                                    |

Findings on #49 (`qodo read pr-review-session findings --pr-url .../pull/49 --json`):

- `b437e5dd` action_required, "Yen invoices can charge the wrong VAT" (`src/tax/breakdown.ts`):
  VAT is rounded to the currency's 0 decimals for JPY. Debatable, and in the protected path, so
  it is left for the maintainer.
- `84d78960` remediation, "Pasted control characters break the invoice": **real on `main`**;
  fixed in [#53](https://github.com/LSUDOKO/wright/pull/53) (the editor flags such characters, so
  no XML is built).
- `c7318396` remediation, "VAT numbers without a country prefix pass the editor": **real on
  `main`**. BR-CO-09 is in `CEN-EN16931-UBL.xslt` 3.0.21 (grep count 2); fixed in
  [#52](https://github.com/LSUDOKO/wright/pull/52).
- `d609d8fe` informational, the BR-CO-25 question above. Answer: intended. The editor asks for a
  due date only when an amount is due.

**Caveat:** this is not a lab-clean A/B test. The original findings were raised step by step
over four commits and were all fixed by `9a5c32c`. The replay is a single review of the final
diff, and reviews are not deterministic. What clearly follows the new instructions is how
findings are framed: the bundle check and the out-of-bundle "question". The rest is suggestive.
