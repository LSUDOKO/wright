# Day 17: what did your agent decide?

**Status: DONE (2026-12-03, see the update at the end).** Agent Session Review was installed, collected
for PR #14, opened in the browser, and one decision was checked against the code with real test and
validator output. Earlier status, kept for the record: INCOMPLETE; the skill was not installed and the
sections below were preparation only.

Challenge text: Discussion #19 (`.cache/challenges/d19.md`).

## PR, source and expectation

- PR: [#14](https://github.com/LSUDOKO/wright/pull/14) (agent-built, merged), Qodo review session
  on `9a5c32c`; checks below run on `main` at `7352b61` (the merge of #14 plus CodeQL CI).
- Source: ticket [#10](https://github.com/LSUDOKO/wright/issues/10): "BR-CO-17: VAT category tax
  amount (BT-117) = VAT category taxable amount (BT-116) x (VAT category rate (BT-119) / 100),
  rounded to two decimals." and "Money is exact (no floats); rounding only in `src/money/round.ts`."
- **Assumption to check** (the ticket does not say which rounding mode): halves are rounded away
  from zero, and a negative line rounds symmetrically to a positive one.

## The decision

The agent chose **half away from zero** in `src/money/round.ts` (lines 6-19):

```ts
 * Rounds to `scale` decimals, half away from zero (commercial rounding: 0.125 -> 0.13,
 * -0.125 -> -0.13). The official rules allow this: BR-CO-17 accepts +/-1 currency unit
 * and PEPPOL-EN16931-R120 accepts 0.02 per line ...
  const q = (abs + div / 2n) / div;
  return { units: neg ? -q : q, scale };
```

Callers (all rounding goes through it): `src/tax/breakdown.ts` line 28 (line net, R120), line 59
(category VAT, BR-CO-17), lines 75-77 (document totals).

## One consequence checked (preparation, not the ASR run)

Observable consequence: a negative line of -10 × 1.3375 = -13.375 must be written as **-13.38**
(rounding half toward +∞ or truncating would give -13.37), and the document must still pass both
official layers.

```
$ pnpm exec vitest run src/money --reporter=verbose
 ✓ src/money/money.test.ts > round (half away from zero) > rounds halves away from zero
 ✓ src/money/money.test.ts > round (half away from zero) > is symmetric and within half a unit
      Tests  5 passed (5)

$ grep -o '<cbc:InvoicedQuantity unitCode="C62">-10</cbc:InvoicedQuantity><cbc:LineExtensionAmount currencyID="EUR">[-0-9.]*' fixtures/rules/BR-CO-14/valid.xml
<cbc:InvoicedQuantity unitCode="C62">-10</cbc:InvoicedQuantity><cbc:LineExtensionAmount currencyID="EUR">-13.38

$ pnpm oracle
ok   fixtures/rules/BR-CO-14/valid.xml  app=[] oracle=[] xsd=Y
15 documents, 0 problem(s)
```

`fixtures/rules/BR-CO-14/valid.xml` is the builder's own output (kept equal by
`src/ubl/fixtures.test.ts`), so this is the code's behaviour, not a hand-written file.

What this establishes: the chosen mode is applied symmetrically to negative amounts and the
result is accepted by both official layers. What it does not establish: that the product owner
wants this mode (the ticket is silent); whether a buyer's system expecting banker's rounding would
show a one-cent difference.

Tentative conclusion (for the maintainer to confirm in ASR): **accept**, the rules allow it
(BR-CO-17 tolerance, R120 0.02) and it is consistent; open question for the product owner:
"is half-away-from-zero the rounding mode we want to document for users?"

## Human steps

1. Install the skill (needs Python 3.9+, Qodo CLI 2.3.1+; this machine has 2.9.1):
   `qodo skills install qodo-agent-session-review`
2. In Claude Code: `Open pull request https://github.com/LSUDOKO/wright/pull/14 in Agent Session Review.`
   Do not share the local browser URL (it has an access key).
3. Read **Requirements** and **Decisions**; find the rounding decision (or record that the card is
   empty). Follow it in **Code map** to `src/money/round.ts`, `src/tax/breakdown.ts` and
   `src/money/money.test.ts`; reuse the check above.
4. Record accept / correct / need info, then **Copy as Markdown** (do not use **Publish** on the
   Findings page). Fill the reply below.

## Discussion reply

```markdown
## My PR and source

Project/repository and PR URL: Invoicewright, https://github.com/LSUDOKO/wright/pull/14
Commit investigated: INCOMPLETE (preparation checks ran on main 7352b61; Qodo review session on 9a5c32c)
Original ticket or plan (public link or redacted excerpt): https://github.com/LSUDOKO/wright/issues/10
Expected behavior and source passage (or clearly marked assumption): BR-CO-17 "... rounded to two decimals" and "rounding only in src/money/round.ts". ASSUMPTION: halves round away from zero, symmetric for negative amounts (the ticket names no rounding mode).

## One decision I investigated

Implementation decision, assumption or deviation: half-away-from-zero rounding in src/money/round.ts
What Requirements and Decisions claimed: INCOMPLETE, Agent Session Review not opened yet
What I compared with the original source: the ticket requires two-decimal rounding in one place but names no mode
Why I chose this decision (a planned decision is valid): every amount on the invoice goes through it

## What I checked

Relevant interfaces, implementation and tests from Code map: INCOMPLETE (from the code directly: src/money/round.ts, src/tax/breakdown.ts lines 28, 59, 75-77, src/money/money.test.ts)
Specific code references supporting the behavior: src/money/round.ts lines 15-18 (`(abs + div / 2n) / div`, sign restored after)
Observable consequence and expected result: -10 x 1.3375 = -13.375 is written as -13.38 and the invoice passes both official layers
Actual command/action, check output and code version: `pnpm exec vitest run src/money` 5 passed; fixtures/rules/BR-CO-14/valid.xml line 5 LineExtensionAmount -13.38; `pnpm oracle` 15 documents, 0 problems (main 7352b61)
What the evidence establishes, and what it doesn't: establishes symmetric half-away-from-zero output accepted by both layers; does not establish that this is the mode the product owner wants
Day 13 verification skill used, if relevant: the oracle step of .claude/skills/validate-invoice

## My conclusion

Accept behavior / request correction / need more information: INCOMPLETE (tentative: accept)
Reasoning and remaining unknowns: allowed by BR-CO-17 and R120 tolerances and applied consistently; unknown whether users expect a different mode
If more information is needed, the specific question and who can answer it: "Should Invoicewright document half-away-from-zero as its rounding mode?" (product owner, me)
If corrected, fix commit, existing review/check results and session refresh: n/a
Redacted Markdown/HTML excerpts or screenshots supporting the conclusion: INCOMPLETE
Investigation COMPLETE or INCOMPLETE, with reason: INCOMPLETE, Agent Session Review not run
If setup/access blocked me, stopping point and missing prerequisite (not a completed run): qodo-agent-session-review skill not installed; the browser UI needs me.
```

## Update 2026-12-03: Agent Session Review run

All times UTC.

1. **Installed, 05:30.** `qodo skills install qodo-agent-session-review --agent claude-code --yes`
   (skill v1.0.2, Qodo CLI 2.9.1). The first try failed with `fetch failed`; the retry printed
   `claude-code: installed`.
2. **Collected, 05:40.**
   `launch.py review LSUDOKO/wright#14 --collect-only` gave session `20261203-110954-1757`, with
   collection `complete: true` and 16 Qodo findings.
   - Two side reads failed: `overlaps … codebase/list-prs: unexpected_error`.
   - **Evidence gap:** Qodo's latest review run on the PR head `9a5c32c` (run 2262282) has `status: skipped`
     and `review_complete: false`. Because of that, the Overview's "Qodo findings" widget is shown as
     unavailable. All 16 findings are `implemented` on earlier heads.
3. **Built the session.** Requirements and Decisions are written by the coding agent from the ticket,
   the PR body and the code, which is how the skill works. Qodo does not write them.
   - Enrichment: `enrich` with story, decision, impact and system; `walkthrough` with
     builder.json (21 files, 29 functions, 1 flow) and the raw Qodo findings.
   - `gaps` then printed "Every widget in the default layout has content."
4. **Opened**, 06:01: `launch.py serve --session … --invite`, then signed in once in the browser.
   The UI showed:
   - **Requirements** ([screenshot](img/day-17-asr-requirements.jpg)): "The ticket asks for totals that
     satisfy the official VAT rules, with exact money and one rounding place. It does not name a
     rounding mode." Product assets: ticket #10.
   - **Decisions** ([screenshot](img/day-17-asr-decision.jpg)): one decision, **Unplanned**, Technical,
     "Round halves away from zero in the single rounding function". Human instruction: "The human
     instructions say nothing about this." Answer: Open.
   - **Code map** ([screenshot](img/day-17-asr-code-map.jpg)): 835 changed lines, with `ubl`, `money`
     and `tax`. Code changes lists `round` (`src/money/round.ts` 12-19), `lineNet` / `vatBreakdown` /
     `totals` (`src/tax/breakdown.ts`) and `withinR120` (`src/ubl/check.ts` 19-24). Execution
     paths: `docProblems → withinR120`, `buildUbl → totals → lineNet / vatBreakdown → round`.
5. **Compared with the source.** Ticket #10 says "rounded to two decimals" and "rounding only in
   `src/money/round.ts`", and names no mode. The PR #14 body lists "rounding only in
   `src/money/round.ts` (half away from zero)" as done. So the card's "Unplanned" is correct: the
   agent chose the mode, and the ticket never asked for one.
6. **Checked the consequences** on `main` at `8a7109d` (the PR #14 versions of `round.ts` and
   `breakdown.ts` are byte-identical to main):

   ```text
   $ vitest run src/money src/ubl/build.test.ts --reporter=verbose
    ✓ round (half away from zero) > rounds halves away from zero
    ✓ round (half away from zero) > is symmetric and within half a unit
    ✓ review fixes > flags bad dates, codes and yen lines that R120 would reject
         Tests  34 passed (34)

   $ pnpm oracle            # node --import tsx factory/scripts/oracle.ts
   ok   fixtures/rules/BR-CO-14/valid.xml  app=[] oracle=[] xsd=Y
   27 documents, 0 problem(s)
   ```

   - `fixtures/rules/BR-CO-14/valid.xml` writes -10 × 1.3375 as `-13.38`.
   - Correction to the preparation above: banker's rounding would also give -13.38 here, so that
     case does not tell the two modes apart. **0.125 is the case that does.** The unit test asserts
     0.13. A red CI run on throwaway PR #75 (Day 18) shows the same thing from the other side: a test
     expecting banker's 0.12 got "0.13".
   - Consequence of rounding line nets to the currency's minor unit: Qodo findings `161634c7` and
     `5282d483` ("Yen lines can break the 0.02 tolerance") were fixed with the R120 guard. JPY
     1 × 1.3375 is now rejected before building (test above).

7. **Saved.** I saved a local note and a 👍 mark on PR #14 with `launch.py note` / `mark`. Both are
   local only; nothing was published.
   - HTML export: `launch.py export --session 20261203-110954-1757 --out …/asr-pr14.html` (1.3 MB,
     kept locally, not committed).
   - The **Accept** button on the decision is left for the maintainer.

**Conclusion: accept.**

- Half away from zero is allowed: BR-CO-17 accepts ±1 currency unit and R120 accepts 0.02 per line.
- It is applied in one place, symmetrically, and both official layers accept the output.
- Unknowns:
  - whether a buyer system that recomputes with banker's rounding would flag a one-cent difference on
    an exact half;
  - Qodo's own review state at head `9a5c32c` (skipped).
- **Open question for the product owner (the maintainer):** "Do we document half away from zero as
  Invoicewright's rounding mode?"

Reviewed commit: PR #14 head `9a5c32c`; checks run on `main` `8a7109d`.

### Discussion reply (2026-12-03)

```markdown
## My PR and source

Project/repository and PR URL: Invoicewright, https://github.com/LSUDOKO/wright/pull/14
Commit investigated: PR head 9a5c32c (Agent Session Review session 20261203-110954-1757); checks run on main 8a7109d, where round.ts and breakdown.ts are unchanged
Original ticket or plan (public link or redacted excerpt): https://github.com/LSUDOKO/wright/issues/10 — BR-CO-17 "... rounded to two decimals"; "rounding only in src/money/round.ts"
Expected behavior and source passage (or clearly marked assumption): ASSUMPTION (the ticket names no mode): halves round away from zero, symmetric for negatives

## One decision I investigated

Implementation decision, assumption or deviation: round half away from zero in the single rounding function
What Requirements and Decisions claimed: Requirements: "It does not name a rounding mode." Decisions: one Unplanned technical decision, "Round halves away from zero in the single rounding function"; human instruction: "The human instructions say nothing about this."
What I compared with the original source: ticket #10 (silent on mode) vs PR #14 body ("rounding only in src/money/round.ts (half away from zero)"). Unplanned is correct.
Why I chose this decision (a planned decision is valid): every amount on every invoice goes through it

## What I checked

Relevant interfaces, implementation and tests from Code map: round (src/money/round.ts 12-19); lineNet, vatBreakdown, totals (src/tax/breakdown.ts); withinR120 (src/ubl/check.ts 19-24); src/money/money.test.ts; src/ubl/build.test.ts
Specific code references supporting the behavior: round.ts `(abs + div / 2n) / div`, sign restored after
Observable consequence and expected result: 0.125 -> 0.13 (banker's would give 0.12); -0.125 -> -0.13; -10 x 1.3375 -> -13.38 accepted by both official layers; JPY 1 x 1.3375 rejected before building (R120)
Actual command/action, check output and code version: vitest src/money + build.test.ts 34/34 passed; pnpm oracle 27 documents, 0 problems; main 8a7109d
What the evidence establishes, and what it doesn't: establishes a consistent, symmetric mode that the official rules accept; correction: -13.38 alone doesn't distinguish it from banker's rounding, 0.125 does. Doesn't establish what buyers' systems expect.
Day 13 verification skill used, if relevant: validate-invoice (oracle step)

## My conclusion

Accept behavior / request correction / need more information: accept
Reasoning and remaining unknowns: within BR-CO-17 and R120 tolerances, applied in one place; unknown: buyer systems using banker's rounding; Qodo's latest run on 9a5c32c is "skipped" (review_complete false), so the Qodo findings widget shows evidence incomplete
If more information is needed, the specific question and who can answer it: "Do we document half away from zero as our rounding mode?" (product owner, me)
If corrected, fix commit, existing review/check results and session refresh: no correction
Redacted Markdown/HTML excerpts or screenshots supporting the conclusion: screenshots of Requirements, Decisions and Code map in docs/evidence/img/day-17-asr-*.jpg; local HTML export kept
Investigation COMPLETE or INCOMPLETE, with reason: COMPLETE
If setup/access blocked me, stopping point and missing prerequisite (not a completed run): none
```
