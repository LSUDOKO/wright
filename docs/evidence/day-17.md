# Day 17: what did your agent decide?

**Status: INCOMPLETE.** Agent Session Review was not opened. The optional Qodo skill
`qodo-agent-session-review` is not installed on this machine (`qodo skills list` shows only
qodo-setup, codebase-wisdom, review, review-resolver, get-rules and manage-standards; Qodo CLI
2.9.1), and the review runs in a local browser UI that the maintainer has to drive. What follows
is **preparation**: the decision to investigate and a code-level check of one consequence. It is
not an Agent Session Review investigation and must not be presented as one.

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
